// Uploads the build's JavaScript, CSS and fonts (.next/static) to a Cloudflare R2
// bucket, so visitors load them from STATIC_ASSET_URL (e.g. https://static.igospel.ng)
// instead of the app server. This saves the host's bandwidth: Render meters every byte
// it sends, R2 charges nothing for downloads.
//
// Runs after `next build` (see "build" in package.json). Without STATIC_ASSET_URL it
// does nothing, and next.config.ts serves the files from the app as usual. If an upload
// fails, the build fails, so the host keeps the previous version live instead of
// publishing pages whose scripts are missing.
//
// Old files are never deleted: pages already open in a browser keep loading the
// scripts of the build they came from. File names contain a content hash, so a
// file that is already in the bucket is identical and is skipped.
//
// Needs: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET.
import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep, extname } from "node:path";
import { AwsClient } from "aws4fetch";
import nextEnv from "@next/env";

// Read .env / .env.local / .env.production the way `next build` does, so the upload
// sees the same STATIC_ASSET_URL that next.config.ts used. Otherwise a value set only
// in .env.local would point pages at the bucket without uploading the files there.
nextEnv.loadEnvConfig(process.cwd(), false);

const STATIC_DIR = join(process.cwd(), ".next", "static");
const CONCURRENCY = 8;
const CACHE = "public, max-age=31536000, immutable";
const TYPES = {
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

if (!process.env.STATIC_ASSET_URL?.trim()) {
  console.log("upload-static: STATIC_ASSET_URL is not set; static files are served by the app.");
  process.exit(0);
}

const missing = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET"].filter(
  (name) => !process.env[name]?.trim(),
);
if (missing.length) {
  console.error(`upload-static: STATIC_ASSET_URL is set but ${missing.join(", ")} missing.`);
  process.exit(1);
}

const r2 = new AwsClient({
  accessKeyId: process.env.R2_ACCESS_KEY_ID.trim(),
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY.trim(),
  service: "s3",
  region: "auto",
});
// R2_ENDPOINT is only for testing against a local stand-in for R2.
const endpoint = `${(
  process.env.R2_ENDPOINT?.trim() || `https://${process.env.R2_ACCOUNT_ID.trim()}.r2.cloudflarestorage.com`
).replace(/\/+$/, "")}/${process.env.R2_BUCKET.trim()}`;

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => (entry.isDirectory() ? listFiles(join(dir, entry.name)) : [join(dir, entry.name)])),
  );
  return nested.flat();
}

function keyFor(file) {
  return "_next/static/" + relative(STATIC_DIR, file).split(sep).join("/");
}

function urlFor(key) {
  return `${endpoint}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

async function request(url, init, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await r2.fetch(url, init);
      if (response.status < 500 || attempt >= attempts) return response;
    } catch (error) {
      if (attempt >= attempts) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
  }
}

async function upload(file) {
  const key = keyFor(file);
  const url = urlFor(key);
  const head = await request(url, { method: "HEAD" });
  if (head.ok) return "skipped";
  if (head.status !== 404) throw new Error(`${key}: checking the bucket returned ${head.status}`);

  const body = await readFile(file);
  const response = await request(url, {
    method: "PUT",
    body,
    headers: {
      "Content-Type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": CACHE,
    },
  });
  if (!response.ok) {
    throw new Error(`${key}: upload returned ${response.status} ${await response.text()}`);
  }
  return "uploaded";
}

const files = await listFiles(STATIC_DIR);
const counts = { uploaded: 0, skipped: 0 };
let next = 0;
async function worker() {
  while (next < files.length) {
    const file = files[next++];
    counts[await upload(file)]++;
  }
}

try {
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
} catch (error) {
  console.error(`upload-static: ${error.message}`);
  process.exit(1);
}
console.log(
  `upload-static: ${counts.uploaded} uploaded, ${counts.skipped} already there ` +
    `(${files.length} files) -> ${process.env.STATIC_ASSET_URL.trim()}`,
);
