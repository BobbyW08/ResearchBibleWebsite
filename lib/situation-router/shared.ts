// Shared by both Situation Router API routes (final-review fix M5, which
// found the rate-limit window/constants and the client-key lookup
// duplicated verbatim across both route files).

export const RATE_LIMIT_MAX = 10;
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

// A public, cost-per-call endpoint with no length cap on its text fields
// (final-review finding M1).
export const MAX_TEXT_LENGTH = 2000;

export function getClientKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;
  return "unknown-client";
}
