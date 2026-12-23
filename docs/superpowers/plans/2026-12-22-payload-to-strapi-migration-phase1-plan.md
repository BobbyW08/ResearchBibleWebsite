# Payload to Strapi Migration — Phase 1 (Live Content Types) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Payload CMS with Strapi v5 (hosted on Railway) as the source of truth for the site's 5 live-traffic content types and 4 globals, with zero data loss and no production downtime, while Neon Auth, the Community/Courses collections, and GuideFeedback stay on Payload for a later phase.

**Architecture:** A new Strapi v5 TypeScript app lives in `cms/` in this same repo, backed by a new `strapi` Postgres schema in the same Neon project (`payload_cms` stays inert, not dropped). Next.js keeps deploying to Vercel; it talks to Strapi over REST instead of Payload's local API. A one-time Node script reads the current `payload_cms` tables via raw SQL, converts Lexical rich text to Strapi's Blocks format, and POSTs the result into Strapi's content-manager REST API using an admin API token. `/admin` (Payload's embedded admin) is removed only after Bobby confirms the production site is serving correctly from Strapi.

**Tech Stack:** Strapi v5 (TypeScript), `@strapi/blocks-react-renderer` (new frontend dependency — see Global Constraints), Railway (Strapi host), Neon Postgres (`strapi` schema, same project as `payload_cms`), existing Next.js/Vercel frontend.

**Spec:** `docs/superpowers/specs/2026-12-22-payload-to-strapi-migration-design.md`

## Global Constraints

- Branching: this plan's work happens on `migrate/payload-to-strapi`, which is now based on the completed `redesign/wireframes-rebuild` (folded in per Bobby's instruction), not on bare `main` as the spec's own "Branching" section originally said — the spec is stale on this one point; the branch relationship actually in place is authoritative.
- Scope is exactly the spec's "6 live content types/globals": Testimonials, PainPoints, AwarenessModules, DeepDives, Media, and the FAQ/Footer/SiteSettings/About globals. VisitorProfiles, Posts, Comments, Reports, LessonProgress, Entitlements, Enrollments, Courses, Lessons, InterestSignups, and **GuideFeedback** (added to Payload this same week, not in the spec's original 6) all stay on Payload — out of scope for this plan.
- New dependency needed and not yet approved under CLAUDE.md's "no new dependencies without approval" rule: **`@strapi/blocks-react-renderer`** (and its Strapi-side counterpart, the built-in Blocks rich-text field — no separate package needed there). Recommended over a Markdown round-trip because it's Strapi's own first-party renderer, keeps rich text editable in Strapi's native block editor, and avoids a lossy Lexical→Markdown→Blocks-JSON double conversion. Flagged for one-line sign-off alongside this plan's review, not decided unilaterally.
- Schema changes to Strapi's own tables happen through Strapi's own migration mechanism (its content-type schema files drive its own DB sync) — this is a different system from `src/migrations/`, which stays exactly as-is for Payload's remaining collections.
- This sandbox cannot open a live connection to the Neon Postgres project or to Railway. Every task below that needs one is split into "write and locally verify the code" (sandbox) and "run it for real" (Bobby, PowerShell, exact steps given).
- Local verification of Strapi code in this sandbox uses Strapi's SQLite dev mode — never point a sandbox-run Strapi instance at the real Neon connection string.
- Line-ending discipline from the rest of the repo (mixed CRLF/LF, no `.gitattributes`) applies to every file this plan touches outside `cms/` (a fresh scaffold, `cms/` can use LF throughout with no existing-file conflict).

## Review Focus

- A Deep Dive whose Lexical body contains only the two block kinds the current reader actually converts (paragraphs, bullet lists) must render identically in Blocks format — the migration script's conversion function is tested against a fixture built from the real shapes `lexicalToContentBlocks` already handles, not a hand-wavy "should work" claim.
- A Pain Point or Awareness Module with an empty optional field (e.g. no `exampleScenario`, no `deepDive`) must not crash the Strapi content-type validation or the Next.js mapper — tested with a minimal fixture missing every optional field.
- The ADHD page's `[COMPONENT: X]` marker injection must still locate and replace every marker once rich text moves from Lexical AST traversal to Blocks-JSON traversal — tested against a fixture containing multiple markers, including one at the very start and end of the body.
- The data migration script must be re-runnable without creating duplicate Strapi entries if it's run twice (e.g. after a partial failure) — tested by running the fixture import twice and asserting entry counts don't double.
- The parent-content-sync webhook (`app/api/webhooks/parent-content-sync/route.ts`) must keep validating and deduplicating exactly as it does against Payload today, now against Strapi — tested with a duplicate-slug payload asserting no second draft is created.

---

## Task 1: Scaffold the Strapi app

**Files:**
- Create: `cms/` (full Strapi v5 TypeScript project, generated)
- Create: `cms/.gitignore` (Strapi's own, plus `.env`)
- Modify: repo root `.gitignore` if needed so `cms/node_modules`, `cms/.tmp`, `cms/dist` are excluded via `cms/.gitignore` alone

**Interfaces:**
- Produces: a runnable Strapi project at `cms/` using SQLite for local dev, buildable with `npm run build` inside `cms/`.

- [ ] **Step 1: Look up the current `create-strapi-app` CLI syntax via Context7** (the v5 scaffold flags — TypeScript, non-interactive, no-run — may have changed since training data; confirm exact flags before running).
- [ ] **Step 2: Scaffold the project**

Run from the repo root: `npx create-strapi-app@latest cms --typescript --skip-cloud --no-example <any other non-interactive flags Context7 confirmed>`

- [ ] **Step 3: Verify it boots locally against SQLite**

Run: `cd cms && npm run develop` (or the v5 equivalent Context7 confirms), hit `Ctrl+C` once the admin panel is reachable at `http://localhost:1337/admin` without an error in the terminal.
Expected: no uncaught error in the Strapi boot log.

- [ ] **Step 4: Commit**

```bash
git add cms/
git commit -m "Scaffold Strapi v5 app in cms/"
```

## Task 2: Define the Strapi collection types

**Files:**
- Create: `cms/src/api/testimonial/content-types/testimonial/schema.json`
- Create: `cms/src/api/pain-point/content-types/pain-point/schema.json`
- Create: `cms/src/api/awareness-module/content-types/awareness-module/schema.json`
- Create: `cms/src/api/deep-dive/content-types/deep-dive/schema.json`
- (Strapi's `strapi generate` or the admin Content-Type Builder will also create matching `controllers/`, `routes/`, `services/` folders for each — accept the generated defaults unless a step below says otherwise)

**Interfaces:**
- Produces: four Strapi collection types whose field names exactly match the mapper functions in Task 6 (`slug`, `tag`, `title`, `cardTeaser`, `headline`, `icon`, `intro`, `exampleScenario`, `whatHappening`/`body` as Blocks, `backfires[]{title,body}`, `tries[]{title,details}`, `support`, `crisis`, `deepDive{href,label}`, `related[]{href,label}`, `featured`, `pillar`, `description`, `noindex`, `sections[]{heading,body}` for Awareness Module).

- [ ] **Step 1: Generate `testimonial` with `strapi generate`**

Fields (from `src/payload/collections/Testimonials.ts`): `quote` (text, long), `attribution` (text, short), both required.

- [ ] **Step 2: Generate `pain-point` with `strapi generate`**

Fields (from `src/payload/collections/PainPoints.ts`): `slug` (UID or unique text, required), `tag` (text, required), `title` (text, required), `cardTeaser` (text, long), `headline` (text), `icon` (enumeration, options exactly `Flame, Smartphone, Ear, CloudLightning, Moon, Pencil, Hand, Clock, Angry, HeartCrack, Globe, TrendingUp`, required), `featured` (boolean, default `false`), `intro` (text, long, required), `exampleScenario` (text, long), `whatHappening` (rich text — Blocks), `backfires` (component, repeatable: `title` text required + `body` text long required), `tries` (component, repeatable: `title` text required + `details` text long required), `support` (text, long), `crisis` (boolean, default `false`), `deepDive` (component, single: `href` text + `label` text), `related` (component, repeatable: `href` text required + `label` text required). Enable Draft & Publish on this content type (matches Payload's `versions: { drafts: true }`).

- [ ] **Step 3: Generate `awareness-module` with `strapi generate`**

Fields (from `src/payload/collections/AwarenessModules.ts`): `slug` (unique text, required), `tag` (text, required), `title` (text, required), `cardTeaser` (text, long), `headline` (text), `icon` (text — Payload stores this as a plain string here, not a select), `intro` (text, long), `sections` (component, repeatable: `heading` text required + `body` rich text/Blocks), `crisis` (boolean, default `false`), `deepDive` (component, single, shared definition with pain-point's), `related` (component, repeatable, shared definition with pain-point's). Enable Draft & Publish.

- [ ] **Step 4: Generate `deep-dive` with `strapi generate`**

Fields (from `src/payload/collections/DeepDives.ts`): `slug` (unique text, required), `title` (text, required), `pillar` (enumeration: `stabilize, connect, structure, adapt`, required), `description` (text, long), `body` (rich text — Blocks, required), `noindex` (boolean, default `false`). Enable Draft & Publish.

- [ ] **Step 5: Share the `deepDive` and `related` component definitions** between `pain-point` and `awareness-module` rather than duplicating them — put them under `cms/src/components/shared/` (`shared.deep-dive`, `shared.related-link`).

- [ ] **Step 6: Rebuild and verify Strapi starts with all four content types visible in the admin's Content-Type Builder**

Run: `cd cms && npm run build && npm run develop`
Expected: no schema errors in the boot log; Testimonial, Pain Point, Awareness Module, and Deep Dive all appear under Content Manager.

- [ ] **Step 7: Commit**

```bash
git add cms/src/api cms/src/components
git commit -m "Define Strapi content types for Testimonials, PainPoints, AwarenessModules, DeepDives"
```

## Task 3: Define the Strapi single types (globals)

**Files:**
- Create: `cms/src/api/faq/content-types/faq/schema.json`
- Create: `cms/src/api/footer/content-types/footer/schema.json`
- Create: `cms/src/api/site-setting/content-types/site-setting/schema.json`
- Create: `cms/src/api/about/content-types/about/schema.json`

**Interfaces:**
- Produces: four single types whose field names match Task 7's global-reader rewrite.

- [ ] **Step 1: Generate `faq` as a single type**

Fields (from `src/payload/globals/FAQ.ts`): `items` (component, repeatable: `question` text required, `answer` text long required, `category` enumeration `what-this-is, cost-scheduling, safety-boundaries, organizations`, optional).

- [ ] **Step 2: Generate `footer` as a single type**

Fields (from `src/payload/globals/Footer.ts`): `tagline` (text), `contactEmail` (email), `copyrightText` (text, long).

- [ ] **Step 3: Generate `site-setting` as a single type**

Fields (from `src/payload/globals/SiteSettings.ts`): `substackSubdomain` (text), `calComUrl` (text).

- [ ] **Step 4: Generate `about` as a single type**

Fields (from `src/payload/globals/About.ts`): `heroSubhead` (text), `credentialBadge` (text), `photo` (media, single image), `shortAboutParagraphs` (component, repeatable: `paragraph` text long required), `cprsId` (text), `currentRole` (text), `training` (text), `prior` (text), `also` (text).

- [ ] **Step 5: Rebuild and verify all four single types appear in the admin**

Run: `cd cms && npm run build && npm run develop`
Expected: no schema errors; FAQ, Footer, Site Setting, About all appear under Content Manager as single types.

- [ ] **Step 6: Commit**

```bash
git add cms/src/api
git commit -m "Define Strapi single types for FAQ, Footer, SiteSettings, About"
```

## Task 4: Point Strapi at Neon Postgres (code only, not run against Neon here)

**Files:**
- Modify: `cms/config/database.ts`
- Modify: `cms/.env.example` (new file, Strapi scaffolds one — extend it)

**Interfaces:**
- Consumes: a `DATABASE_URL` env var distinct from Payload's `DATABASE_URI`, pointed at the same Neon project but with `?options=-c search_path=strapi` (or Strapi's `schema` connection option, whichever Context7's current docs show) so Strapi's tables land in a new `strapi` schema, never touching `payload_cms`.
- Produces: `cms/config/database.ts` exporting Strapi's standard `({ env }) => ({...})` config shape with a `postgres` client reading `DATABASE_URL`, `DATABASE_SSL` (Neon requires SSL), and the `strapi` schema.

- [ ] **Step 1: Look up Strapi v5's current Postgres connection config shape (including how to set the target schema) via Context7.**
- [ ] **Step 2: Write `cms/config/database.ts`** per Context7's confirmed shape, reading `DATABASE_URL`, `DATABASE_SSL=true`, and the `strapi` schema from env vars (with SQLite as the `develop`-only fallback when `DATABASE_URL` is unset, so Task 1-3's local verification keeps working).
- [ ] **Step 3: Document the env vars Bobby will need to set** (names only, no values) in `cms/.env.example`: `DATABASE_URL`, `DATABASE_SSL`, `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`.
- [ ] **Step 4: Confirm `npm run build` still succeeds in `cms/` with no `DATABASE_URL` set** (SQLite fallback path), since this sandbox cannot test the Postgres path.

Run: `cd cms && npm run build`
Expected: exits 0.

- [ ] **Step 5: Commit**

```bash
git add cms/config/database.ts cms/.env.example
git commit -m "Configure Strapi for Neon Postgres (strapi schema), SQLite fallback for local dev"
```

## Task 5: Write the Lexical-to-Blocks conversion function

**Files:**
- Create: `lib/migration/lexical-to-strapi-blocks.ts`
- Test: `lib/migration/lexical-to-strapi-blocks.test.ts`

**Interfaces:**
- Produces `lexicalToStrapiBlocks(lexical: unknown): StrapiBlocksNode[]` and the `StrapiBlocksNode` type it returns, both exported from this file. `lexicalToStrapiBlocks` converts a Payload Lexical `root.children` tree into Strapi's Blocks JSON array, handling exactly the two node kinds the current renderer already supports (paragraph, unordered list), with any other node kind degrading to a plain paragraph of its concatenated text (matching `lexicalToContentBlocks`'s existing fallback behavior in `lib/pain-points-reader.ts`).
- Consumed by: Task 6's migration script (the one-time conversion of existing Payload data). Task 7 and Task 9 import only the `StrapiBlocksNode` type from this file — each writes its own small converter against a *different*, differently-shaped `ContentBlock` type already in the codebase (see each task's own Interfaces block for why: `lib/pain-points.ts`'s `ContentBlock` — `{kind: "p"|"stat"|"list", html|items}` — is not the same type as `lib/parent-content/frontmatter.ts`'s `ContentBlock` — `{discriminant: "p"|"stat"|"list", value}` — despite the shared name, so a single shared converter would silently target the wrong one at one of the two call sites).

- [ ] **Step 1: Write the failing tests**

```ts
test("converts a paragraph node to a Strapi Blocks paragraph", () => {
  const lexical = { root: { children: [{ type: "paragraph", children: [{ text: "Hello" }] }] } };
  assert.deepEqual(lexicalToStrapiBlocks(lexical), [
    { type: "paragraph", children: [{ type: "text", text: "Hello" }] },
  ]);
});

test("converts a list node to a Strapi Blocks list", () => {
  const lexical = {
    root: {
      children: [
        { type: "list", children: [
          { children: [{ text: "First" }] },
          { children: [{ text: "Second" }] },
        ] },
      ],
    },
  };
  assert.deepEqual(lexicalToStrapiBlocks(lexical), [
    { type: "list", format: "unordered", children: [
      { type: "list-item", children: [{ type: "text", text: "First" }] },
      { type: "list-item", children: [{ type: "text", text: "Second" }] },
    ] },
  ]);
});

test("returns an empty array for a body with no children", () => {
  assert.deepEqual(lexicalToStrapiBlocks({ root: {} }), []);
});

test("falls back to a plain paragraph for an unhandled node kind", () => {
  const lexical = { root: { children: [{ type: "heading", children: [{ text: "Odd one" }] }] } };
  assert.deepEqual(lexicalToStrapiBlocks(lexical), [
    { type: "paragraph", children: [{ type: "text", text: "Odd one" }] },
  ]);
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `node --experimental-strip-types --test lib/migration/lexical-to-strapi-blocks.test.ts`
Expected: FAIL with "lexicalToStrapiBlocks is not defined" (or module-not-found).

- [ ] **Step 3: Implement `lexicalToStrapiBlocks` and export the `StrapiBlocksNode` type** in `lib/migration/lexical-to-strapi-blocks.ts`, adapting the existing traversal in `lib/pain-points-reader.ts`'s `lexicalToContentBlocks` to emit Strapi's Blocks node shapes instead of the app's internal `ContentBlock` shape.
- [ ] **Step 4: Run to verify they pass**

Run: `node --experimental-strip-types --test lib/migration/lexical-to-strapi-blocks.test.ts`
Expected: PASS, 4/4.

- [ ] **Step 5: Commit**

```bash
git add lib/migration/lexical-to-strapi-blocks.ts lib/migration/lexical-to-strapi-blocks.test.ts
git commit -m "Add Lexical-to-Strapi-Blocks rich text converter"
```

## Task 6: Write the Payload-to-Strapi data migration script

**Files:**
- Create: `scripts/migrate-payload-to-strapi.ts`
- Test: `scripts/migrate-payload-to-strapi.test.ts` (tests the pure mapping/dedup functions the script is built from, not a live run against either database)

**Interfaces:**
- Consumes: `lexicalToStrapiBlocks` (Task 5); raw rows read via `@payloadcms/db-postgres`'s `sql` tagged template against `payload_cms.*` tables (read-only — same pattern as the existing hand-written migrations, but `SELECT` only); Strapi's REST API at `${STRAPI_URL}/api/<content-type>` with an admin API token in `Authorization: Bearer`.
- Produces: a script runnable as `npx tsx scripts/migrate-payload-to-strapi.ts --dry-run` (prints what it would create, makes no writes) and without the flag (writes for real), covering all 5 collections + 4 globals + Media files (re-uploaded via Strapi's Upload API, not copied as raw files).
- Idempotency: before creating any Strapi entry, the script checks for an existing entry with the same natural key (`slug` for PainPoints/AwarenessModules/DeepDives, `attribution`+`quote` hash for Testimonials, the single-type's existence for globals) and skips it if found, so a second run never duplicates data.

- [ ] **Step 1: Write the failing tests for the pure mapping functions** (not the live DB/HTTP calls — those get a thin integration smoke test in Step 6, run by Bobby, not here)

```ts
test("mapPainPointRow produces a Strapi-shaped payload with Blocks rich text", () => {
  const row = { slug: "meltdowns", tag: "...", title: "...", what_happening: lexicalFixture, /* ...every column, including nulls for every optional field */ };
  const result = mapPainPointRow(row);
  assert.equal(result.slug, "meltdowns");
  assert.deepEqual(result.whatHappening, lexicalToStrapiBlocks(lexicalFixture));
});

test("mapPainPointRow handles every optional field being null", () => {
  const row = { slug: "x", tag: "t", title: "ti", card_teaser: null, headline: null, example_scenario: null, deep_dive_href: null, deep_dive_label: null, /* ... */ };
  assert.doesNotThrow(() => mapPainPointRow(row));
});

test("isAlreadyMigrated returns true when a Strapi entry with the same slug exists", () => {
  const existing = [{ slug: "meltdowns" }];
  assert.equal(isAlreadyMigrated(existing, "meltdowns"), true);
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `node --experimental-strip-types --test scripts/migrate-payload-to-strapi.test.ts`
Expected: FAIL (functions not defined).

- [ ] **Step 3: Implement `mapPainPointRow`, `mapAwarenessModuleRow`, `mapDeepDiveRow`, `mapTestimonialRow`, the four global mappers, and `isAlreadyMigrated`** in `scripts/migrate-payload-to-strapi.ts`, each a pure function from a raw SQL row shape to a Strapi REST payload shape.
- [ ] **Step 4: Run to verify they pass**

Run: `node --experimental-strip-types --test scripts/migrate-payload-to-strapi.test.ts`
Expected: PASS.

- [ ] **Step 5: Implement the script's `main()`**: read every live collection's published rows + the 4 globals' single rows from `payload_cms` via `sql` reads, map each with the functions above, skip already-migrated entries, POST the rest to Strapi, then handle Media (list `payload_cms.media` rows, download each file's bytes from wherever Payload's `media/` currently serves them, re-upload to Strapi's Upload API, and record the old-to-new ID mapping so `about.photo` can be relinked).
- [ ] **Step 6: Bobby runs the real migration once Strapi is deployed (Task 9) — exact steps given there, not here**, since this script needs a live `DATABASE_URL` (preview Neon) and a live Strapi URL + API token neither of which this sandbox has.
- [ ] **Step 7: Commit**

```bash
git add scripts/migrate-payload-to-strapi.ts scripts/migrate-payload-to-strapi.test.ts
git commit -m "Add Payload-to-Strapi data migration script"
```

## Task 7: Rewrite the Next.js readers to call Strapi

**Files:**
- Create: `lib/strapi-client.ts`
- Create: `lib/strapi-globals.ts`
- Modify: `lib/pain-points-reader.ts` (same exported function names and return types — `getAllPainPoints`, `getAllAwarenessModules`, `getAllHelpEntries`, `getFeaturedPainPoints`, `getHelpEntry` — swap the Payload calls inside for Strapi REST calls)
- Modify: `components/marketing/hero.tsx` (testimonials read)
- Modify: `app/(app)/docs/page.tsx`, `app/sitemap.ts`, `app/(app)/internal/pages/page.tsx` (deep-dives / testimonials reads)
- Modify: `app/(app)/about-bobby/page.tsx` (`getAbout` import path), `components/marketing/footer.tsx` (`getFooter` import path), `app/(app)/faq/page.tsx` (`getFaq` import path)

**Interfaces:**
- Produces: `getStrapiClient()` in `lib/strapi-client.ts` — a thin fetch wrapper reading `STRAPI_URL` and `STRAPI_API_TOKEN` from env, exposing `find(contentType, params)` and `findOne(contentType, params)` returning Strapi's `{ data, meta }` envelope already unwrapped to `data`.
- Produces: `getFaq()`, `getFooter()`, `getSiteSettings()`, `getAbout()` in `lib/strapi-globals.ts` — same names and return shapes `lib/payload-globals.ts` exported, so every existing call site (`about-bobby/page.tsx`, `footer.tsx`, `faq/page.tsx`) only needs its import path changed, not its usage.
- Every existing exported function name and return type in `lib/pain-points-reader.ts` stays identical — only the body changes from Payload's local API to Strapi's REST API via `getStrapiClient()`.

- [ ] **Step 1: Write `lib/strapi-client.ts`**'s `getStrapiClient()` with `find`/`findOne`, each throwing a typed error the callers already catch (matching the existing `.catch(() => null)` / `try { } catch { return [] }` patterns at every call site, so error handling doesn't need to change).
- [ ] **Step 2: Write `lib/strapi-globals.ts`** mirroring `lib/payload-globals.ts`'s four exports, reading from Strapi's single-type endpoints (`/api/faq`, `/api/footer`, `/api/site-setting`, `/api/about`) with `populate=*` so nested components come back in one call.
- [ ] **Step 3: Write `strapiBlocksToContentBlocks(blocks: StrapiBlocksNode[]): ContentBlock[]`** in `lib/pain-points-reader.ts` (`ContentBlock` here is `lib/pain-points.ts`'s type — `{kind: "p"|"stat"|"list", html|items}` — not `lib/parent-content/frontmatter.ts`'s differently-shaped type of the same name; import `StrapiBlocksNode` from `lib/migration/lexical-to-strapi-blocks.ts`). Converts a Strapi `paragraph` block to `{kind: "p", html}` and a `list` block to `{kind: "list", items}`; any other Blocks node type degrades to `{kind: "p", html: <concatenated text>}`, the same fallback `lexicalToContentBlocks` already uses. This replaces `lexicalToContentBlocks` entirely — it has no more callers once this step lands.
- [ ] **Step 4: Rewrite `lib/pain-points-reader.ts`**'s internals to call `getStrapiClient().find("pain-points", ...)` / `"awareness-modules"` instead of `payload.find(...)`, keeping `mapPainPoint`/`mapAwarenessModule`'s existing output shape (the app's `PainPointTopic`/`AwarenessModule` types don't change) but feeding `whatHappening`/`sections[].body` through `strapiBlocksToContentBlocks` instead of `lexicalToContentBlocks`.
- [ ] **Step 5: Update the 6 modified call sites' imports** from `@/lib/payload-client` / `@/lib/payload-globals` to `@/lib/strapi-client` / `@/lib/strapi-globals`, with no change to how each site uses the returned data beyond what Task 8 requires for rich text.
- [ ] **Step 6: Run the full check suite**

Run: `npx tsc --noEmit && npm run lint`
Expected: no new errors or warnings beyond this repo's existing baseline (use the stash-based normalized-diff method already established for this repo, not a raw count).

- [ ] **Step 7: Commit**

```bash
git add lib/strapi-client.ts lib/strapi-globals.ts lib/pain-points-reader.ts components/marketing/hero.tsx components/marketing/footer.tsx "app/(app)/docs/page.tsx" "app/(app)/about-bobby/page.tsx" "app/(app)/faq/page.tsx" app/sitemap.ts "app/(app)/internal/pages/page.tsx"
git commit -m "Rewire Next.js readers from Payload's local API to Strapi's REST API"
```

## Task 8: Replace the Lexical renderer with a Strapi Blocks renderer

**Files:**
- Modify: `app/(app)/docs/[slug]/page.tsx`
- Modify: `app/(app)/docs/[slug]/print/page.tsx`
- Modify: `app/(app)/docs/adhd/page.tsx`
- Modify: `lib/inject-adhd-components.ts` (or wherever `injectAdhComponents` is defined — locate it first; it currently operates on the Lexical AST)
- Modify: `package.json` (new dependency: `@strapi/blocks-react-renderer`, pending Bobby's one-line sign-off flagged in Global Constraints)

**Interfaces:**
- Consumes: the `StrapiBlocksNode` type (Task 5, import only) as the shape `DeepDive.body` now carries end to end — Deep Dives only; Pain Points and Awareness Modules keep rendering through their existing bespoke `ContentBlock[]`-based components via Task 7's `strapiBlocksToContentBlocks`, untouched by this task.
- Produces: `injectAdhComponents(blocks: StrapiBlocksNode[]): { data: StrapiBlocksNode[], injections: ... }` — same return shape and same marker-matching behavior as today, just walking Blocks nodes instead of Lexical nodes.

- [ ] **Step 1: Read the current `injectAdhComponents` implementation in full** to confirm its exact marker-matching logic before porting it.
- [ ] **Step 2: Write the failing tests for the ported `injectAdhComponents`**, covering: a marker in the middle of the body, a marker as the very first block, a marker as the very last block, and a body with no markers at all (returns the body unchanged, empty injections).
- [ ] **Step 3: Run to verify they fail.**
- [ ] **Step 4: Port `injectAdhComponents` to operate on `StrapiBlocksNode[]`** instead of the Lexical AST, preserving its exact external signature's intent (same injections shape consumed by `docs/adhd/page.tsx` and the print route).
- [ ] **Step 5: Run to verify they pass.**
- [ ] **Step 6: Replace every `<RichText data={...} />` call** in the three modified page files with `<BlocksRenderer content={...} />` from `@strapi/blocks-react-renderer`, removing the `@payloadcms/richtext-lexical/react` import from each.
- [ ] **Step 7: Run the full check suite**

Run: `npx tsc --noEmit && npm run lint`
Expected: no new errors or warnings beyond baseline.

- [ ] **Step 8: Commit**

```bash
git add "app/(app)/docs" lib/inject-adhd-components.ts package.json package-lock.json
git commit -m "Replace Lexical rich text renderer with Strapi Blocks renderer"
```

## Task 9: Rewire the parent-content-sync webhook

**Files:**
- Modify: `app/api/webhooks/parent-content-sync/route.ts`

**Interfaces:**
- Consumes: `StrapiBlocksNode` type (Task 5, import only — not `lexicalToStrapiBlocks` itself, which converts from Lexical, not from this route's actual input shape).
- Today this route builds `ContentBlock[]` (via `lib/parent-content/parse.ts`'s `toParagraphBlocks`, where `ContentBlock` is `lib/parent-content/frontmatter.ts`'s type — `{discriminant: "p"|"stat"|"list", value}` — a *different*, differently-shaped type from `lib/pain-points.ts`'s type of the same name that Task 7 targets), then calls `blocksToMarkdown` and Payload's markdown-to-Lexical conversion (`editorConfigFactory`) before writing. That two-step (`ContentBlock[]` → Markdown → Lexical) is replaced by one direct conversion.
- Produces: `contentBlocksToStrapiBlocks(blocks: ContentBlock[]): StrapiBlocksNode[]` (this route's own local function, `ContentBlock` imported from `lib/parent-content/frontmatter.ts` — not the Task 7 one), converting a `discriminant: "p"` block to a Blocks `paragraph`, a `discriminant: "list"` block to a Blocks `list`, and a `discriminant: "stat"` block to a plain Blocks `paragraph` (the same lossy fallback `lexicalToStrapiBlocks` uses for anything it can't represent natively — `stat` has no Strapi Blocks equivalent).
- Produces: the same dedup/validation behavior the route has today (per the Review Focus item above), now writing drafts into Strapi's `pain-point` / `awareness-module` content types instead of Payload's, via direct `fetch` calls to Strapi's REST API (this route does not import `lib/strapi-client.ts` — that file is written in Task 7 for read paths; this is a server-side write path with its own API token, kept separate deliberately, same separation Task 6's migration script has from Task 7).

- [ ] **Step 1: Write the failing tests for `contentBlocksToStrapiBlocks`**

```ts
test("converts a paragraph block to a Strapi Blocks paragraph", () => {
  assert.deepEqual(contentBlocksToStrapiBlocks([{ discriminant: "p", value: "Hello" }]), [
    { type: "paragraph", children: [{ type: "text", text: "Hello" }] },
  ]);
});

test("converts a list block to a Strapi Blocks list", () => {
  assert.deepEqual(contentBlocksToStrapiBlocks([{ discriminant: "list", value: ["First", "Second"] }]), [
    { type: "list", format: "unordered", children: [
      { type: "list-item", children: [{ type: "text", text: "First" }] },
      { type: "list-item", children: [{ type: "text", text: "Second" }] },
    ] },
  ]);
});

test("converts a stat block to a plain Strapi Blocks paragraph (lossy, no Strapi equivalent)", () => {
  assert.deepEqual(contentBlocksToStrapiBlocks([{ discriminant: "stat", value: "92%" }]), [
    { type: "paragraph", children: [{ type: "text", text: "92%" }] },
  ]);
});
```

- [ ] **Step 2: Run to verify they fail.**
- [ ] **Step 3: Implement `contentBlocksToStrapiBlocks`.**
- [ ] **Step 4: Run to verify they pass.**
- [ ] **Step 5: Write the failing test for duplicate-slug dedup against the Strapi-backed route**: assert a second webhook call with a slug that already exists as a Strapi draft creates no second entry.
- [ ] **Step 6: Run to verify it fails.**
- [ ] **Step 7: Rewrite the route's Payload write calls to Strapi REST creates**, keeping its existing validation and the explicit note that the site-owned `featured` flag is never touched by a sync (same rule as today, now enforced by simply never including that field in the sync payload).
- [ ] **Step 8: Run to verify it passes.**
- [ ] **Step 9: Run the full check suite**

Run: `npx tsc --noEmit && npm run lint`
Expected: no new errors or warnings beyond baseline.

- [ ] **Step 10: Commit**

```bash
git add app/api/webhooks/parent-content-sync/route.ts
git commit -m "Rewire parent-content-sync webhook to write into Strapi"
```

## Task 10: Update CLAUDE.md and the build-mapping doc

**Files:**
- Modify: `CLAUDE.md` (Tech Stack, Payload CMS section, File Map — reflect Strapi as the live-content CMS, Payload as reduced-scope/transitional for the remaining collections, until Task 12's Railway deploy is confirmed by Bobby, at which point this doc's wording moves from "migrating to" to "is")
- Modify (via the `Projects` tool, not a local file — this doc lives in the claude.ai Project, not the repo): `claude/code-update-notes-wireframes-v1.md`, noting Phase 1 of the Strapi migration as done and what's deferred to Phase 2

**Interfaces:** none — this is documentation only, no code.

- [ ] **Step 1: Update CLAUDE.md's "Tech Stack" and "Payload CMS" sections** to describe the actual post-migration architecture (Strapi for the 5 live collections + 4 globals, Payload retained only for VisitorProfiles/Posts/Comments/Reports/LessonProgress/Entitlements/Enrollments/Courses/Lessons/InterestSignups/GuideFeedback until Phase 2), and add a short "Strapi CMS" section parallel to the existing "Payload CMS" one covering the `cms/` subfolder, the Railway host, and the `strapi` Neon schema.
- [ ] **Step 2: Update CLAUDE.md's File Map** to add `cms/` and `scripts/migrate-payload-to-strapi.ts`.
- [ ] **Step 3: Update `claude/code-update-notes-wireframes-v1.md`** via `project_write`, recording Phase 1 as done with its commit range, and Phase 2 (Community/Courses/GuideFeedback collections) as the explicit next step with no urgency, same as this project's existing documentation discipline.
- [ ] **Step 4: Commit the CLAUDE.md change**

```bash
git add CLAUDE.md
git commit -m "Update CLAUDE.md for the Strapi migration (Phase 1 complete)"
```

## Task 11: Deploy, migrate, and cut over (Bobby's hands-on steps)

This task has no code for the sandbox to write. It is the sequence Bobby runs himself once Tasks 1-10 are committed: a full rehearsal on the `preview` Neon branch first, production only once that is verified. Payload stays the live production CMS until step 16. Each step can be handed to Bobby verbatim, in order.

**Before you start, two things to know:**

- **The build must pass first.** `next build` currently stops at its type check on 29 errors in the community, courses and account code. They are older than this migration, but Vercel will not produce a Preview deployment until they are fixed. Ask Claude Code to fix them in their own commit before step 12.
- **Use Neon's direct connection string for Strapi, never the pooled one.** Strapi sets its schema (`search_path`) once per connection, and Neon's pooler does not keep that setting. In the Neon dashboard, open Connect and turn **Connection pooling** off. The right string has no `-pooler` in its host name.

### Part A: rehearsal on the `preview` branch

1. **Push the branch.** PowerShell, in `C:\dev\ResearchBibleWebsite`: `git push -u origin migrate/payload-to-strapi`.
2. **Create the Postgres schema.** Neon dashboard → SQL Editor → select the `preview` branch → run `CREATE SCHEMA IF NOT EXISTS strapi;`. Strapi creates its own tables but not the schema, so without this its first boot fails with `schema "strapi" does not exist`.
3. **Create the Railway project.** Railway dashboard → New Project → Deploy from GitHub repo → select this repo. In the service's Settings, set the root directory to `cms/` and the deploy branch to `migrate/payload-to-strapi` (`cms/` is not on `main` yet). A first deploy that fails here is expected, because the variables are not set yet.
4. **Attach a persistent volume for Strapi's media uploads**, before the first working deploy. Railway dashboard, the new service → Volumes → New Volume → mount path `/app/public/uploads` (Strapi's default local-upload path; confirm the exact path for the scaffolded version via Context7 at execution time). Without this, uploaded media is lost on every redeploy.
5. **Set Strapi's env vars in Railway.** Variables tab. This is the full list in `cms/.env.example`, plus `NODE_ENV`:
   - `NODE_ENV` = `production`
   - `HOST` = `0.0.0.0`
   - `PORT` = `1337`
   - `DATABASE_URL` = the `preview` branch's **direct** connection string (see above)
   - `DATABASE_SSL` = `true`
   - `APP_KEYS` = two generated values, separated by a comma
   - `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, `ENCRYPTION_KEY` = one generated value each. With `NODE_ENV=production`, Strapi will not start without `JWT_SECRET`.

   Generate each value in PowerShell with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`, running it again for every value. Don't paste the values or the connection string into chat. Keep them unchanged between deploys.
6. **Deploy and create the admin user.** Wait for the deploy to go green. In Settings → Networking, generate a public domain (port 1337). Open that address followed by `/admin` and create the first admin user.
7. **Create two API tokens.** Strapi admin → Settings → API Tokens → Create new API Token: one of type "Full access" for the migration script, one of type "Read-only" for the website. Copy each value somewhere local, not into chat.
8. **Check where Payload's media files are.** Open `/admin` on the live site → Media. If the list is empty, there is nothing to do. For each file listed, open it. Payload's uploads are not kept across Vercel deploys (`docs/operations/storage.md`), so a file may be listed but gone. For any that don't open, put the original image at `C:\dev\ResearchBibleWebsite\media\` under exactly the file name Payload shows. The script looks there first, then at the live site.
9. **Run the data migration script** from PowerShell, in `C:\dev\ResearchBibleWebsite`. These variables last only for that window:

   ```powershell
   $env:DATABASE_URI = "<Payload's preview connection string>"
   $env:PAYLOAD_SECRET = "<the value in .env.local>"
   $env:PAYLOAD_MEDIA_BASE_URL = "https://www.peerparentsupport.org"
   $env:STRAPI_URL = "<the Railway URL, no trailing slash>"
   $env:STRAPI_API_TOKEN = "<the Full access token>"
   npx tsx scripts/migrate-payload-to-strapi.ts --dry-run
   ```

   The name is `DATABASE_URI` here, which is what Payload reads; `DATABASE_URL` is Strapi's. The script only reads from this database. Read the dry run's output, then run the same command without `--dry-run`. The last lines must say `Migration complete, no failures.` If anything failed, fix the cause and run it again; finished items are skipped. `[rich text]` lines list formatting Strapi cannot hold. Expect divider lines in most Deep Dives, and one numbered list in the school assistance guide that will restart at 1.
10. **Spot-check the migrated content** in the Strapi admin against the live site: a few Pain Points, a Deep Dive with headings, bold text and a list in its body, the school assistance guide's numbered list, and the About page's photo if there is one. Then redeploy the Railway service once and confirm the photo still opens, which proves the volume from step 4 works.
11. **Set the frontend's env vars in Vercel, Preview environment only.** Vercel, this project, Settings → Environment Variables: `STRAPI_URL` (the Railway URL, no trailing slash) and `STRAPI_API_TOKEN` (the Read-only token).
12. **Open a PR from `migrate/payload-to-strapi`** and wait for the Preview deployment to show `Ready`. If it was built before step 11, redeploy it, because `STRAPI_URL` is also read during the build. On the Preview URL, click through `/`, `/docs`, a Deep Dive, `/docs/adhd` (including its interactive parts), a Deep Dive's PDF download, a Pain Point page, `/faq` and `/about-bobby`. To prove a page reads from Strapi, edit one word in Strapi, wait a minute, and reload the page twice.

### Part B: production

**Confirm this before starting Part B.** The design doc does not say which Neon branch production Strapi uses. These steps take the safer reading: production Strapi gets its own Railway service on the production Neon branch, and the `preview` one stays as staging. The `preview` branch is a copy that can be reset from production, which would erase Strapi's content, and its Payload content may be out of date. This does make production Strapi a second thing that writes to the production database, in its own `strapi` schema only, which is an exception to the rule in CLAUDE.md that only the Vercel build changes it. Say yes to that first.

13. **Stand up production Strapi.** Repeat steps 2 to 7 with these differences: run the `CREATE SCHEMA` on the production Neon branch (`main`), create a second Railway service with its own volume, use the production branch's **direct** connection string for `DATABASE_URL`, and generate a new set of secrets and tokens. Set the production connection string only in Railway, never on your computer.
14. **Migrate the current production content.** From here until step 16 is done, don't edit content in Payload.
    - Neon dashboard → Branches → New Branch, named `strapi-migration-source`, from the production branch. It is an exact copy, so the production connection string never has to be on your computer.
    - Repeat step 9 in a new PowerShell window, with `DATABASE_URI` set to that branch's connection string, and `STRAPI_URL` and `STRAPI_API_TOKEN` set to the production Strapi's URL and Full access token.
    - Repeat step 10 against production Strapi, then delete the `strapi-migration-source` branch.
15. **Set the Production env vars in Vercel, before merging.** Same screen as step 11, Production environment: `STRAPI_URL` and `STRAPI_API_TOKEN` (the production Strapi's Read-only token). Confirm both are listed for Production. Merging without them would publish a site with no Deep Dives or Pain Points. The site that is live now does not read them, so setting them early is safe.
16. **Merge to `main`** and wait for `Ready` on the Deployments tab. Repeat step 12's click-through on the live site. If anything is wrong, use Instant Rollback on the previous deployment in Vercel; Payload and its content are untouched. Once it is good, change the production Railway service's deploy branch to `main`.
17. **Only after Production has been serving correctly from Strapi for a few days**, come back for the follow-up task that removes Payload's content for the migrated collections and globals. Payload itself has to stay while visitor profiles, community and courses still use it. That is not part of this plan; it is a deliberate separate cleanup step per the design doc's anti-goal against a rushed, hard-to-reverse removal.
