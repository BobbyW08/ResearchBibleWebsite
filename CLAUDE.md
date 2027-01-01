# CLAUDE.md - ResearchBibleWebsite

**Repo:** BobbyW08/ResearchBibleWebsite · `main` branch
**Local path:** `C:\dev\ResearchBibleWebsite`
**Shell:** PowerShell
**Hosting:** Vercel (watches `main`)

This file states current facts only - what the site is, what's live, what's in progress, what's not built. No changelog, no history, no "as of" dates, no superseded plans. If something here doesn't match the code, the code wins - flag the mismatch and fix this file in the same session.

---

## Working Rules for Claude Code

- **Trust this file's facts without re-verifying via `grep`/`find`/`Read` first.** Use the File Map below to go straight to the right file instead of exploring the tree.
- **`AGENTS.md`** only requires reading `node_modules/next/dist/docs/` for genuinely unfamiliar Next.js 16 APIs - not for every edit. Content/styling/component changes don't need it.
- **If you find code that contradicts this file** - stop, confirm the real state, and correct this file before moving on.
- **JSON edits:** use the node scripting pattern under Build Rules, never manual editing.
- **Before every commit:** `npm run build`, `npm run lint`, and `npx tsc --noEmit` must all exit zero.
- **Iterate in a branch** without committing until ready. Never commit a broken build.
- Give commands one at a time; keep file content and terminal commands clearly separated.

---

## What This Project Is

**peerparentsupport.org** - a parenting education / peer-support site for Bobby Washburn's private practice.
- Positions Bobby as a Certified Peer Recovery Specialist (CPRS) - peer support, not clinical treatment
- Connects visitors to booking (Cal.com `/intro-call`), newsletter modal (Substack embed), social (LinkedIn; Instagram disabled)
- Parent-facing content: Pain Point pages (triage) stay free and ungated. Long Guides now sit behind a free account-creation gate (`components/marketing/deep-dive-gate.tsx`, `lib/library-access.ts`) feeding the Member Library (`/account/library`) - see "Member Library" below.
- No paywall or payment anywhere (Stripe code sits unused in `graveyard/stripe/`). Community and courses platform routes are built; the header shows Courses and Community as "Coming soon".

Content philosophy: research bibles are internal practitioner documents. Parent-facing content derives from them - warm peer-to-peer tone, 8th-grade reading level, no visible citations.

---

## Auth Architecture

Two auth systems coexist. They are completely independent.

**Payload admin auth** - Built into Payload. Bobby's `/admin` account created at `/admin/create-first-user`. Exists only in Payload's `users` table, with a `role` of `admin` or `moderator`. No relationship to site visitor accounts.

**Neon Auth (visitor auth)** - `@neondatabase/auth` and `@neondatabase/auth-ui`. Env vars `NEON_AUTH_BASE_URL`, `NEXT_PUBLIC_NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET` are in Vercel. Handles sign-in, sign-up, and Google OAuth for parents and professionals. Auth tables live in the `neon_auth` schema of the Neon Postgres instance. Never check Payload auth on visitor routes or Neon Auth on admin routes.

Details: `docs/operations/auth.md`, `docs/operations/auth-audit.md`, `docs/operations/roles-and-permissions.md`.

---

## Brand System (locked)

| Role | Value |
|---|---|
| Title (hero-level) | Archivo - placeholder for "Philly Sans" (licensing pending). One-line swap: `titlePlaceholder` + `--font-title-placeholder` in `app/(app)/layout.tsx` |
| Subtitle | **Arvo** - final. `arvo` / `--font-arvo` in `app/(app)/layout.tsx`, aliased to `--font-subtitle` / `font-subtitle` in `app/globals.css` |
| Heading / Body | Libre Franklin - final. `libreFranklin` → `--font-heading` / `--font-sans` |
| Quotes | Caveat - final. `font-quote` utility |
| Red (primary) | `#9F0000` (`--primary` / `bg-primary` / `text-primary`) |
| Near-black | `#111111` (`--foreground`, `--secondary`, `--brand-black`) |
| Off-white | `#F8F8F8` (`--background`, `--brand-offwhite`) |
| Gradient | 180°, `#111111` → `#9F0000` - `.bg-brand-gradient`. Secondary asset only |
| Charcoal (inverted sections) | `#262626` (`--brand-charcoal`) - Services "My Approach" section |
| Bright red (headers on dark) | `#F0342F` (`--brand-red-bright`) - headings on charcoal surfaces only |

All tokens are CSS custom properties in `app/globals.css`. One deliberate light identity - no dark mode.

**Logo:** `assets/logo/logo.tsx` renders the "PPS" lockup (stacked mark + "Peer Parent Support" wordmark) from `assets/logo/PPS Final_Dark.svg` and `assets/logo/PPS Final_Light.svg`. Two variants: an off-white wordmark for dark fields (footer, hero header pre-scroll) and a dark wordmark for light fields (sticky/scrolled header, mobile menu). `<Logo onDark>` selects the dark-field variant (`PPS Final_Dark.svg`); omitting `onDark` (or passing `false`) selects the light-field variant (`PPS Final_Light.svg`). Rendered via `next/image`; `next.config.ts`'s `images.dangerouslyAllowSVG` (with the CSP it requires) is on so the image optimizer will serve these local SVGs.

---

## Tech Stack (locked - no new dependencies without approval)

- **Framework:** Next.js 16 (App Router). `package.json` sets `"type": "module"`.
- **UI components:** shadcn/ui + ShadcnSpace (free tier)
- **Animation:** Motion
- **Booking:** Cal.com - direct outbound links to `intro-call` (not embedded). The only Cal popup is in the unwired Teen mosaic.
- **Newsletter:** Substack embed in `components/marketing/newsletter-dialog.tsx`. Subdomain in `lib/links.ts`
- **CMS:** Payload CMS 3.90.2 is what the live production site reads from today. Admin at `/admin`. 17 collections, 4 globals. Config in `payload.config.ts` (repo root). Collections and globals source in `src/payload/`. Admin styling comes from `@payloadcms/next/css` plus brand overrides in `src/payload/admin/custom.css` (brand red) and `src/payload/admin/Logo.tsx`, both wired in `app/(payload)/admin/[[...segments]]/layout.tsx` and `payload.config.ts`. A Strapi v5 CMS also exists in the repo (`cms/`), code-complete and committed on `migrate/payload-to-strapi`. That branch's code reads Testimonials, Pain Points, Awareness Modules, Long Guides (renamed from Deep Dives), Short Guides, Blog Posts and 5 globals (FAQ, Footer, SiteSettings, About, Disclaimer) from Strapi; it is not deployed or cut over, so the live site still reads from Payload - see "Strapi CMS" below.
- **Payments:** none at launch. Stripe code lives in `graveyard/stripe/`, with revival instructions in `graveyard/stripe/README.md`.
- **Email:** Resend (`resend` package) for community report notifications. **Not configured:** requires `RESEND_API_KEY`, a verified sender domain, and `NOTIFY_EMAIL` in Vercel (BLOCKED-ON-BOBBY).
- **Database:** Neon Postgres. `neon_auth` schema (Neon Auth), `payload_cms` schema (Payload), `public` schema (orphaned legacy tables; no code reads them).
- **Hosting:** Vercel. Build Command `npm run ci`, Node.js 20.x.
- **Server-side integrations:** hand-rolled REST clients only (Google Drive and Sheets in `lib/google/`).

Do NOT use: Framer, Aceternity UI, Magic UI Pro, Supabase, self-hosted better-auth, any SaaS boilerplate.

---

## Site Map

### Public Routes

| Route | Purpose | Status |
|---|---|---|
| `/` | Homepage | Live |
| `/about-bobby` | About Bobby | Live. `/about` 301s here |
| `/services` | Services for Parents | Live, static content |
| `/services/organizations` | Services for Organizations | Live. Inquiry form posts to `/api/org-inquiry` |
| `/services/organizations/documents` | Partner documents list | Live, unlinked. Only the Privacy Policy entry is available |
| `/common-pain-points` | Pain Point index (10 cards + 2 modules) | Live. `/help` 301s here |
| `/common-pain-points/teen` | Teen pain point - uses `PainPointSidebarLayout` | Live |
| `/common-pain-points/[slug]` | Other 9 pain points + 2 awareness modules | Live. `/help/[slug]` 301s here |
| `/parent-guides/long` | Long Guide categorized gallery | Live on `migrate/payload-to-strapi`, reads Strapi's `long-guides` collection (empty until Bobby populates it) and is styled to the redesign (pillar pills, CTA footer). `/docs` 301s here |
| `/parent-guides/long/[slug]` | Individual Long Guide | Live on `migrate/payload-to-strapi`. `/docs/:slug` 301s here, `/docs/adhd` 301s to the index (the ADHD special case was dropped, not carried over) |
| `/parent-guides/quick` | Short Guide categorized gallery | Live on `migrate/payload-to-strapi`, styled to the redesign |
| `/parent-guides/quick/[slug]` | Individual Short Guide (stats, decision tree, checklist, when-to-get-help) | Live on `migrate/payload-to-strapi`, styled to the redesign |
| `/blog` | Blog Post index | Live on `migrate/payload-to-strapi`, styled to the redesign. Two posts live (`modern`, `mentalhealth` - migrated from the retired Awareness Module collection) |
| `/blog/[slug]` | Individual Blog Post (source, synopsis, Bobby's take) | Live on `migrate/payload-to-strapi`, styled to the redesign |
| `/disclaimer` | Disclaimer single type | Live on `migrate/payload-to-strapi`, functional but not yet styled to the redesign |
| `/faq` | Standalone FAQ page, grouped by category, with pricing and a Cal.com CTA | Live, static pricing copy + Strapi `faq` global content |
| `/tools` | Tools index (unlisted) | Live |
| `/tech-safety` | Tech Safety wizard | Live, unlisted. `/tools/tech-safety-tool` and `/tech-consequences` 301 here |
| `/legal` | Legal & Disclaimers | Live, static |
| `/privacy` | Privacy policy | Live |
| `/community-guidelines` | Community guidelines | Built, public, not linked. BLOCKED-ON-BOBBY: text review |
| `/account/library` | Member Library - gated guide catalog | Live. Reached via free account creation - see "Member Library" below |

### Auth / Account Routes (not needed for launch)

| Route | Status |
|---|---|
| `/sign-in` | Built, untested end-to-end |
| `/welcome` | Built (role selector), requires a session, untested end-to-end |
| `/community`, `/community/post/[id]` | Built, gated (proxy + page session and profile check), not linked live |
| `/courses`, `/courses/[slug]`, `/courses/[slug]/[lesson-slug]` | Built, gated (proxy + page session and profile check), not linked live |
| `/account` | Built, gated (proxy + page session and profile check) |
| `/account/[path]` | Neon Auth `AccountView` pages, gated by proxy only |
| `/auth/[path]` | Neon Auth UI pages, reachable, unproven end-to-end |

### CMS / Admin / Internal

| Route | Status |
|---|---|
| `/admin` | Live. Payload admin (own login, separate from visitor auth) |
| `/internal/pages` | Live, `noindex` |

### API Routes (`app/api/`)

| Route | Purpose |
|---|---|
| `/api/auth/[...path]` | Neon Auth proxy |
| `/api/auth/set-role` | Creates the visitor profile (requires a verified email) |
| `/api/account/profile` | Profile edits |
| `/api/community/posts`, `/api/community/comments` | Community reads and writes (rate limited, suspension checked) |
| `/api/community/posts/edit`, `/api/community/comments/edit` | Author edits and deletes within 15 minutes |
| `/api/community/report` | Report a post or comment |
| `/api/courses/complete` | Mark a lesson complete |
| `/api/interest-signups`, `/api/org-inquiry` | Public forms, rows appended to the Google Sheet in `INTEREST_SIGNUPS_SHEET_ID` |
| `/api/search` | Public content search |
| `/api/situation-router` | Initial Situation Router classification (safety check, then routes to a guide or a 3-question follow-up) |
| `/api/situation-router/resolve` | Situation Router follow-up resolution (safety check again, then a guide or "book a call") |
| `/api/webhooks/drive-content-sync` | Drive sync webhooks |

Payload's REST API lives at `app/(payload)/api/[...slug]`.

**301 redirects** (`next.config.ts`): `/about` → `/about-bobby`, `/tools/tech-safety-tool` → `/tech-safety`, `/help` → `/common-pain-points`, `/help/:slug` → `/common-pain-points/:slug`, `/tech-consequences` → `/tech-safety`.

---

## Homepage Structure

Section order in `app/(app)/page.tsx` (content wrapped in `<main>`):

1. **Header** (`components/marketing/header.tsx`) - nav: About, Start Here (`/#start-here`), Parents (`/services`), Organizations, Courses and Community (both non-links with a "Coming soon" hover tooltip), FAQs (`/#faq`). On the homepage only, header is transparent over the hero and renders light-on-dark.
2. **Hero - "Proof Wall"** (`hero.tsx` + `proof-wall-hero.tsx`) - flat `bg-brand-black` field. Five tilted testimonial cards (cursor-parallax) around a two-tone headline. Cards sourced from the `testimonials` collection (Payload on the live site, Strapi in this branch's code) with hardcoded fallback. Mobile uses `MobileTestimonialCarousel` (horizontal scroll-snap, auto-advance). CTA links to Cal.com intro-call.
3. **Start Here** (`start-here.tsx`) - Leads with the Situation Router (`SituationRouterWidget`, `components/marketing/situation-router/`): a free-text "Describe what's going on" box that calls Claude (`claude-sonnet-5-6`) to run a two-layer safety check, then either routes directly to a Pain Point/Long Guide or asks 3 follow-up questions before resolving to a guide or a "book a call" outcome. Fails closed to a static retry state (with the crisis line always shown) whenever `ANTHROPIC_API_KEY` is absent or the API call fails - see "Parent Situation Router" below. Row 1 below it: Tech Safety tool tile (video) + Common Pain Points scrollable list. Row 2: three equal panels - Parents → `/services#one-on-one`, Groups → `/services#weekly-group`, Organizations → `/services/organizations`. Row 2 uses temp Unsplash stock photos.
4. **Quick Credential** (`quick-credential.tsx`) - Bobby's photo + 5 credential lines + "Learn more" → `/about-bobby`.
5. **Get every Guide - free** (`guide-library-cta.tsx`) - email-capture/account-creation band pointing at the Member Library; reuses the Long Guide gate's account-creation flow (`/api/docs/account-gate`, loosened to accept no slug). See "Member Library" below.
6. **FAQ** - 6 Q&As from the `faq` global (Payload on the live site, Strapi in this branch's code).
7. **Still not sure where to start?** (`final-call-cta.tsx`) - closing booking band linking to Cal.com.
8. **Footer** - left: sitemap (About, Start Here, Parents, Organizations, FAQs), right: Connect (Cal.com, newsletter, email, LinkedIn). Set in Arvo (`font-subtitle`).

---

## Services Pages

**`/services` (For Parents):**
- Hero: pinned scroll section (`components/marketing/services/wedged-hero-headline.tsx`) - "We Build"/"Your Path"/"Together" reveals over a centered layout with no video dependency. The prior version depended on `public/videos/paths-loop.mp4`, which failed to decode in Chrome; removing that dependency during the redesign resolved the bug as a side effect.
- "My Approach" section: `ModalityCards` (`components/marketing/services/modality-cards.tsx`) - 4 flip-cards at `sm`+, accordion on mobile. Inverted palette (`bg-brand-charcoal`).
- "What I Offer": 4 `OfferCard`s. 1:1 Sessions → Cal.com. Weekly Group/Live Q&As/Cohorts → `InterestSignupWidget` POSTs to `/api/interest-signups`.
- `OfferCard`s for 1:1 Sessions and Weekly Group have anchor IDs (`#one-on-one`, `#weekly-group`) for Start Here deep links.

**`/services/organizations`:** Static content plus `OrgInquiryForm` (`components/marketing/organizations/org-inquiry-form.tsx`), which POSTs to `/api/org-inquiry`. That route validates the fields and appends a row to the `OrgInquiries` tab of the Google Sheet in `INTEREST_SIGNUPS_SHEET_ID`.

---

## Pain Point Pages

Custom layout - not Fumadocs. All 10 slugs render via `PainPointSidebarLayout` (`components/marketing/pain-point-sidebar-layout.tsx`). Data from the `pain-points` collection via `lib/pain-points-reader.ts` (logs and falls back to `[]` on error). The live site reads them from Payload; this branch's code reads them from Strapi.

The `awareness-modules` collection and its reader (`getAllAwarenessModules`, `getHelpEntry`'s module branch, `AwarenessModuleDetail`) are still wired up in code, but its two former entries (`modern`, `mentalhealth`) are retired: migrated to Blog Post entries at `/blog/modern` and `/blog/mentalhealth`, both now deleted outright from Strapi (the collection is confirmed empty, 0 published/0 draft), with `RETIRED_AWARENESS_MODULE_SLUGS` in `lib/pain-points-reader.ts` kept as a defensive filter in case either slug is ever re-created in Strapi. `next.config.ts` 301s the old `/common-pain-points/modern` and `/common-pain-points/mentalhealth` URLs to their new Blog locations. The Pain Points Index's "Big picture" section only renders when `awarenessModules` is non-empty, so it's currently hidden.

| Slug | Topic | Deep-dive link |
|---|---|---|
| `meltdowns` | My kid melts down over everything | `de-escalation-crisis-planning` |
| `screens` | What do I do about screens? | `screen-gaming-compulsive-use` |
| `wontlisten` | My kid won't listen | `understanding-child-behavior` |
| `anxiety` | My kid is anxious and won't go to school | `anxiety-depression-children` |
| `bedtime` | Bedtime battles | `healthy-bodies-calm-homes` |
| `homework` | The homework war | `school-assistance-parent-guide` |
| `aggression` | My kid hits, bites, or throws things | `supporting-aggressive-children` |
| `routines` | Morning chaos - routines | `structure-routines-parenting` |
| `teen` | My teenager hates me | `teen-autonomy-identity-support` |
| `burnout` | I'm burnt out | `parental-self-care` |
| `modern` (module) | Why modern parenting is so hard | - |
| `mentalhealth` (module) | Children's mental health in the U.S. | - |

**Icon name strings** are resolved via `lib/pain-point-icons.ts` - keep in sync with the Payload `PainPoints` collection's `APPROVED_ICONS` list and the `icon` enum in `cms/src/api/pain-point/content-types/pain-point/schema.json`.

---

## Parent Situation Router

A free-text front door to Start Here (`SituationRouterWidget`, `components/marketing/situation-router/situation-router-widget.tsx`), live on `migrate/payload-to-strapi` (merged via PR #14). A parent describes their situation in their own words; two Claude (`claude-sonnet-5-6`) calls (`lib/situation-router/classify.ts`) do the rest:

1. **Initial call** (`POST /api/situation-router`) runs a safety check first. A hard stop (crisis or general risk language) skips straight to a professional-referral message with the crisis line, bypassing every other branch. Otherwise it routes either `direct` (to a resolved Pain Point or Long Guide, via `lib/situation-router/destinations.ts`) or `questionnaire` (3 follow-up questions from `lib/situation-router/question-bank.ts`).
2. A one-line safety gate (checkbox, or an "I can't confirm this" decline that's treated as a hard stop) sits between the initial result and anything being shown.
3. **Follow-up call** (`POST /api/situation-router/resolve`) runs the same safety check again against the 3 answers, then resolves to `guide` or `bookACall`.

Both calls use `tool_choice: "auto"` with a `strict: true` tool (Claude Sonnet 5.6 rejects a forced `tool_choice`) and send the full, human-reviewed glossary (`lib/situation-router/glossary.ts`) and question-bank text in the prompt, never just ids - the model only ever rewords text a human already wrote. Both routes fail closed to a static "couldn't run our safety check, try again" state, with the crisis line always shown, whenever `ANTHROPIC_API_KEY` is absent (BLOCKED-ON-BOBBY in Vercel today), the call errors, or the model's output doesn't validate as a coherent, non-contradictory result. `lib/situation-router/shared.ts` holds the rate limit and client-key helpers shared by both routes.

---

## Member Library

`/account/library` - a free-account-gated catalog of all 36 Long Guides (not just ones a parent has opened), with pillar filter pills, a progress/stats card, per-guide save/star (`VisitorProfiles.savedSlugs`, toggled via `/api/account/library/save`), and a feedback popover (`components/marketing/account/library-feedback-widget.tsx`, posting to `/api/docs/feedback` with sentinel slug `member-library`). The progress card counts Long Guide reads plus Quick Guide reads (`VisitorProfiles.readShortSlugs`, wired into `/parent-guides/quick/[slug]`) together.

Reached by creating a free account (no payment) from the Long Guide content gate (`components/marketing/deep-dive-gate.tsx`, `lib/library-access.ts`, wired into `app/(app)/parent-guides/long/[slug]/page.tsx`) or from the homepage's "Get every Guide - free" CTA band (`guide-library-cta.tsx`), both reusing the same `/api/docs/account-gate` account-creation flow.

---

## Teen Page (`TeenRebellionRoute` - not wired)

`app/(app)/common-pain-points/teen/page.tsx` renders `PainPointSidebarLayout`. The newspaper-mosaic-grid build (`TeenRebellionRoute`) is in `components/pain-points/teen-route/` and builds - swap the page's JSX to `<TeenRebellionRoute />` to use it. Content in `lib/pain-points/teen-rebellion-panels.ts`. Its pinned CTA panel (`pinned-cta-panel.tsx`, with `cal-booking-trigger.tsx`) uses the Cal.com popup, the only Cal popup in the codebase.

---

## Long Guide Topics (`/parent-guides/long/[slug]`)

Renamed from Deep Dive (schema and Strapi content type both renamed, with a fresh `collectionName`, so the 35 previously-migrated rows do not carry over - Bobby is populating it with newly authored Long Guide content). The live site still reads the old `deep-dives` collection from Payload; this branch's code reads the new `long-guides` collection from Strapi through `lib/long-guides-reader.ts`.

In this branch, `app/(app)/parent-guides/long/[slug]/page.tsx` renders the Strapi Blocks `body` with `<BlocksRenderer>` from `@strapi/blocks-react-renderer`. It is `force-dynamic` because it reads the visitor's session. `app/(app)/parent-guides/long/[slug]/print/page.tsx` is the print version that `/api/parent-guides/long/[slug]/pdf` turns into a PDF. The old ADHD special case (`app/(app)/docs/adhd/page.tsx`, the `AdhdBlocks` branch in the print page) was dropped, not moved - ADHD was already excluded from the migrated set, and ADHD is not expected as a Long Guide. `components/mdx/adhd/` itself is untouched and orphaned (no live route imports it - see the Long Guide Topics section below).

Short Guide (`/parent-guides/quick/[slug]`, `lib/short-guides-reader.ts`) is new, not a rename: a one-to-one companion to a Long Guide with stats, a decision tree (legacy rich-text `decisionTree` field, or the newer structured `decisionSteps` field - question/yesOutcome/noOutcome - rendered as a flattened yes/no sequence once a guide is re-authored into it), a checklist, an optional "when to get help" link, a PDF download, Share, and a rating/feedback widget (`DeepDiveFeedback`, generic by slug). Blog Post (`/blog/[slug]`, `lib/blog-posts-reader.ts`) is also new: weekly research-update posts with a source, Bobby's synopsis, his own take, and an `alsoOnSubstack` badge when cross-posted. Disclaimer (`/disclaimer`, `lib/disclaimer-reader.ts`) is a new single type, functional but not yet styled to the redesign. Short Guide and Blog Post are both styled to the redesign; the Long Guide detail page also has a hero banner with pillar badge, an in-page table of contents with scroll-spy, related-guide cards (same-pillar plus the paired Short Guide), a working PDF download, and a closing booking CTA.

**🔴 Stabilize (9):** What Do You Want · De-Escalation · Parent Emotional Regulation · Structure & Routine · Understanding Behavior · **Understanding ADHD** · Understanding Autism Spectrum Disorder · Understanding Anxiety & Depression · Trauma Informed Parenting

**🟡 Connect (8):** Parental Self Care · Connection Principles · Values · Parenting Styles · Communication · Family Dynamics · Motivation · Mindsets

**🟢 Structure (6):** Applying Parenting Strategies · Child Development · Teen Autonomy and Identity · Principles of Effective Discipline · Behavior-Reward-Consequence System · Co-Parenting

**🔵 Adapt (13):** Public Places Without Panic · Supporting Aggressive Children · Household Finance & Money Skills · Healthy Bodies, Calm Homes · Big Transitions, Big Feelings · Raising Resilient and Kind Kids · Contribution and Chores · Modern Digital and Social World · Friendship and Social Coaching · Parental Mental Health & Substance Abuse · School Assistance · High Risk Kids · Modern Parenting

**ADHD components** (`components/mdx/adhd/`, barrel `index.ts`): `DualPathwayDiagram`, `DelayAversionSlider`, `EvidenceTierToggle`, `MythbusterCards`, `PathwayComparison`, `GlossaryTooltip`, `StrategyExplorer`, `TemperamentTimeline`. Orphaned: no live route imports these or `lib/adhd-content.ts`/`lib/adhd-blocks-injector.ts`/`components/marketing/adhd-blocks.tsx` (confirmed by a full-repo grep) - not `/dashboard/adhd` as an earlier version of this file claimed, since that route read from `lib/dashboard-data.ts`/`content/data/adhd.json` instead and was removed entirely (see Task 12 above). Open data issue: co-occurrence discrepancy (20–30% vs ~46%), flagged in MDX. Missing citation: Jensen et al. 2001.

---

## Payload CMS

Payload is still the live, production CMS: it is what the deployed site actually reads from today. It is mid-migration to Strapi for a subset of its collections and all four of its globals - see "Strapi CMS" below for current status.

**Collections (17):** `Users`, `Media`, `Testimonials`, `PainPoints`, `AwarenessModules`, `DeepDives`, `Courses`, `Lessons`, `VisitorProfiles`, `Posts`, `Comments`, `Reports`, `LessonProgress`, `Entitlements`, `InterestSignups`, `Enrollments`, `GuideFeedback`

**Globals (4):** `FAQ`, `Footer`, `SiteSettings`, `About`

**Migrating to Strapi (code written, not yet cut over):** `Testimonials`, `PainPoints`, `AwarenessModules`, `DeepDives`, `Media`, plus all 4 globals (`FAQ`, `Footer`, `SiteSettings`, `About`). Payload remains authoritative for these until the Task 11 Railway deploy and cutover are confirmed by Bobby. Separately, on `migrate/payload-to-strapi` only (no Payload equivalent, never migrated from Payload): `Long Guide` (renamed from the Strapi-side `Deep Dive` content type, fresh table), `Short Guide`, `Blog Post`, and the `Disclaimer` single type - see "Strapi CMS" below.

**Staying on Payload for a later, not-yet-scheduled Phase 2:** `Users` (Payload admin auth only, out of scope), `VisitorProfiles`, `Posts`, `Comments`, `Reports`, `LessonProgress`, `Entitlements`, `Enrollments`, `Courses`, `Lessons`, `InterestSignups`, `GuideFeedback`.

Schema source: `src/payload/collections/` and `src/payload/globals/`. Config: `payload.config.ts` (repo root).

**Access:** `src/payload/access/roles.ts` exports `isAdmin` (role === "admin") and `isLoggedIn` (any Payload user), used across every collection and global. `Users` scopes `read`/`update` to the requesting user's own record or an admin (a `Where` clause, not `true`/`false`), restricts the `role` field itself to admin-only, and admin-only `create`/`delete` - a moderator can no longer edit any user or self-promote. `Posts`, `Comments`, `Reports` give moderators `read`/`update` (to hide/remove content and action/dismiss reports) but admin-only `delete`. `VisitorProfiles` lets any Payload user `read`/`update` (moderators set `status` to suspend accounts) but restricts every other field and `delete` to admin. Every other collection and global (content authored by Bobby, financial/analytics data) is admin-only for every write operation. Moderator accounts are safe to create.

**Media:** `Media` uploads go through `@payloadcms/storage-vercel-blob`, wired into `payload.config.ts`, using the `BLOB_READ_WRITE_TOKEN` already set in Vercel. Durable across deploys. See `docs/operations/storage.md`.

**`siteSettings` global** (`substackSubdomain`, `calComUrl`) - nothing on the site uses its values. `lib/links.ts` and Cal.com URLs are hardcoded.

**Content:** 5 testimonials, 6 FAQ items, 10 pain points, 2 awareness modules, 36 deep dives, footer, site settings and about global are in Payload. `PAYLOAD_SECRET` and `DATABASE_URI` are set in Vercel Production.

---

## Strapi CMS

A Strapi v5 (TypeScript) app lives in `cms/` - its own subfolder with its own `package.json` and `node_modules`, separate from the main repo's. Code-complete and committed on `migrate/payload-to-strapi`. **Not yet deployed, not yet the live CMS** - Payload (above) is still what production reads from.

**Collection types (7 custom, source in `cms/src/api/`):** `awareness-module`, `long-guide` (renamed from `deep-dive`, fresh `collectionName`), `short-guide`, `blog-post`, `pain-point`, `testimonial`. An 8th, Media, is handled by Strapi's built-in Media Library (Upload plugin) rather than a custom content type. `awareness-module`'s two former entries (`modern`, `mentalhealth`) are both deleted outright from Strapi now (their content lives on only in the migrated Blog Post entries, `/blog/modern` and `/blog/mentalhealth`) - the collection is confirmed empty (0 published, 0 draft). `RETIRED_AWARENESS_MODULE_SLUGS` in `lib/pain-points-reader.ts` is kept as a defensive filter against either slug resurfacing if ever re-created, not dead code. The content type itself (schema, controller, routes) is still in the codebase and the collection is now genuinely empty, so it's ready to be removed as a content type - that removal itself hasn't been done in this pass.

**Single types / globals (5, source in `cms/src/api/`):** `about`, `faq`, `footer`, `site-setting` - the Strapi counterparts of Payload's `About`, `FAQ`, `Footer`, `SiteSettings` globals - plus `disclaimer`, new, with no Payload counterpart.

**Components (reusable field groups, `cms/src/components/`):** `about/paragraph`, `awareness-module/section`, `faq/item`, `pain-point/backfire`, `pain-point/try`, `shared/deep-dive` ("Deep Dive Link"), `shared/related-link`.

**Rich text:** Strapi's native Blocks field (not Markdown). Frontend renders it with `@strapi/blocks-react-renderer`, replacing the Lexical `<RichText>` renderer used for Payload content. `lib/migration/lexical-to-strapi-blocks.ts` converts existing Lexical bodies to Blocks JSON for the one-time data migration: headings, text formatting, links, ordered and nested lists, quotes and line breaks. It reports anything Blocks cannot hold (such as divider lines), and the migration script logs it.

**Frontend readers (this branch's code, not deployed):** `lib/strapi-client.ts` (fetch wrapper: 60-second revalidate, 10-second timeout), `lib/strapi-globals.ts` (4 globals) and `lib/disclaimer-reader.ts` (the 5th, same single-type pattern), `lib/pain-points-reader.ts` (Pain Points, Awareness Modules), `lib/long-guides-reader.ts` (Long Guides, including the PDF route and Member Library - renamed from `lib/deep-dives-reader.ts`), `lib/short-guides-reader.ts` (Short Guides) and `lib/blog-posts-reader.ts` (Blog Posts). Every read of the migrated content goes to Strapi. Readers log failures with a `[strapi]` prefix and return `null` or `[]`. Lists sort by `createdAt:desc`. They need `STRAPI_URL` and `STRAPI_API_TOKEN`; `next.config.ts` also reads `STRAPI_URL` at build time to allow Strapi's images. `lib/payload-globals.ts` is unused and kept for rollback.

**Data migration:** `scripts/migrate-payload-to-strapi.ts` (one-time, re-runnable without duplicating entries) reads `payload_cms` tables via raw SQL and POSTs into Strapi's content-manager REST API. Not yet run against real data.

**Hosting:** intended to run on Railway. Not yet provisioned.

**Database:** intended `strapi` schema in the same Neon Postgres project as `payload_cms`. Not yet live, since Strapi itself hasn't been deployed. Local verification during development uses Strapi's SQLite dev mode, never the real Neon connection string.

**Status:** Phase 1 is code-complete and committed on `migrate/payload-to-strapi`: Tasks 1-8 and 10 of the migration plan, plus Task 7b (Deep Dive page reads moved to Strapi). The parent-content sync pipeline (webhook, `lib/parent-content/`, skill) is removed from the branch at Bobby's request, in place of the plan's Task 9. Task 11 (Bobby's hands-on deploy, data migration run, and cutover; steps in `docs/superpowers/plans/2026-12-22-payload-to-strapi-migration-phase1-plan.md`) has not happened. Until it is confirmed, Strapi is not live, Payload is the production CMS, and this section describes code that exists, not a running system.

---

## Community and Courses Platform (routes built, not live)

All visitor data lives in Payload collections. Key collections:

- **`VisitorProfiles`** (`visitor_profiles`) - userId (unique), userRole (parent|professional), displayName, bio, status (active|suspended)
- **`Posts`** (`community_posts`) - content, audience (parent|professional|all), status (visible|hidden|removed), isPinned, commentsCount. The feed sorts newest first and does not use `isPinned`
- **`Comments`** (`community_comments`) - content, post (relation), author (relation), status (visible|hidden|removed)
- **`Reports`** (`community_reports`) - targetType (post|comment), targetId, reason (6 enum values), note, status (open|actioned|dismissed), resolvedAt
- **`LessonProgress`** (`lesson_progress`) - userId (index), lessonId (index), completedAt
- **`Entitlements`** (`visitor_entitlements`) - userId, productId, expiresAt
- **`Enrollments`** (`course_enrollments`) - userId (index), courseSlug (index), source (free|admin)

Gated pages (`/account`, `/account/library`, `/community`, `/community/post/[id]`, `/courses`, `/courses/[slug]`, `/courses/[slug]/[lesson-slug]`) call `requireProfile()` from `lib/auth/require.ts`, which enforces session + email verification + an existing, non-suspended `VisitorProfiles` row, redirecting to `/sign-in`, `/sign-in?error=unverified`, `/welcome` or `/sign-in?error=suspended` as needed. `/account/finish` and `/welcome` call `requireSession()` only, since they run before a profile exists. API routes (`/api/community/posts`, `/api/community/comments`, `/api/courses/complete`, etc.) keep their own session/profile/suspension checks returning JSON error status codes instead, since `requireProfile()`'s `redirect()` isn't appropriate for a `fetch()`-driven route.
Rate limiting: `lib/rate-limit.ts` - in-memory sliding window; resets on cold start.

Community moderation API: `/api/community/report`, `/api/community/posts/edit`, `/api/community/comments/edit`.
Moderation guide for admins: `docs/operations/moderation.md`.

Proxy (`proxy.ts`, renamed from `middleware.ts` for Next 16's deprecation of that file convention) redirects requests without a Neon Auth session cookie on `/account/*`, `/community/*` and `/courses/*` to `/sign-in`.

---

## Database

**Neon Postgres:** three schemas:
- `neon_auth` - Neon Auth (visitor sessions, managed by Neon)
- `payload_cms` - all Payload CMS tables
- `public` - 17 orphaned legacy tables (listed in `docs/operations/database.md`). No code reads them

`DATABASE_URI` is the site's only database connection variable. (The undeployed Strapi app in `cms/` has its own, `DATABASE_URL`.)

**Migrations:** schema changes ship as files in `src/migrations/`; `payload.config.ts` sets `migrationDir` and has no migration code in the adapter. `payload migrate` applies them once per deploy, before the build, through the `ci` script (`payload migrate && next build`), which is the Vercel Build Command. The `build` script is `next build`. `package.json` sets `"type": "module"` because the Payload config is ESM, and the Payload CLI needs it. Vercel's Node.js Version is 20.x; to match it locally use `npx -y node@20 node_modules/payload/bin.js <command>` against the `preview` Neon branch only. Procedure, cutover steps, and per-environment status are in `docs/operations/migrations.md`.

---

## Social & Integrations

| Platform | Status |
|---|---|
| LinkedIn | Live outbound link |
| Instagram `bobby__washburn` | Disabled (`coming-soon-trigger.tsx`). Re-enable once content exists |
| Cal.com `bobby-washburn/intro-call` | Live outbound link site-wide. The Teen mosaic's popup embed is not wired |
| Substack `bwparentsupport` | On-page modal (`newsletter-dialog.tsx`). Subdomain in `lib/links.ts` |

---

## PII Policy (locked)

**Parent profile:** Name, email, age, gender only.
**Children:** Age and gender only - NO names, ever. No child-name column anywhere.
**Partner:** Age and gender only - NO name.

---

## Content Protection / SEO

- `app/robots.ts`: Googlebot and retrieval crawlers (ChatGPT Search, Perplexity, Claude search) may crawl everything except `/admin`. Training crawlers (GPTBot, ClaudeBot, CCBot and others) are blocked site-wide. All other agents are blocked from `/parent-guides/` (both `long` and `quick`), `/common-pain-points/`, `/admin`, `/api/` and the auth and gated routes. `/research/`, `/blog/` and `/disclaimer` are not disallowed - per-entry `noindex` controls visibility where that applies.
- `app/sitemap.ts`: static routes + `/parent-guides/long/[slug]` + `/parent-guides/quick/[slug]` + `/blog/[slug]` + `/common-pain-points/[slug]` + `/research/[slug]` (non-`noindex` only)

---

## Analytics

- **Vercel Analytics** (`@vercel/analytics/next`, `<Analytics />`) - in `app/(app)/layout.tsx`
- **Google Analytics 4** (`G-5ZLMM0G7CV`) - `gtag.js` via two `next/script` tags (`strategy="afterInteractive"`) in `app/(app)/layout.tsx`

---

## Build Rules

```
npm run build
npm run lint
npx tsc --noEmit
```

Vercel runs `npm run ci` (`payload migrate && next build`). Do not run `payload migrate` against any database except the `preview` branch. A branch or commit without the `ci` script fails to build on Vercel with `missing script: ci`.

**JSON edits (node, since python3 is not available on this Windows machine):**
```
node -e "const fs=require('fs'); const d=JSON.parse(fs.readFileSync('file.json')); /* modifications */; fs.writeFileSync('file.json', JSON.stringify(d,null,2))"
```

---

## Workflow

- **Claude.ai project:** Planning, architecture, decisions, content development
- **Claude Code (VS Code):** File generation and build tasks
- **CLAUDE.md:** Single source of truth. Always reconcile the whole file - never append sections that could contradict existing content.

---

## What Is NOT Being Built for Launch

- Subscription / paywall - no payment anywhere; Stripe code sits unused in `graveyard/stripe/`
- Onboarding intake flow
- Community feed and full courses platform (routes exist, not launched)
- Word doc / video script cascade

---

## Skills in This Project

- `research-bible-builder` - builds research bibles from source documents
- `research-bible-refinement` - updates bibles from new research; bibles are internal source documents only, no longer published to the site
- `content-development-from-trends` - content packages from trend reports
- `video-script-format` - video scripts
- `substack-voice-structure` - Substack articles

---

## Guardrails

- The Production database changes only through the Vercel build running `payload migrate`.
- Local work uses only the preview Neon branch.
- Never print, decrypt or pull secrets or connection strings.
- Report command output as evidence, not summaries.
- No new handoff documents; status lives in `docs/OPEN_ITEMS.md` - update it in place, don't create another status/handoff file.
- State only what the project does.

---

## Open Items

Current status and the full remaining-work punch list live in `docs/OPEN_ITEMS.md` - update that file, not this one, when something is fixed, started, or newly found.

---

## File Map

| Area | Location |
|---|---|
| Routes | `app/(app)/` (site pages and `layout.tsx`), `app/(payload)/` (Payload admin and REST API), `app/api/` (route handlers); `app/globals.css`, `app/robots.ts`, `app/sitemap.ts` |
| Migrations | `src/migrations/` (see `docs/operations/migrations.md`) |
| Reusable UI | `components/ui/` (shadcn), `components/layout/` |
| Marketing sections | `components/marketing/` |
| Tools UI | `components/marketing/tools/tech-safety-tool/` |
| MDX components | `components/mdx/`, ADHD in `components/mdx/adhd/` (orphaned, see Long Guide Topics section) |
| Pain point components | `components/pain-points/teen-route/` (Teen mosaic, unwired) |
| Payload schema | `payload.config.ts` (root), collections/globals in `src/payload/`, admin branding in `src/payload/admin/` |
| Strapi schema | `cms/` - separate Strapi v5 app, own `package.json`/`node_modules`; content types in `cms/src/api/`, components in `cms/src/components/`. Code-complete, not deployed |
| Payload readers | `lib/payload-client.ts`, `lib/payload-globals.ts` (unused, kept for rollback), `lib/payload-courses.ts` |
| Strapi readers | `lib/strapi-client.ts`, `lib/strapi-globals.ts`, `lib/disclaimer-reader.ts`, `lib/pain-points-reader.ts`, `lib/long-guides-reader.ts` (renamed from `lib/deep-dives-reader.ts`), `lib/short-guides-reader.ts`, `lib/blog-posts-reader.ts` (this branch's code, not deployed) |
| Payload-to-Strapi data migration | `scripts/migrate-payload-to-strapi.ts` (one-time, re-runnable script; not yet run against real data) |
| Auth helpers | `lib/auth/server.ts` (Neon Auth client), `lib/auth/require.ts` (requireSession, requireProfile; not called) |
| Rate limiting | `lib/rate-limit.ts` (in-memory sliding window) |
| Shared logic | `lib/google/`, `lib/tools/`, `hooks/` |
| Parent Situation Router | `components/marketing/situation-router/`, `lib/situation-router/` (`classify.ts`, `client.ts`, `glossary.ts`, `question-bank.ts`, `destinations.ts`, `shared.ts`), `app/api/situation-router/` |
| Member Library | `app/(app)/account/library/page.tsx`, `lib/library-access.ts`, `components/marketing/deep-dive-gate.tsx`, `components/marketing/account/library-feedback-widget.tsx`, `/api/account/library/save` |
| Source assets (photos, logo) | `assets/` |
| Stripe (backlogged) | `graveyard/stripe/` - revival instructions in `graveyard/stripe/README.md` |
| Operations docs | `docs/operations/` - auth, auth-audit, backups, database, dependencies, deployment, email, environments, launch-review, lighthouse, migrations, moderation, roles-and-permissions, storage |
| Proxy (request gating) | `proxy.ts` |
| Env template | `.env.example` |
| Retired files | `graveyard/` |
