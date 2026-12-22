// The Long Guide(s) that stay fully open as teasers for the rest of the
// library, per the confirmed gating model: Quick Guides are always free;
// a visitor can read these specific Long Guide(s) in full with no email
// at all, any number of times — reading them never counts against the
// one-free-guide allowance below. Slugs match the Payload `deep-dives`
// collection's `slug` field. ADHD is the flagship interactive guide and
// the obvious first pick. Add a second slug here if Bobby wants another
// Long Guide open.
export const OPEN_TEASER_DEEP_DIVE_SLUGS = ["adhd"];

// Gating model (2026-12-22): beyond the teaser slug(s) above, a visitor
// can read exactly ONE gated Long Guide for free with just an email
// address — no password, no verification required to read that one
// guide. Reading a second gated guide requires finishing a real account
// (Neon Auth sign-up via a magic-link email). See
// components/marketing/deep-dive-gate.tsx (the client-side pre-account
// state machine) and lib/library-access.ts (the server-side full-access
// check once a visitor has a verified account).
//
// Cookie shared between the client gate and the account-gate API route.
// Plain, non-httpOnly, 1 year — not a security boundary (the gated
// article body is always server-rendered regardless, per the existing
// crawlability policy below); it only drives which UI state to show.
// Value is `${slug}:${encodeURIComponent(email)}` so a return visit can
// show "you used your free guide on <slug> — check your email" without
// asking them to retype it.
export const FREE_GUIDE_COOKIE = "ppss_free_guide";

// Legacy cookie from the pre-2026-12-22 model (one email unlocked the
// whole library, no account). Visitors who already have it keep full
// access — not retroactively re-gated — but no new visitor gets it; the
// email form now starts an account instead.
export const LEGACY_UNLOCK_COOKIE = "ppss_unlocked";

export function parseFreeGuideCookie(
  value: string | undefined
): { slug: string; email: string } | null {
  if (!value) return null;
  const sep = value.indexOf(":");
  if (sep === -1) return null;
  const slug = value.slice(0, sep);
  const email = decodeURIComponent(value.slice(sep + 1));
  if (!slug || !email) return null;
  return { slug, email };
}
