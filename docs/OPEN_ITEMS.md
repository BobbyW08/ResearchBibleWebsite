# Open Items - ResearchBibleWebsite

One list. Update this file in place when something ships, starts, or is newly found - don't create another status doc. Read `CLAUDE.md` first for what's actually live; this is only what's left.

## Needs Bobby

- **Strapi cutover (Railway deploy + data migration + production cutover)** - steps in `docs/superpowers/plans/2026-12-22-payload-to-strapi-migration-phase1-plan.md`. Site still reads from Payload in production until this happens.
- **Tech Safety quiz trim** - deferred until Bobby supplies the real 6-question copy/result states. `/tech-safety` stays the current device-setup guide until then.
- **Quick Guide decision trees** - re-enter each of the 20 live Quick Guides' decision trees into the new structured `decisionSteps` field in Strapi so they render as the new yes/no component instead of the legacy rich-text field.
- **Redirect chain** (apex <-> `www`, ~1.6s per load, LCP 7.5s) - pick one canonical host in Vercel domain settings.
- **Community report emails** - needs `RESEND_API_KEY`, a verified Resend sender domain, and `NOTIFY_EMAIL` in Vercel.
- **Cookie consent banner** - confirm whether GDPR/CCPA consent UI is required for the launch audience.
- **Organizations inquiry form** - confirm `INTEREST_SIGNUPS_SHEET_ID` is set in Vercel Production.
- **`WEBHOOK_SECRET` rotation** - a real value leaked into git history; rotate in Vercel and the Apps Script `CONFIG`.
- **Pending copy:** About-Bobby page content, FAQ answers, Community Guidelines text, crisis notice wording.
- **Neon Auth console settings** - verification emails, password reset, sender, Google OAuth credentials, redirect URLs - need Bobby's confirmation; community/courses auth flow untested end-to-end.

## Engineering follow-ups (no Bobby input needed)

- **Start Here's Row 2 photos** - temp Unsplash stock; swap `ROW_TWO_PANELS` constants when real photos arrive.
- **Homepage's 3 animated preview-card reels** - currently a static sample of real guide titles, not live-catalog/animated.
- **`siteSettings` global** - not wired to `lib/links.ts`. `lib/server/site-links.ts` already has a server-only `getSiteLinks()` that reads Strapi's `site-setting` global with a fallback to the hardcoded constants, but nothing calls it - 3 of its 4 consumer components (`newsletter-dialog.tsx`, `situation-router-widget.tsx`, `cal-booking-trigger.tsx`) are Client Components, so wiring it in means passing resolved values down as props from their parent pages, not a one-line swap. Hardcoded values are currently correct, so this is cosmetic, not a bug.
- **Orphaned `public` Neon schema tables** - safe to drop once community/courses are confirmed fully live on Payload.
- **Rate limiting** - in-memory, resets on cold start, not shared across instances; fine for launch, revisit if abuse appears.

## Lower priority / nits

- Account self-service delete/export on `/account` - currently manual; needs a legal call on whether self-service is required at launch.
- GA4 Data Processing Agreement - confirm with legal counsel if EU traffic is expected.
- `text-primary` (#9F0000) contrast on some small-text surfaces flagged by Lighthouse - audit and adjust.
- A few keyboard/screen-reader passes not yet done: Tech Safety wizard step focus, Services flip-card back-of-card focus, Teen page's Cal.com popup on small screens (also still unwired).

## Resolved recently (kept briefly for anyone mid-task elsewhere)

- Newsletter modal's Substack embed fixed - `SUBSTACK_SUBDOMAIN` in `lib/links.ts` was `bwparentsupport`, which 404s; corrected to `peerparentsupport`.
- 2026-12-29 wireframe audit nits fixed - header's "Courses" and "Community" are now one combined "Courses & Community" nav item with a single "Coming soon" tooltip/badge (was two separate ones); Start Here's homepage headline matches Main.dc.html ("What's actually going on at home?"); the homepage FAQ section's headline matches too ("Questions, answered straight"); `/parent-guides/long`'s per-pillar grid now caps at 6 topics with a "See all N {Pillar} topics" expand link (`components/marketing/guides/pillar-topic-grid.tsx`) instead of listing every topic flat; `/about-bobby` now has a static fallback (`ABOUT_FALLBACK`) so the page never renders blank if Strapi's `about` global returns null.
- Media uploads now durable - `@payloadcms/storage-vercel-blob` is wired into the `Media` collection in `payload.config.ts`, using the `BLOB_READ_WRITE_TOKEN` already set in Vercel. Uploads through `/admin` go to the Blob store and survive redeploys. See `docs/operations/storage.md`.
- CSP header implemented on `migrate/payload-to-strapi` (not merged to `main`, so not on the live site yet) - `next.config.ts`'s `headers()` sends a `Content-Security-Policy` scoped to everything except `/admin` and `/api`. `CSP_ENFORCE` in that file is the single enforce/report-only switch, currently `true`. `app/api/csp-report/route.ts` logs violations. Tested against a local production build on `/`, `/faq`, `/sign-in`, `/parent-guides/long`, `/parent-guides/quick`, `/about-bobby`, `/services`, `/common-pain-points/teen`, `/tech-safety` (clicked into the device wizard for the Apple CDN screenshots), the newsletter modal, and the `/community`/`/courses` sign-in redirect - not every route on the site. Found and fixed one real gap: GA4's `googletagmanager.com/td` diagnostics beacon needed adding to `img-src` and `connect-src`. After that fix, also confirmed the enforcing header on the real Vercel Preview deployment of this commit (`research-bible-website-h8ko31a8u-bobby-washburns-projects.vercel.app`), by reading its actual response headers: `Content-Security-Policy` present on `/`, absent on `/admin`. One reported violation remains unfixed by design: a third-party bundle's `Function("")` feature-probe (`eval`), already wrapped in try/catch by that library, so the block doesn't break anything - not loosening `script-src` with `'unsafe-eval'` to silence it. `src/payload/collections/Lessons.ts`'s `videoUrl` field (YouTube/Vimeo) is unverified against real data - 0 Lesson documents exist in Payload (preview branch), since the courses platform isn't live yet.
- Payload role checks - `src/payload/access/roles.ts` (`isAdmin`, `isLoggedIn`) now governs every collection and global. `Users` is self-or-admin for read/update, admin-only for create/delete and the `role` field itself. `Posts`/`Comments`/`Reports` give moderators read/update, admin-only delete. Moderator accounts are safe to create.
- `middleware.ts` renamed to `proxy.ts` (Next 16 file convention) - deprecation warning gone, cookie gate verified unchanged.
- Suspension/verification helpers wired up - every gated page now calls `requireProfile()` (or `requireSession()` for `/account/finish`, `/welcome`), and `/api/courses/complete` picked up the profile/suspension check its sibling API routes already had. See `CLAUDE.md`'s Community/Courses section.
- Logo import fixed - `logo.tsx` now imports `PPS Final_Dark.svg` / `PPS Final_Light.svg`; `next.config.ts` enables `images.dangerouslyAllowSVG` (with its required CSP) so `next/image` serves them. Verified rendering in the hero header, sticky header, and footer.
- Next.js upgraded 16.4.0 -> 16.5.3 (PR #15) - the one-time security nudge is gone.
- `npx tsc --noEmit` is clean (verified 2026-12-30) - the previously-logged ~29 account/community/courses type errors no longer reproduce.
- Parent Situation Router (multi-task build) merged via PR #14 - see `CLAUDE.md`'s "Parent Situation Router" section for current behavior.
- Member Library, reworked Long/Quick Guide detail pages, two new homepage CTA bands, and the FAQ page restyle all shipped - see `CLAUDE.md`.
- `docs/CLAUDE_CODE_BRIEF.md`, `docs/superpowers/plans/2026-12-23-site-redesign-plan.md`, `docs/superpowers/specs/2026-12-29-parent-situation-router-research-synthesis.md`, and `content/docs/` + `content/sync-config.json` were removed as superseded/dead - their still-relevant content is folded into `CLAUDE.md` or above.
