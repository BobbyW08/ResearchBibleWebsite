# Member Library + Full-Account Guide Gate — Design

## Intent / why

Today, every Long Guide beyond the open teaser(s) unlocks for the whole
library with just an email address, via a cookie (`ppss_unlocked`,
`deep-dive-gate.tsx`), no account. Bobby wants to tighten this: give one
Long Guide free for an email address, then require a real account for
every guide after that. The account is also what a "Member Library" page
(saved/read guides, available from any device) hangs off of — so finishing
account creation isn't just a harder paywall, it's what makes "your
library" mean something.

## Goals

- A visitor can read exactly one gated Long Guide (beyond the always-open
  teaser slug(s)) for free, with just an email address — no password, no
  verification step required to read that one guide.
- Reading a second gated Long Guide requires a real account: Neon Auth
  sign-up, finished (password set, email verified).
- The teaser slug(s) in `OPEN_TEASER_DEEP_DIVE_SLUGS` stay free with zero
  friction — not even an email — for anyone, any number of times, and
  reading them never counts against the one-free-guide allowance.
- Once a visitor has a finished account, they get a Member Library page:
  every Deep Dive they've read or saved, in one place, available from any
  browser or device (this is the actual value of "finishing" the account).
- Existing Quick Guides (`/dashboard/[slug]`) stay fully public — untouched
  by any of this.

## Non-goals

- No changes to Quick Guides, Pain Points, or any already-public content.
- No changes to the Community/Courses platform's own auth flow — this
  reuses `@neondatabase/auth`/`auth-ui` and `VisitorProfiles`, it doesn't
  fork them.
- No payment/paywall of any kind — "needs an account" is a friction gate,
  not a price.
- Not retrofitting history: visitors who already unlocked the full library
  under the old cookie-only model aren't forcibly logged out or re-gated
  retroactively. (What's left to the builder: whether the old
  `ppss_unlocked` cookie should keep working for guides already read under
  it, or whether it's simply superseded going forward — see below.)

## Anti-goals

- A visitor stuck in an ambiguous state (gave an email, no account, can't
  tell why they're blocked from guide #2) — the gate must say plainly
  "you've used your free guide, finish your account to read more."
- A second, parallel identity system. Account state rides entirely on
  Neon Auth + `VisitorProfiles`, the same system `/courses` and
  `/community` already use — not a new cookie-keyed anonymous-ID table.

## Constraints

- Neon Auth already has its own sign-up/sign-in UI (`AuthView` from
  `@neondatabase/auth-ui`) and its own email-verification flow
  (`emailVerified` on the session user, enforced today in
  `lib/auth/require.ts`'s `requireSession`). Use that flow for "email them
  to finish creating their account" rather than inventing a separate
  invite-email system.
- `VisitorProfiles` today requires a `userRole` (parent|professional) at
  creation (`app/api/auth/set-role/route.ts`) via the `/welcome` role
  picker. A Long-Guide-only reader has no obvious role yet — the gate flow
  needs either a sensible default role or its own lighter-weight profile
  path that doesn't force the role picker before they can read their one
  free guide.
- `middleware.ts` currently gates `/account`, `/community`, `/courses` by
  cookie presence alone (session cookie set → let the request through;
  real validation happens page-side). The new `/account/library` route
  (or wherever this lands) follows the same pattern.
- Must not break the already-shipped, already-committed pieces: the
  always-open teaser slug(s), the reading-progress bar, Share button,
  Download-PDF button, and the 2-question feedback widget all stay as-is
  and keep working for both free and full-account readers.

## Approaches considered

**A. Account created immediately on the email-gate form (recommended).**
The existing Long Guide email-capture form calls Neon Auth's own sign-up
API directly (instead of today's `/api/interest-signups` lead-capture
POST), creating a real `VisitorProfiles`-backed user right away —
unverified, no password set yet. Neon Auth sends its own "finish setting
up your account" email. The visitor reads their one guide immediately
(no verification required for that first read); a lightweight field
(`freeGuideSlug`, see below) records which slug they used it on. Trying a
second gated guide checks `emailVerified` (or account-finished status) —
not finished yet → redirected to finish instead of silently re-prompted
for another email. Reuses 100% of the existing auth system; the only new
pieces are the one-free-guide tracking field and the Member Library page
itself.
*Trade-off:* every single free-guide reader becomes a real (if
unverified) Neon Auth user row, even ones who never come back — heavier
than today's lead-capture-only interest-signups rows, but that's exactly
what "we can email them to finish creating their account" implies, and it
means there's no second system to reconcile later.

**B. Lightweight capture first, account only at guide #2.** Keep today's
`/api/interest-signups`-style capture for guide #1 (no Neon Auth user
created yet), and only create the real account when they hit the second
guide's gate. Cheaper for visitors who read exactly one guide and never
return. *Rejected:* doesn't match "email them to finish creating their
account" (there'd be nothing to finish yet, and no natural moment to send
that email), and it reintroduces a second, temporary identity system
(email → slug mapping) that then has to be reconciled with the real
account the moment they sign up — extra complexity for a case (one-guide
readers) that's the common case Bobby explicitly wants a `finish your
account` nudge to recover.

**C. Full account required to read even the first gated guide.**
Simplest to build (no one-free-guide tracking at all — every gated guide
just requires a finished account). *Rejected:* explicitly against what
Bobby asked for — one guide free for just an email is the point.

Going with **A**.

## Decisions made

- Approach A (above).
- One-free-guide tracking lives on `VisitorProfiles` itself (new optional
  field, e.g. `freeGuideSlug`), not a separate collection — it's one field
  per visitor, not a growing log.
- The Member Library route sits under `/account` (e.g.
  `/account/library`), matching `/courses`' existing gating pattern in
  `middleware.ts` and `lib/auth/require.ts`.
- Teaser slug(s) (`OPEN_TEASER_DEEP_DIVE_SLUGS`) are untouched — still
  zero-friction, still don't touch the one-free-guide allowance.

## What's left to the builder

- Exact UI/copy for the gate at three states: (1) no account yet — show
  the email form; (2) account started, free guide already used on a
  *different* slug — "finish your account to keep reading," with a
  resend-verification-email action; (3) account finished — full access,
  no gate at all.
- Whether `VisitorProfiles`' `userRole` requirement blocks a Long-Guide-
  only signup from finishing cleanly, and if so, the lightest fix (a
  default role, or deferring the `/welcome` role picker until they visit
  `/community` or `/courses` for the first time — Long Guide reading
  itself doesn't need a role).
- Whether the existing `ppss_unlocked` cookie (from before this change)
  should keep unlocking the whole library for visitors who already have
  it, or whether it's simply superseded going forward for new visitors
  only (old cookie holders aren't retroactively re-gated either way, per
  the non-goals above — this is only about whether the cookie keeps doing
  anything once it's no longer how new unlocks work).
- Member Library page content/layout: a straightforward card grid of
  read/saved Deep Dives (joined against their Dashboard data where it
  exists, per the existing build doc's notes) is enough for a first
  version — the wireframe's richer layout can follow.
- "Saved" vs. "read" as two distinct states, or just "read" with no
  separate save action for v1 — the build doc flags both wireframes
  (`MemberLibrary.dc.html`, `MemberLibraryFeedbackOpen.dc.html`) without
  detailing which. Default to "read" only if no further detail surfaces.
- Migration for the new `VisitorProfiles.freeGuideSlug` field, plus any
  new fields for read/saved Deep Dive tracking — both ship as guarded
  migrations against `preview` only, same as every other schema change in
  this project.
