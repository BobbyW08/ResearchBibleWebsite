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
- Logo: both variants are wired. `6.png` (dark-background) renders wherever `<Logo onDark>` is passed (footer, hero header pre-scroll); `7.png` (light-background) renders by default (sticky/scrolled header, mobile menu). Verified visually on the homepage scroll transition and an inner page (`/about-bobby`, desktop + mobile menu).
- Site-redesign-plan Tasks 1–10, 12, 13 are done. **Task 11 (Tech Safety quiz trim) is still deferred — waiting on Bobby's real 6-question copy.** Don't start it without that copy.
- Open, not part of the plan, carried forward as-is: Strapi cutover to Railway production (Task 11 of the migration plan) still BLOCKED-ON-BOBBY.
- **Next.js security-upgrade done (2026-12-30):** upgraded 16.4.0 → 16.5.3 (same major, no codemod) via `next upgrade --agent=security` in an isolated worktree, merged as PR #15. `experimental.agentUpgrade: "security"` is now set in `next.config.ts`. The one-time nudge no longer fires.
- **Correction (2026-12-30):** the previously-logged "~29 pre-existing type-check failures in `app/(app)/account`, `community`, `courses`" no longer reproduce — `npx tsc --noEmit` exits 0 clean on this branch as of this session. Don't assume those errors still exist; they were apparently fixed since last logged. If a future session needs them, re-verify first rather than trusting this note.

---

## Wireframe audit findings (2026-12-29) — the current punch list

A full page-by-page audit was run against all 14 non-Situation-Router Wireframes-canvas artboards (saved as reference files under `docs/wireframes/*.dc.html`), covering every route including ones the old site-redesign-plan already marked done. Severity: 🔴 missing functionality · 🟠 wrong/drifted content · ⚪ visual nit. Items already covered by an existing Open Item or known deferral are marked `(known, not new)` and don't need re-flagging.

**Biggest gaps, in priority order:**
1. ~~**Member Library (`/account/library`)**~~ — **done (2026-12-30).** Full 36-guide catalog (not just opened guides), pillar filter pills, progress/stats card, star/save (new `VisitorProfiles.savedSlugs` field + `/api/account/library/save` toggle route + migration `20261230_000000_visitor_profiles_library_fields`), the feedback popover (`components/marketing/account/library-feedback-widget.tsx`, posting to the existing `/api/docs/feedback` with sentinel slug `member-library`), closing gradient CTA band. **Scope ruling:** the wireframe's "X of 72 read" (Long+Quick combined) is NOT wired — that needs Quick Guide read-tracking, which means making `/parent-guides/quick/[slug]` session-aware, which is squarely item 2's job (it's already getting a rating widget there). Doing it here would've duplicated that work; the progress card today shows Long Guides only (X of 36). `VisitorProfiles.readShortSlugs` is already migrated and ready for item 2 to fill in.
2. ~~**Long Guide (`/parent-guides/long/[slug]`) and Quick Guide (`/parent-guides/quick/[slug]`) detail pages**~~ — **done (2026-12-30).** Long Guide: hero banner + pillar badge, in-page TOC with scroll-spy (also fixed unstyled Strapi Blocks headings along the way - a pre-existing Open Item, same root cause), related-guide cards (same-pillar + paired Quick Guide), closing booking CTA. Also fixed a live bug: Download PDF was fetching a route that doesn't exist. Quick Guide: real PDF pipeline (print page + route, mirrors the Long Guide's), Share wired, rating/feedback widget (reused `DeepDiveFeedback` - it's generic by slug already). **Decision tree, per Bobby's call:** added `ShortGuide.decisionSteps`, a new structured Strapi field (question/yesOutcome/noOutcome), rendered as the wireframe's flattened yes/no sequence. Non-destructive - the old rich-text `decisionTree` field is untouched and still renders for any guide not yet re-authored into the new field. Quick Guide read-tracking (`VisitorProfiles.readShortSlugs`) is now wired into this page too, closing the loop flagged in item 1 - the Member Library's progress card now counts Long + Quick Guide reads together. **Still open:** Bobby needs to re-enter each of the 20 live Quick Guides' decision trees into the new `decisionSteps` field in Strapi for them to render as the new component instead of the old rich text.
3. ~~**Homepage (`/`)**~~ — **done (2026-12-30).** Both missing sections added: "Get every Guide — free" email-capture/account-creation band (`guide-library-cta.tsx`) and the closing "Still not sure where to start?" booking band (`final-call-cta.tsx`). The email form reuses the Long Guide gate's account-creation flow (`/api/docs/account-gate`, loosened to accept no slug). **Not done:** the wireframe's 3 animated preview-card reels are a static sample of real guide titles, not live-catalog/animated - a follow-up, not blocking.

**Everything else, by route:**

- **`/` (Main.dc.html):** ~~Three Paths panels and QuickCredential headline fixed (2026-12-30)~~ — numbered badges (1/2/3), description sentences, and per-card CTA labels restored on the Three Paths panels; QuickCredential's "Not a clinician. Someone who's been there." headline restored. ⚪ Start Here and FAQ headline wording drift from the wireframe (not touched — nit, not prioritized). ⚪ Header shows "Courses"/"Community" as two separate "Soon" items vs. one combined item. (known) No Situation Router textarea yet; Tech Safety tile correctly non-quiz.
- **`/about-bobby`:** near-verbatim match. Note (not a new bug): the `about` global has no fallback copy if Strapi returns null — same root cause as the already-logged token issue, just naming that this specific page has nothing to fall back to.
- **`/common-pain-points`:** 🟠 H1/intro copy drift. ⚪ extra "Common situations" eyebrow label not in the wireframe. (known) Router box is a placeholder.
- **`/common-pain-points/[slug]`:** ~~all three fixed (2026-12-30)~~ — hero photo placeholder added (real art still pending, same as other temp-photo spots); right-rail PDF email-capture card added (reuses the account-gate flow, keyed to the paired Quick Guide's slug); the gradient CTA band now links to the matching Quick Guide when one exists. The "Quick Guide cross-reference field" the old comment wanted turned out unnecessary — the existing `deepDive` link (Pain Point → Long Guide) combined with the Short Guide ↔ Long Guide relation (already used by the Long Guide page's related-card work) resolves the pairing without any new Pain Point schema field. Falls back to the old Long-Guide-pointing copy for any pain point whose Long Guide has no Quick Guide pair yet.
- **`/parent-guides/long` + `/parent-guides/quick` (index):** ~~Quick Guide index CTA footer added (2026-12-30)~~ — reuses the homepage's `GuideLibraryCta` (already fully generic). 🟠 (deliberate, documented) Long Guide index swaps the account-creation CTA for a newsletter signup. ⚪ no "See all N topics →" cap per pillar — every card renders unconditionally.
- **`/blog`:** ~~Substack badge field added (2026-12-30)~~ — `blog-post` schema now has `alsoOnSubstack` (boolean, default false, non-destructive), rendered as the wireframe's "● Also on Substack" badge. ⚪ photo slot hidden below `sm` (likely intentional).
- **`/blog/[slug]`:** no wireframe spec exists for the detail page (BlogIndex.dc.html only specs the index); checked against CLAUDE.md's stated spec instead. ~~Substack badge carried onto the detail page (2026-12-30)~~, next to the existing category pill. Low-confidence: no hero photo slot (can't confirm against a spec that doesn't exist).
- **`/services`:** 🟠 (deliberate, finalized per code comment) "My Approach" flip-cards show different content (Peer Support/Trauma-Informed/Brain-Based/DBT) than the wireframe's 4 cards — a documented departure, not a regression. ⚪ missing breadcrumb (Organizations page has one, Parents doesn't). ⚪ flip-cards are static, not flip/reveal — deliberate per code comment.
- **`/services/organizations`:** near-total match. ⚪ privacy note appears once instead of twice — cosmetic only.
- **`/tech-safety`:** (known) quiz-trim deferral confirmed still holding; today's page is exactly the documented device-setup guide. Adjacent note for whenever the quiz trim ships: the wireframe's eventual result state should deep-link to a relevant Long Guide — today's guide has no outbound Long Guide link at all.
- **FAQ:** ~~restyled to match FAQ.dc.html (2026-12-30)~~ — category pill filter bar added (`components/marketing/faq-category-filter.tsx`), closing "Still have a question? Book a free call" CTA band added, and the safety callout restyled to the wireframe's black "If this is an emergency" band with the brand-red-bright heading (same treatment as the Long/Quick Guide pages). ⚪ kept its own 2-col layout with persistent sidebar rather than the wireframe's single centered column — a deliberate difference, not a gap.

---

## Parent Situation Router — done, merged (2026-12-30)

All 8 tasks built on branch `parent-situation-router` (forked from `migrate/payload-to-strapi`), `@anthropic-ai/sdk` dependency approved by Bobby. Merged via PR #14: https://github.com/BobbyW08/ResearchBibleWebsite/pull/14 (merge commit `5d8e4be3`). Preview deployment confirmed `READY` from that commit. Live on `migrate/payload-to-strapi` today.

**A final whole-branch review caught 4 Critical issues before merge, all now fixed and test-covered:** the classification calls used a forced `tool_choice` that Claude Sonnet 5.6 rejects with a 400 (confirmed against Anthropic's own migration docs, not just the reviewer's say-so) — and that failure was silently swallowed into a "no risk detected" default, meaning a real crisis disclosure would have gotten the generic fallback questionnaire instead of the professional-referral/911-988 path. The other three Criticals: any API failure (not just the `tool_choice` one) was treated as "no risk found" rather than "safety check unavailable"; the questionnaire follow-up call had no risk/hardStop field at all, so a crisis disclosure made *during* the 3-question follow-up had no escalation path; and the model was only ever sent glossary/question IDs, never the actual human-reviewed `whyText`/question text, so it was writing unreviewed prose instead of lightly rewording a reviewed sentence. **Lesson for next time: the mock server used for Task 8's live-browser testing accepted the forced-`tool_choice` request happily, which is exactly why that testing didn't catch the 400. A real `ANTHROPIC_API_KEY` test is what actually proves this path works — don't treat mock-server-green as sufficient for anything safety-critical.**

8 Important + 6 Minor findings also fixed (contradictory-output handling, dead-end guide links, a client-supplied ID written to logs, no request timeout, no escape hatch for a parent who can't honestly check the safety box, overclaiming "nothing is saved" copy given Anthropic's flagged-content retention exception, no retry path, test gaps). 44/44 situation-router tests + 116/116 repo-wide green; build/lint/tsc clean; live-verified every branch (crisis hard-stop, gate decline, questionnaire→bookACall, the new unavailable/retry path).

**Rulings made during the fix pass (recorded in the PR description and git history — Bobby's call to revisit, not re-litigate blind):**
- A parent who checks "I can't confirm this" on the safety gate is treated conservatively as a declared risk (shows the crisis line).
- The privacy caption was rewritten — the original claimed nothing is ever sent anywhere, which isn't accurate given Anthropic's flagged-content retention exception.
- The standing disclaimer and crisis-line copy reuse `/legal`'s existing reviewed text, since the plan's referenced copy-drafts file doesn't exist in this repo.

**Deliberately left to Bobby, not fixed:** the safety checkbox gate being UI-only by design (not a security boundary — this was always the design's intent, just flagged for awareness), shared-IP rate-limit sharing, and the glossary/question bank's clinical wording.

Design/plan docs (`docs/superpowers/specs/2026-12-23-parent-situation-router-design.md`, `docs/superpowers/plans/2026-12-23-parent-situation-router-plan.md`) are historical record of what was built, not next steps — the work itself is done pending merge.

---

## Build rules (same as `CLAUDE.md`)

`npm run build && npm run lint && npx tsc --noEmit` must all exit zero before any commit, in a clean checkout. The ~29 pre-existing type-check failures in account/community/courses routes are unrelated to this work — confirm they still reproduce before assuming a new failure is caused by something here.

## Working tree notes

`long_guides_upload/`, `short_guides_upload/`, `set-admin-password.ts`, `test-pg-connection.mjs` are Bobby's own one-off scripts — untracked on purpose, not part of the app, leave alone. `docs/wireframes/*.dc.html` are the reference artboards the audit above was run against — keep them; they're the ground truth for any future re-audit.
