# Payload → Strapi migration (peerparentsupport.org)

## Intent / why

Bobby wants off Payload CMS because its admin UI and local-API/migration developer
experience is frustrating (hand-written SQL migrations run by hand against Neon,
a local-API script path that Claude Code's safety rules won't let an agent drive
directly, an admin panel that's awkward to work in day to day). Strapi replaces
it: a more conventional admin UI, content-type builder, and REST/GraphQL API.

## Goals

- Replace Payload with Strapi as the site's CMS, with content editing happening
  in Strapi's admin panel instead of Payload's.
- Zero data loss for anything currently live: Testimonials, Pain Points,
  Awareness Modules, Deep Dives, the FAQ/Footer/SiteSettings/About globals, and
  Media.
- No live-site downtime or broken pages during the migration.
- Host Strapi somewhere that actually supports it (Railway), while the Next.js
  frontend keeps deploying to Vercel as it does today.

## Non-goals (for this migration)

- Migrating or even touching Neon Auth (visitor sign-in, `/account`,
  `/community`, `/courses` auth) — that system has nothing to do with Payload
  and is explicitly out of scope.
- Launching the Community/Courses platform. Those collections (VisitorProfiles,
  Posts, Comments, Reports, LessonProgress, Entitlements, Enrollments, Courses,
  Lessons) are built but not linked live today, so they get ported on their own
  timeline with no urgency, after the live content types are done.
- Redesign/wireframe work. That's a separate, unrelated effort on
  `redesign/wireframes-rebuild` and stays there untouched by this migration.
- Changing Vercel as the frontend host.

## Anti-goals

- A half-migrated state where some live pages read Payload and others read
  Strapi with no clear boundary — confusing to reason about and to roll back.
- Silently dropping the `payload_cms` Postgres schema before data is verified
  migrated and the site has been running on Strapi without issue. (This repo
  already has a precedent for leaving a retired schema inert rather than
  dropping it immediately — the orphaned `public` schema from a previous
  migration — so the same discipline applies here.)

## Constraints

- Production site is live on Vercel today; changes must not break it mid-flight.
- Strapi cannot run on Vercel (confirmed via web search: Vercel's serverless
  functions don't support the persistent Node process, DB connection pooling,
  or admin-panel session handling Strapi needs — this is consistent across
  Strapi's own docs, Vercel's community forum, and third-party write-ups).
  Railway is the chosen host for the Strapi backend.
- Payload's local-API scripts are already blocked from direct execution by
  Claude Code's auto-mode destructive-action classifier in this environment;
  schema/data work must go through committed code (migrations, seed scripts)
  the same way Payload's did, not ad hoc one-off scripts.
- This environment's device bridge cannot open a direct Postgres TCP
  connection to Neon (proxy only allow-lists by host name, not raw TCP) — any
  step that needs a live DB connection (verifying a migration applied, running
  Strapi's bootstrap against Neon) has to be run by Bobby from his own
  PowerShell, the same limitation already documented for Payload's migrations.
- Line-ending discipline from the existing codebase (mixed CRLF/LF, no
  `.gitattributes`) applies to every new file this migration adds.

## Approaches considered

**Hosting for the Strapi backend:**
1. Strapi Cloud — zero ops, additional recurring cost on top of Vercel + Neon
   + Railway would add.
2. **Railway (chosen)** — Bobby is already familiar with it; deploys like a
   normal Node app; cheap; avoids both the DX pain of Payload and the ops
   burden of a bare VPS.
3. Self-hosted VPS/DigitalOcean — cheapest long-run, most manual ops (patching,
   uptime, backups) — rejected as trading one kind of pain for another.

**Migration sequencing:**
1. Big-bang — build the whole Strapi schema, migrate all 17 collections and
   cut over in one deploy. Fast but all-or-nothing risk on a live site, and
   wastes effort front-loading collections (Community/Courses) nobody is using
   yet.
2. **Phased, live-content-first (chosen)** — stand up Strapi fresh, port only
   the collections actually serving live traffic first (Testimonials,
   PainPoints, AwarenessModules, DeepDives, Media, and the FAQ/Footer/
   SiteSettings/About globals), migrate their data, repoint the Next.js readers,
   verify in production, then port the dormant Community/Courses collections
   afterward with no live-traffic pressure.
3. Strangler/dual-read — run Strapi and Payload side by side with a feature
   flag per content type. More infrastructure than this migration needs, given
   Bobby is the only content editor and can tolerate a short, explicit cutover
   per content type rather than needing simultaneous dual-source reads.

**Branching:**
- A dedicated branch off `main` (`migrate/payload-to-strapi`), not mixed into
  `redesign/wireframes-rebuild`. The two efforts are orthogonal; keeping them
  separate means either can be reviewed, merged, or rolled back independently.
  (Already created and based on current `origin/main`.)

## Decisions made (Bobby's calls)

- Target CMS: Strapi.
- Hosting: Railway.
- Sequencing: phased, live content types first; Community/Courses collections
  later, at no particular urgency.
- Branch: `migrate/payload-to-strapi`, off `main`.

## What's left to the builder (the plan)

- Exact Strapi version to scaffold (latest v5) and project layout
  (monorepo subfolder, e.g. `cms/`, vs a sibling repo — recommend a `cms/`
  subfolder in this same repo so both frontend and backend code review
  together, unless Bobby prefers a separate repo for the Strapi backend).
- Content-type schema for each of the 6 live content types/globals, matching
  Payload's current fields (readable from `src/payload/collections/*.ts` and
  `src/payload/globals/*.ts` on `main`).
- Neon schema choice for Strapi's tables (new `strapi` schema in the same Neon
  project, alongside the existing `payload_cms` and orphaned `public` schemas)
  vs. a wholly separate database — recommend same project, new schema, to
  avoid a second Neon project/connection string to manage.
- A one-time data export/import script (Payload local API or raw SQL export →
  Strapi's content-manager API or bootstrap seed) for the 6 live content types'
  existing data (5 testimonials, 6 FAQ items, 10 pain points, 2 awareness
  modules, 36 deep dives, FAQ/Footer/SiteSettings/About globals, Media files).
- Rewriting `lib/payload-client.ts`, `lib/payload-globals.ts`,
  `lib/pain-points-reader.ts` (and anything reading Media) to call Strapi's
  REST or GraphQL API instead of Payload's local API, including how the Strapi
  API URL and an API token get into Vercel's env vars for Preview and
  Production.
- `/admin` route removal/replacement: Payload's admin lives inside the Next.js
  app today (`app/(payload)/admin/...`); Strapi's admin is a separate app on
  Railway, so that route and its auth wiring goes away from this repo.
- CLAUDE.md and `claude/code-update-notes-wireframes-v1.md` updates once each
  phase lands, same discipline as the rest of this project's work.
