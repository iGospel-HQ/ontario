import type { NextConfig } from "next";
import { envUrl } from "./lib/env-url";

const apiUrl = new URL(envUrl("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL, "https://api.igospel.ng/v1"));
// Local Django (http://127.0.0.1:8000) serves uploads from /media/ instead of S3.
const isLocalApi = ["127.0.0.1", "localhost"].includes(apiUrl.hostname);

// JavaScript, CSS and fonts (/_next/static) load from this address when it is set,
// e.g. https://static.igospel.ng (a Cloudflare R2 bucket). scripts/upload-static.mjs
// puts them there after each build. Unset, the app serves them itself.
const staticAssetUrl = process.env.STATIC_ASSET_URL?.trim()
  ? envUrl("STATIC_ASSET_URL", process.env.STATIC_ASSET_URL, "https://static.igospel.ng")
  : undefined;

const nextConfig: NextConfig = {
  assetPrefix: staticAssetUrl,
  images: {
    // Images load straight from the API's media (nginx, cached by Cloudflare) instead of
    // Vercel's Image Optimization: once the plan's allowance is used up, Vercel answers
    // 402 (Payment Required) for every image it hasn't optimized yet, so new posts and
    // ads showed no picture. Most uploads are small JPEGs (~60 KB); keep large PNGs out.
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    // Media is uploaded to S3 with unique keys (file_overwrite = False),
    // so optimized variants can be cached for a long time.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "**.amazonaws.com" },
      {
        protocol: apiUrl.protocol === "http:" ? "http" : "https",
        hostname: apiUrl.hostname,
        port: apiUrl.port,
      },
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
    ],
    // Next blocks optimizing images from private IPs; allow it only for a local API.
    dangerouslyAllowLocalIP: isLocalApi,
  },
};

export default nextConfig;
