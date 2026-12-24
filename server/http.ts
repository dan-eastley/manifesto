/** Small request guards shared by the plain (non-tRPC) API routes. */

/**
 * Only our own pages may call. Browsers stamp Sec-Fetch-Site / Origin on requests and
 * beacons, so another site can't use visitors' browsers to post to us (e.g. to flood logs).
 * (A missing header is allowed: older browsers omit it, and non-browser callers
 * could forge it anyway; each route's own size caps bound what they can do.)
 */
export function isSameOrigin(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}
