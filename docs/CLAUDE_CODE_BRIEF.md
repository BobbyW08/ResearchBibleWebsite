# Claude Code Brief — where this stands (2026-12-30)

**Read `CLAUDE.md` first.** That stays the single source of truth for what the site is and what's live. This file is the one guiding document on top of it: current verified state, the full wireframe-audit punch list, and the next build (the Parent Situation Router). It replaces every prior handoff doc.

**Superseded and removed, don't look for them:**
- The old Claude.ai project docs (`claude-code-handoff-v9.md` through `v25.md`, `transition-handoff-2026-10-20.md`, `code-update-notes-wireframes-v1.md`) — Payload-only era, already deleted from the project.
- `docs/superpowers/plans/2026-12-23-site-redesign-plan.md` — its 13 tasks are done except Task 11 (status below); a fresh full wireframe audit (this file's main section) now supersedes it as the source of truth for what doesn't match the wireframes.
- `docs/superpowers/specs/2026-12-29-parent-situation-router-research-synthesis.md` — its 3 concrete recommendations are folded directly into `docs/superpowers/plans/2026-12-23-parent-situation-router-plan.md` (Task 2 Step 5, a new recurring-maintenance note after Task 2, and Task 4's logging addition). Don't re-derive them from a separate synthesis doc; they're in the plan now.

**Still active, not superseded:**
- `docs/superpowers/plans/2026-12-23-parent-situation-router-plan.md` + `docs/superpowers/specs/2026-12-23-parent-situation-router-design.md` — the approved design and the 8-task implementation plan for the Situation Router. This is the next real build (see below). Zero code written against it yet.
- `docs/superpowers/plans/2026-12-22-payload-to-strapi-migration-phase1-plan.md` + its design doc, and `docs/superpowers/specs/2026-12-22-member-library-design.md` — separate initiatives, untouched by this consolidation.

---

## Current verified state (2026-12-30)

- Working branch: `migrate/payload-to-strapi`.
- `STRAPI_API_TOKEN` / `STRAPI_APP_TOKEN` mismatch is fixed. Strapi reads work on Preview — confirmed live: `/parent-guides/quick` shows its 20 real Short Guide entries, `/blog/modern` and `/blog/mentalhealth` render from independent `blog-post` entries (migrated off the now-empty `awareness-module` collection; `RETIRED_AWARENESS_MODULE_SLUGS` guard kept intentionally in case either slug resurfaces).
- Logo: `6.png` (dark-background variant) is wired and committed. `7.png` (light-background variant) is uploaded but **not yet wired in** — see "Next small item" below.
- Site-redesign-plan Tasks 1–10, 12, 13 are done. **Task 11 (Tech Safety quiz trim) is still deferred — waiting on Bobby's real 6-question copy.** Don't start it without that copy.
- Open, not part of the plan, carried forward as-is: ~29 pre-existing type-check failures in `app/(app)/account`, `community`, `courses` routes (number ids cast to string) blocking a clean Vercel Preview build of those pages; Strapi cutover to Railway production (Task 11 of the migration plan) still BLOCKED-ON-BOBBY; Next.js security-upgrade nudge logged, not run, treated as a separate task.

## Next small item: wire `7.png` into `logo.tsx`

Bobby already uploaded `7.png` to `assets/logo/` as the light-background variant, to pair with `6.png` (dark-background, already wired). Update `logo.tsx` so it renders `7.png` wherever the surrounding field is light (the sticky/scrolled header, the mobile menu, and any other light-background spot the wordmark currently disappears into) and keeps `6.png` wherever the field is dark (hero header, footer). Use whatever light/dark prop or scroll-state logic the component already has rather than inventing new state if one exists. Verify visually on both the homepage (hero-to-scrolled transition) and an inner page (light header throughout) before calling it done, and update `CLAUDE.md` if the asset file names or swap logic are worth documenting there.

---

## Wireframe audit findings (2026-12-29) — the current punch list

A full page-by-page audit was run against all 14 non-Situation-Router Wireframes-canvas artboards (saved as reference files under `docs/wireframes/*.dc.html`), covering every route including ones the old site-redesign-plan already marked done. Severity: 🔴 missing functionality · 🟠 wrong/drifted content · ⚪ visual nit. Items already covered by an existing Open Item or known deferral are marked `(known, not new)` and don't need re-flagging.

**Biggest gaps, in priority order:**
1. **Member Library (`/account/library`)** — the feedback/filter/progress system is built on the backend (the `GuideFeedback` Payload collection exists) with **zero consuming UI**. No pillar filter pills, no progress/stats card, no feedback popover anywhere, no closing CTA band. The data model itself is a mismatch too: wireframe wants a save/star + read-tracked library across the full 36-guide catalog; live only shows guides the visitor has actually opened, with no save/star concept.
2. **Long Guide (`/parent-guides/long/[slug]`) and Quick Guide (`/parent-guides/quick/[slug]`) detail pages** — missing hero banner/pillar badge, no in-page table of contents, no interactive component slots in the article body, no related-guide link cards, no closing booking CTA on Long Guide; Quick Guide's "decision tree" is just rich text (no branching component), Download PDF/Share are hardcoded disabled stubs, no rating/feedback widget at all.
3. **Homepage (`/`)** — two full sections missing: the "Get every Guide — free" email-capture/account-creation band (gradient + 3 animated preview-card reels), and the closing "Still not sure where to start? Book a call" band.

**Everything else, by route:**

- **`/` (Main.dc.html):** 🟠 Three Paths panels lost their numbered badges, description sentences, and per-card CTA labels. 🟠 QuickCredential section missing its headline. ⚪ Start Here and FAQ headline wording drift from the wireframe. ⚪ Header shows "Courses"/"Community" as two separate "Soon" items vs. one combined item. (known) No Situation Router textarea yet; Tech Safety tile correctly non-quiz.
- **`/about-bobby`:** near-verbatim match. Note (not a new bug): the `about` global has no fallback copy if Strapi returns null — same root cause as the already-logged token issue, just naming that this specific page has nothing to fall back to.
- **`/common-pain-points`:** 🟠 H1/intro copy drift. ⚪ extra "Common situations" eyebrow label not in the wireframe. (known) Router box is a placeholder.
- **`/common-pain-points/[slug]`:** 🔴 hero photo missing entirely. 🔴 right-rail PDF email-capture card missing. 🟠 gradient CTA band should link to the matching Quick Guide but the pain-point data model has no Quick Guide cross-reference field — a code comment says "fix once Task 9 ships," and Task 9 already shipped, so this is now overdue, not just deferred.
- **`/parent-guides/long` + `/parent-guides/quick` (index):** 🔴 Quick Guide index has no CTA footer band at all. 🟠 (deliberate, documented) Long Guide index swaps the account-creation CTA for a newsletter signup. ⚪ no "See all N topics →" cap per pillar — every card renders unconditionally.
- **`/blog`:** 🔴 "Also on Substack" vs. "Site-only" badge distinction is un-capturable — the Strapi `blog-post` schema has no field for it. ⚪ photo slot hidden below `sm` (likely intentional).
- **`/blog/[slug]`:** no wireframe spec exists for the detail page (BlogIndex.dc.html only specs the index); checked against CLAUDE.md's stated spec instead — all 3 documented elements present. 🟠 no category pill/Substack-badge carried onto the detail page. Low-confidence: no hero photo slot (can't confirm against a spec that doesn't exist).
- **`/services`:** 🟠 (deliberate, finalized per code comment) "My Approach" flip-cards show different content (Peer Support/Trauma-Informed/Brain-Based/DBT) than the wireframe's 4 cards — a documented departure, not a regression. ⚪ missing breadcrumb (Organizations page has one, Parents doesn't). ⚪ flip-cards are static, not flip/reveal — deliberate per code comment.
- **`/services/organizations`:** near-total match. ⚪ privacy note appears once instead of twice — cosmetic only.
- **`/tech-safety`:** (known) quiz-trim deferral confirmed still holding; today's page is exactly the documented device-setup guide. Adjacent note for whenever the quiz trim ships: the wireframe's eventual result state should deep-link to a relevant Long Guide — today's guide has no outbound Long Guide link at all.
- **FAQ:** (known, already an Open Item) not restyled to the wireframe anywhere. If/when prioritized: 🔴 no category pill filter bar, 🔴 no closing CTA band, 🟠 crisis-notice block styled/placed differently (correct 988/911 numbers, different treatment), ⚪ 2-col layout with persistent sidebar vs. wireframe's single centered column. **Verify before starting:** confirm whether a dedicated `/faq` route exists on this branch or the homepage `#faq` anchor is still the only FAQ surface — the plan that closed out Task 13 said no dedicated route was built, but the audit that produced this list referenced `/faq` as if one exists; check the actual route tree before assuming either way.

---

## Next major build: Parent Situation Router

The free-text "describe what's going on" intake box — safety check first, then at most one questionnaire step, to one of three terminal outcomes (professional referral, guide content with a Long/Short format choice, or schedule-a-call) — wired as the homepage's primary Start Here entry point and as a fallback box on the Pain Points and Guides indexes. This is the one piece of `Main.dc.html` that's expected not to match the live site yet; the site-redesign plan deliberately deferred it to this separate plan.

Everything needed to build it is in:
- `docs/superpowers/specs/2026-12-23-parent-situation-router-design.md` — the approved design (Approach C: the model only ever picks from a fixed glossary and fixed question bank, never drafts new advice; zero retention of free text anywhere, including at the model provider).
- `docs/superpowers/plans/2026-12-23-parent-situation-router-plan.md` — the 8-task implementation plan, now updated with the research-synthesis additions (safety/red-flags check in Task 2 Step 5, a recurring glossary-maintenance note, and structured enum-only outcome logging in Task 4). Work it task-by-task per its own instructions (`superpowers:subagent-driven-development` or `superpowers:executing-plans`).

Known blockers already flagged in the plan, don't try to work around them: `@anthropic-ai/sdk` is a new dependency and needs Bobby's sign-off before Task 1's commit lands (flag it, don't just add it); `ANTHROPIC_API_KEY` is BLOCKED-ON-BOBBY, so both routes must fail closed to a static fallback when it's absent, never crash.

---

## Build rules (same as `CLAUDE.md`)

`npm run build && npm run lint && npx tsc --noEmit` must all exit zero before any commit, in a clean checkout. The ~29 pre-existing type-check failures in account/community/courses routes are unrelated to this work — confirm they still reproduce before assuming a new failure is caused by something here.

## Working tree notes

`long_guides_upload/`, `short_guides_upload/`, `set-admin-password.ts`, `test-pg-connection.mjs` are Bobby's own one-off scripts — untracked on purpose, not part of the app, leave alone. `docs/wireframes/*.dc.html` are the reference artboards the audit above was run against — keep them; they're the ground truth for any future re-audit.
