# Claude Code Brief — where this stands (2026-12-29)

**Read `CLAUDE.md` first. That stays the single source of truth for what the site is and what's live.** This file exists only to point Claude Code at the right plan docs and say what's actually done vs. not, since the project has accumulated a lot of history in Claude.ai project docs (`claude/claude-code-handoff-v9.md` through `v25.md`, `claude/transition-handoff-2026-10-20.md`) that are now obsolete.

## Those old handoff docs (v9-v25, the Oct 20 transition doc) are superseded

They cover the Payload-only era: the original Payload install, the Drive-to-Payload research-bible sync, and its "sync safety" work (v24/v25). All of that is either shipped long ago, retired (the research-bible feature was removed from the public site, see `db4a3cd`), or made moot by the Strapi migration. Don't start from them. They're left in the Claude.ai project as history; nothing in them should guide new work here.

## Current branch and deploy state (verified 2026-12-29)

- Working branch: `migrate/payload-to-strapi`. `origin/migrate/payload-to-strapi` on GitHub matches local HEAD exactly (no ahead/behind) as of this commit.
- Vercel Preview for this branch (`research-bible-website-git-migr-11cd00-...vercel.app`) builds clean from this branch's HEAD.
- Strapi is live in practice on Railway (`researchbiblewebsite-production-....up.railway.app`) and the Preview deployment reads real content from it (testimonials, pain points, FAQ, long guides). **`CLAUDE.md`'s own "Strapi CMS" section and Task 11 language are stale** - written as if Strapi were still undeployed. Task 13 of the site-redesign plan (below) is supposed to fix this reconciliation; it hasn't happened yet.

## The two active plans

1. **`docs/superpowers/plans/2026-12-23-site-redesign-plan.md`** - 13 tasks, wireframe-vs-live-code mapping for the "PeerParentSupport.org - Wireframes" Design canvas. Companion mapping doc in the Claude.ai project: `claude/code-update-notes-wireframes-v1.md` (useful background, written 2026-12-23, now partly out of date since Tasks 5-10 below landed after it).
   - **Done (code pushed):** Task 1 (homepage hero), Task 2 (homepage Start Here restyle - deliberately *without* the router widget, see below), Task 3 (Pain Point template), Task 4 (Pain Points Index), Task 5 (About Bobby), Task 6 (Services for Organizations), Task 7 (Services for Parents), Task 8 (Guides Index), Task 9 (Quick Guide - new route/content type), Task 10 (Blog Index - new route/content type).
   - **Deferred at Bobby's request:** Task 11 (Tech Safety quiz trim) - waiting on Bobby's real 6-question copy.
   - **Not done:** Task 12 (remove the `/dashboard/adhd` stub route entirely), Task 13 (this plan's own closing CLAUDE.md reconciliation pass - do this last, once 11/12 land or are explicitly left deferred).

2. **`docs/superpowers/plans/2026-12-23-parent-situation-router-plan.md`** + **`docs/superpowers/specs/2026-12-23-parent-situation-router-design.md`** - builds `<SituationRouterWidget>` (the free-text "describe what's going on" box) and inserts it into homepage Start Here and the Pain Points Index. **Zero code has been written against this plan.** It's the one piece of `Main.dc.html` (the homepage wireframe artboard) that doesn't match the live site, and that's expected: the site-redesign plan's Task 2 explicitly defers this widget to this separate plan. This is the next real build task if homepage parity with the wireframe matters now.

## Bugs to fix before touching more content

- **`STRAPI_API_TOKEN` / `STRAPI_APP_TOKEN` name mismatch.** Vercel's project env has `STRAPI_APP_TOKEN`; the code (`lib/strapi-client.ts`) reads `STRAPI_API_TOKEN`. Every Strapi read currently throws and silently falls back to `[]`/`null`. This is why 20 already-published Short Guide ("Quick Guide") entries don't render on `/parent-guides/quick` - the data's fine, the client never successfully queries it. Fix in Vercel project settings (Preview env, and Production once Strapi is actually cut over there), not in code.
- **`/blog` has zero content**, separately from the bug above: no `blog-post` entries exist in Strapi yet. The two Awareness Module entries (`modern`, `mentalhealth`) are still typed as `awareness-module` and need to be authored as `blog-post` entries. This is Bobby's content task in Strapi admin, not a code fix.

## Working tree notes (as of this commit)

- `long_guides_upload/`, `short_guides_upload/` - Bobby's own one-off bulk-upload scripts/data for populating Strapi (used to land the 20 Short Guide entries). Left untracked/ignored on purpose; not part of the app.
- `set-admin-password.ts`, `test-pg-connection.mjs` - ad hoc one-off scripts, same story.
- A pending, **uncommitted** logo asset swap (four `PeerParentSupportLogo*.svg` files showing as deleted, three new `assets/logo/*.png` untracked) was sitting in the working tree. Left alone, not committed, since it wasn't confirmed finished - check with Bobby before assuming it's ready.

## Build rules

Same as `CLAUDE.md`: `npm run build && npm run lint && npx tsc --noEmit` must all exit zero before any commit, in a clean checkout. `CLAUDE.md`'s Open Items still lists roughly 29 pre-existing type-check failures in the account/community/courses routes (unrelated to this work) - confirm whether those still reproduce before assuming a failure here is caused by new work.
