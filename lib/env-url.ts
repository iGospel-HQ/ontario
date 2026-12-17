/**
 * Reads a URL from an environment variable, forgiving how it was typed in a
 * host's dashboard: empty means "not set" (use the fallback), a missing scheme
 * gets https://, and a trailing slash is dropped. Anything still invalid fails
 * with the variable's name instead of next.config's bare "Invalid URL".
 *
 * Pass `process.env.NEXT_PUBLIC_...` written out in full, so Next can inline it
 * into browser code.
 */
export function envUrl(name: string, value: string | undefined, fallback: string): string {
  let raw = (value ?? "").trim();
  if (!raw) raw = fallback;
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  try {
    new URL(raw);
  } catch {
    throw new Error(`${name} must be a full URL like ${fallback}, got "${value}"`);
  }
  return raw.replace(/\/+$/, "");
}
