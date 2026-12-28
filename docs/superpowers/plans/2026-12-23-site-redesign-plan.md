# Site Redesign (Wireframe Alignment) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring every live BWPS page up to its matching wireframe artboard (visual system + copy per Bobby's per-page decisions below), build the two wireframed pages that don't exist yet (Quick Guide, Blog Index), fix the ADHD stub so it never shows broken content, trim Tech Safety back to its wireframed scope, and reconcile CLAUDE.md's Site Map to the result.

**Architecture:** Mostly presentational component rewrites against the existing brand tokens in `app/globals.css` (Archivo/Arvo/Libre Franklin/Caveat, `--primary` red `#9F0000`, `--brand-black`, `--brand-charcoal`) — content/data layers (Strapi `deep-dives`, `pain-points`, `awareness-modules`, `testimonials` collections; `lib/pain-points-reader.ts`; `lib/deep-dives-reader.ts`) are reused as-is wherever they already exist. Two tasks add new Strapi content types + routes (Quick Guide, Blog). One task is a small logic fix, not a redesign (ADHD 404 guard). One task is content-reduction, not visual (Tech Safety trim).

**Tech Stack:** Next.js 16 App Router, Tailwind v4 CSS variables (`app/globals.css`), shadcn/ui, Motion, Strapi CMS (`migrate/payload-to-strapi` branch — Payload is gone from the content layer; `/admin` references in older docs are stale).

**Spec:** Wireframes at Design-type Artifact `5ea30fe1-5021-467a-9af5-3184034d8617` ("PeerParentSupport.org — Wireframes"), artboards `project/Main.dc.html`, `AboutBobby.dc.html`, `ServicesOrganizations.dc.html`, `ServicesParents.dc.html`, `PainPoint.dc.html`, `PainPointsIndex.dc.html`, `GuidesIndex.dc.html`, `QuickGuide.dc.html`, `BlogIndex.dc.html`, `TechSafety.dc.html`, `FAQ.dc.html`; plus Bobby's per-page decisions recorded in this task's brief (homepage hero: wireframe design/copy + live testimonials; ADHD: pull until ready; QuickGuide/BlogIndex: build as real new pages; Tech Safety: trim to wireframe scope; FAQ: no dedicated route, restyle homepage section only, lower priority).

## Global Constraints

- Brand tokens are locked (CLAUDE.md "Brand System"): Archivo = title/hero, Arvo = subtitle/intro paragraphs, Libre Franklin = heading/body, Caveat = quote accents; red `#9F0000` (`--primary`), near-black `#111111`, off-white `#F8F8F8`, charcoal `#262626` for inverted sections. No new dependencies (CLAUDE.md "Tech Stack") — every task below uses only packages already in `package.json`.
- `npm run build`, `npm run lint`, and `npx tsc --noEmit` must all exit zero before any task is considered done (CLAUDE.md "Build Rules"). This repo has no unit test runner (`package.json` has no `test` script) — each task's "test" step is these three commands plus a stated manual check, per CLAUDE.md's own verification rule.
- JSON edits use the node one-liner pattern in CLAUDE.md, never manual editing.
- Never reference Payload, Cal.com embeds, or any other rejected/retired approach in code comments — this branch is Strapi-only; outbound Cal.com links stay as plain `<a>`/`<Link>` tags (CLAUDE.md "Booking").
- Do not touch `docs/superpowers/plans/2026-12-23-parent-situation-router-plan.md` or its file set. That plan's Task 5 (builds `SituationRouterWidget`) and its Start Here / Pain Points Index insertion tasks already own the Situation Router UI wiring in `components/marketing/start-here.tsx` and `app/(app)/common-pain-points/page.tsx`. This plan's Task 2 (Start Here) and Task 4 (Pain Points Index) touch those same two files for layout/visual reasons only — see the explicit sequencing note in each task.
- Content copy for About Bobby and Organizations pages already matches the wireframes almost verbatim (per the audit) — Tasks 5 and 6 are visual-system-only; do not rewrite copy there.
- Keep all real Strapi-backed data flows intact: testimonials still come from the `testimonials` collection with existing fallback; pain points/awareness modules still come from `lib/pain-points-reader.ts`; deep dives still come from `lib/deep-dives-reader.ts`. No task in this plan changes those reader functions' signatures.

## Review Focus

- **Homepage hero on narrow/mobile widths** — the wireframe's hero is desktop-oriented (absolute-positioned tilted cards); the live `ProofWallHero` already has a dedicated `MobileTestimonialCarousel` fallback. The rebuilt hero must keep a working mobile/tablet path, not just copy the desktop wireframe markup.
- **Pain Point template with missing/partial Strapi content** — `lib/pain-points-reader.ts` has a try/catch-to-`[]` fallback; the rebuilt template must render sensibly (no crash, no empty interactive block) for a pain point whose `tries` array has fewer than 3 items, since the wireframe's "What happens right before it?" interaction hard-codes 3 options.
- **ADHD route when Strapi has zero content types reachable** (network/outage) — `getDeepDive` already catches and returns `null` on error; the 404-guard fix must not conflict with that existing catch, i.e. a Strapi outage must still show a graceful empty state for every other deep dive page, only `/docs/adhd` specifically goes to `notFound()` while unpublished/empty.
- **Tech Safety trim deleting a component that's imported elsewhere** — `WorkaroundsList`, `DevicePickerGrid`, etc. must be checked for other importers (e.g. `/tools` index, `/dashboard/adhd`) before deletion, not assumed dead just because the main guide page stops using them.
- **New Quick Guide / Blog content types colliding with the existing Member Library gating model** (`lib/deep-dive-gate.ts`, `lib/library-access.ts`, `OPEN_TEASER_DEEP_DIVE_SLUGS`) — the plan's own comments in `lib/deep-dive-gate.ts` already say "Quick Guides are always free"; the new Quick Guide route must not accidentally route through the Long Guide gate component (`DeepDiveGate`).

---

## Phase ordering note

Bobby's traffic/importance phasing lists ADHD last (Phase 5) because it was the last finding read during the audit, but it is the smallest, most urgent task in this plan (a live page currently shows "content is being migrated. Check back soon." to real visitors) and has no dependency on anything else here. **Execute Task 12 (ADHD) first in practice**, then proceed through Phases 1-4, then Phase 6 (CLAUDE.md) last once every route in this plan has landed (or been explicitly deferred) so the reconciliation reflects final reality, not a mid-plan state.

---

## Phase 1 - Highest traffic (Homepage, Pain Point template, Pain Points Index)

### Task 1: Homepage hero - wireframe design/copy, live testimonials

**Files:**
- Modify: `components/marketing/proof-wall-hero.tsx`
- Modify: `components/marketing/hero.tsx` (only if the `Testimonial` shape needs a field the new layout uses, e.g. nothing currently unused - check before changing)
- No change: `lib/pain-points-reader.ts`, Strapi `testimonials` collection, `FALLBACK_TESTIMONIALS` in `hero.tsx` (keep as-is; they already hold Bobby's real quotes, not wireframe placeholders)

**Interfaces:**
- Consumes: `Testimonial = { quote: string; attribution: string }` (existing, from `hero.tsx`); `testimonials: Testimonial[]` prop already passed into `ProofWallHero`.
- Produces: no change to `ProofWallHero`'s exported signature (`export default function ProofWallHero({ testimonials }: { testimonials: Testimonial[] }): JSX.Element`) - only its internal `HeroStatement`/`HeroCTA` markup and copy change, so `hero.tsx` and any other caller needs no edit beyond what Task notes.

- [ ] **Step 1: Replace `HeroStatement`'s copy** with the wireframe's two-tone headline from `Main.dc.html`: "We build" / "your path" / "together." (red accent on "your path" per the wireframe's `--red-bright` middle line), plus the wireframe's subhead paragraph ("Parenting is hard for everyone. You don't have to white-knuckle it alone - a Certified Peer Recovery Specialist who's lived it, not a clinician reading from a textbook.") and the credential strip line ("CPRS Certified · US Army Veteran · Private pay - serves parents nationwide"). Keep the existing `nonInteractive` prop and pointer-events handling unchanged - only the JSX content inside `HeroStatement` changes, not its signature.
- [ ] **Step 2: Replace `HeroCTA`'s copy and add a second ghost CTA**, matching the wireframe's two-button row: primary "Book a free 30-min call" (same `https://cal.com/bobby-washburn/intro-call` href, same target/rel), plus a ghost-style second link "Browse the free guides" pointing to `/#start-here` (anchor already exists on the Start Here section). Keep existing hover/transition classes' intent (translate + shadow) but restyle the primary button to the wireframe's off-white-on-black button look (`bg-brand-offwhite text-brand-black`, already used) and add the ghost variant (`border border-white/45 text-white bg-transparent`, no shadow).
- [ ] **Step 3: Add the eyebrow line** "Peer Parent Support · CPRS" above the headline (the wireframe's `.eyebrow.eyebrow-light` style - `text-primary` equivalent on dark, uppercase, bold, small, letter-spaced) using the existing `font-subtitle`/`font-heading` tokens, not a new font.
- [ ] **Step 4: Verify the testimonial cards keep using the real `testimonials` prop values** (no hardcoded wireframe placeholder quotes like "The meltdowns at pickup finally make sense." anywhere in the diff) - this is the one explicit must-not-regress from Bobby's decision.
- [ ] **Step 5: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`
Expected: all three exit 0.

- [ ] **Step 6: Manual check** - load `/` at a desktop width and confirm: new headline/eyebrow/CTA copy, two buttons, real testimonial quotes in the tilted cards (not wireframe placeholders); then at a mobile width confirm `MobileTestimonialCarousel` still renders real quotes and the stacked headline/CTA still shows the new copy.
- [ ] **Step 7: Commit**

```bash
git add components/marketing/proof-wall-hero.tsx components/marketing/hero.tsx
git commit -m "Rebuild homepage hero to match wireframe design/copy, keep real testimonials"
```

---

### Task 2: Homepage Start Here - wireframe visual system (no Situation Router insertion)

**Files:**
- Modify: `components/marketing/start-here.tsx`

**Interfaces:**
- Consumes: `getFeaturedPainPoints(): Promise<PainPointTopic[]>` (existing, `lib/pain-points-reader.ts`), `PainPointCard` (existing, Task 4 restyles this component - Task 2 must use whatever `PainPointCard` looks like after Task 4 lands, so **execute Task 4 before Task 2** if done out of phase order, or re-check the rendered output after both land).
- Produces: no new exports; same default export signature.

- [ ] **Step 1: Restyle the section intro** ("Start Here" eyebrow + "Where can you use support today?" heading) to the wireframe's typography scale (`h2` ~36px Archivo) - keep the existing heading text (it's Bobby's own, not a wireframe-vs-live copy gap the audit flagged); only the type treatment changes.
- [ ] **Step 2: Do not add a textarea/router entry box here.** The Parent Situation Router plan's own Task 6 inserts `<SituationRouterWidget variant="primary" />` as the new lead element of this section, per that plan's text: "place `<SituationRouterWidget variant=\"primary\" />` as a new lead element in the Start Here section, ahead of/alongside the existing Row 1 grid." This task only restyles Row 1 (Tech Safety tile + Pain Points list) and Row 2 (three panels) to the wireframe's card/typography treatment - leave a one-line JSX comment at the top of the section noting the router widget lands via the separate plan, so the two edits don't collide silently.
- [ ] **Step 3: Restyle Row 1's Common Pain Points panel** to match the wireframe's plain `pp-card` treatment used in its own Start Here grid (title + one-line teaser + "See what helps →" in red, no heavy color-block header bar) - reconcile this with however `PainPointCard` looks after Task 4 (same component, reused).
- [ ] **Step 4: Keep Row 2's three panels** (Parents/Groups/Organizations) structurally as-is (CLAUDE.md flags their Unsplash placeholders as a separate open item, not in scope here) - only adjust type treatment (Archivo label weight) to match the wireframe's path-card labels.
- [ ] **Step 5: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 6: Manual check** - load `/#start-here`, confirm Row 1/Row 2 visual update, confirm no router textarea was added by this task (that lands separately).
- [ ] **Step 7: Commit**

```bash
git add components/marketing/start-here.tsx
git commit -m "Restyle homepage Start Here section to wireframe typography/card treatment"
```

---

### Task 3: Pain Point page template rebuild (shared component, affects 10 pain points + 2 modules)

**Files:**
- Modify: `components/marketing/pain-point-sidebar-layout.tsx`
- Modify: `components/marketing/pain-point-content.tsx` (if the new layout needs different sub-block rendering - check current exports `BackfireList`, `ContentBlocks`, `DeeperLinks`, `SectionHead` before changing their signatures)
- Modify: `components/marketing/pain-point-support-callout.tsx` (sidebar "Book a free call" callout - restyle only)
- No change: `app/(app)/common-pain-points/[slug]/page.tsx`, `app/(app)/common-pain-points/teen/page.tsx`, `lib/pain-points-reader.ts`, `lib/pain-points.ts` types

**Interfaces:**
- Consumes: `PainPointTopic` / `HelpEntry` types from `lib/pain-points.ts` (existing, unchanged) - specifically `whatHappening: ContentBlock[]`, `backfires: ListItem[]`, `tries: ListItem[]`, `support: string`, `related: LinkRef[]`, `deepDive?: LinkRef`.
- Produces: `PainPointSidebarLayout` keeps its existing prop signature (check current props in the file before editing - do not rename the exported component or its props).

- [ ] **Step 1: Replace the current four-section TOC/sticky-sidebar structure** with the wireframe's single-column-plus-right-rail layout from `PainPoint.dc.html`: breadcrumb → large quote-style `h1` (the pain point's `headline`, styled as the wireframe's 40px Archivo quote-ish headline, not the current smaller TOC-nav heading) → Arvo intro paragraph (`intro` field) → an interactive "What happens right before it?" tip block.
- [ ] **Step 2: Build the "What happens right before it?" interactive block** as a small client component (co-locate in `pain-point-sidebar-layout.tsx` or extract to `components/marketing/pain-point-trigger-picker.tsx` if it grows past ~60 lines) using up to the first 3 items of the page's existing `tries: ListItem[]` array as the three selectable options, each option's `body` text shown as the resulting tip (replace the wireframe's hardcoded copy with real per-page content from `tries`). Per the Review Focus item above: if `tries.length < 3`, render only as many option buttons as there are items (minimum 1) rather than crashing or rendering empty buttons.
- [ ] **Step 3: Render "Why this happens"** using the existing `whatHappening: ContentBlock[]` via the existing `ContentBlocks` helper from `pain-point-content.tsx` (reuse, don't duplicate its block-kind switch).
- [ ] **Step 4: Render the "Go deeper" Deep Dive link card** using the existing `deepDive?: LinkRef` field, styled per the wireframe's cover-thumbnail + eyebrow + title + teaser + "Read the Deep Dive →" card.
- [ ] **Step 5: Render the "Get the Quick Guide" gradient banner** - since no Quick Guide route exists until Task 9 lands, point this CTA at `/docs/[deepDive.slug]` (the Long Guide) for now with copy "Read the full Deep Dive" instead of the wireframe's "Get the free guide" Quick-Guide copy; leave a one-line comment noting this should repoint to `/docs/[slug]/quick-guide` once Task 9 ships.
- [ ] **Step 6: Rebuild the right rail** using existing data: "Other pain points" list (reuse `related: LinkRef[]` already on the entry type, or `getAllPainPoints()` filtered to exclude the current slug if `related` isn't populated per-entry - check which is actually populated before choosing), the existing "Book a free call" callout component (restyle, don't rewrite its Cal.com link logic), and drop the current sticky in-page TOC nav (the wireframe has no such nav) - if `pain-point-support-callout.tsx` currently also renders a crisis-safety line, keep that logic, just restyle it.
- [ ] **Step 7: Apply this same rebuilt layout to the Teen page** by confirming `app/(app)/common-pain-points/teen/page.tsx` still renders through `PainPointSidebarLayout` unchanged (CLAUDE.md: it does today) - no separate teen-specific work needed here; the newspaper-mosaic `TeenRebellionRoute` stays unwired, out of scope.
- [ ] **Step 8: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 9: Manual check** - load `/common-pain-points/wontlisten` (or any slug) and `/common-pain-points/teen`, confirm new layout, confirm the trigger-picker shows real per-page tip copy for at least 2 different pain points (not identical placeholder text), confirm a pain point with fewer than 3 `tries` items doesn't break.
- [ ] **Step 10: Commit**

```bash
git add components/marketing/pain-point-sidebar-layout.tsx components/marketing/pain-point-content.tsx components/marketing/pain-point-support-callout.tsx
git commit -m "Rebuild Pain Point template to match wireframe layout across all 12 pages"
```

---

### Task 4: Pain Points Index rebuild (plain cards + router fallback placeholder)

**Files:**
- Modify: `app/(app)/common-pain-points/page.tsx`
- Modify: `components/marketing/pain-point-card.tsx`

**Interfaces:**
- Consumes: `getAllPainPoints(): Promise<PainPointTopic[]>`, `getAllAwarenessModules(): Promise<AwarenessModule[]>` (existing, unchanged).
- Produces: `PainPointCard`'s prop signature (`{ entry: HelpEntry; className?: string }`) stays the same - only its internal markup drops the icon tile.

- [ ] **Step 1: Restyle `PainPointCard`** to the wireframe's plain-card treatment (`PainPointsIndex.dc.html`'s `.pp-card`): title + one-line teaser + "See what helps →" (or "Read more →" for modules, already distinguished via `kind`), dropping the colored icon-tile square entirely. Keep the `Badge` "Context" marker for modules (wireframe visually distinguishes modules via dashed border + off-white background instead - match that if time allows, but the Badge is an acceptable equivalent if not).
- [ ] **Step 2: Restyle the index page intro** (`Where can you use support today?` heading + supporting copy) to the wireframe's type scale and the "Common situations" / "Big picture" labels styled as the wireframe's small red eyebrow labels rather than the current muted uppercase labels.
- [ ] **Step 3: Do not add the router fallback box here.** The Situation Router plan's own task inserts `<SituationRouterWidget variant="fallback" />` into this exact file (`app/(app)/common-pain-points/page.tsx`), matching the "Don't see it here? Tell us what's going on instead." box on the wireframe. Leave a one-line comment near the top of the grid section noting where that insertion will land (between the intro and the grid, per the wireframe), so this task's restyle doesn't need to be redone when the router plan executes.
- [ ] **Step 4: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 5: Manual check** - load `/common-pain-points`, confirm plain-card treatment on both the 10 pain-point cards and the 2 module cards, confirm no router box was added by this task.
- [ ] **Step 6: Commit**

```bash
git add "app/(app)/common-pain-points/page.tsx" components/marketing/pain-point-card.tsx
git commit -m "Restyle Pain Points Index to wireframe's plain-card treatment"
```

---

## Phase 2 - About Bobby, Organizations, Services for Parents

### Task 5: About Bobby - visual restyle only

**Files:**
- Modify: `app/(app)/about-bobby/page.tsx`

**Interfaces:**
- Consumes: whatever existing data source the page reads today (check the file - CLAUDE.md doesn't document a Strapi `about` global read here specifically for this page's content; if it reads one, keep that call unchanged).

- [ ] **Step 1: Restyle the hero** to the wireframe's two-column layout (`AboutBobby.dc.html`): large Archivo `h1` "About Bobby", Arvo subhead, a bold-bordered badge ("CPRS Certified · RI Board #202153" equivalent - use whatever real credential-ID copy already exists on the live page; do not invent a board ID if the live copy doesn't have one), primary CTA button + "Free 30-min call. No pitch." caption underneath, circular photo slot on the right.
- [ ] **Step 2: Restyle the credentials section** ("The formal part" on the wireframe) into the wireframe's row-based `cred-row` structure (label + value rows: CPRS, Current role, Training, Prior, Also, Business) instead of whatever flat list/paragraph treatment is live today - map each existing credential bullet from the live copy into one row; do not add any row whose content isn't already on the live page.
- [ ] **Step 3: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 4: Manual check** - load `/about-bobby`, confirm the structured credentials rows render, confirm no copy was invented or dropped relative to the current live text.
- [ ] **Step 5: Commit**

```bash
git add "app/(app)/about-bobby/page.tsx"
git commit -m "Restyle About Bobby page into wireframe's structured credentials layout"
```

---

### Task 6: Services for Organizations - visual restyle only

**Files:**
- Modify: `app/(app)/services/organizations/page.tsx`
- Modify: `components/marketing/organizations/org-inquiry-form.tsx` (styling only - do not change its POST target or field names)

**Interfaces:**
- Consumes: existing `OrgInquiryForm` component, posting to `/api/org-inquiry` (unchanged, per CLAUDE.md).

- [ ] **Step 1: Restyle the hero** to the wireframe's two-column layout (eyebrow "For organizations", `h1`, Arvo subhead, single CTA, photo slot).
- [ ] **Step 2: Restyle the services list** into the wireframe's 2-column `svc-card` grid (title + description per service) if the live page's services aren't already laid out that way - reuse whatever service copy already exists; do not invent new services.
- [ ] **Step 3: Restyle the inquiry form section** to the wireframe's black-background form card treatment, keeping every existing field name/validation/POST behavior in `org-inquiry-form.tsx` untouched - this is a CSS/layout-only change to that component.
- [ ] **Step 4: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 5: Manual check** - load `/services/organizations`, confirm the form still renders every field and the submit button still points at the same handler, confirm `/api/org-inquiry` still receives the same field set.
- [ ] **Step 6: Commit**

```bash
git add "app/(app)/services/organizations/page.tsx" components/marketing/organizations/org-inquiry-form.tsx
git commit -m "Restyle Services for Organizations page to wireframe visual system"
```

---

### Task 7: Services for Parents - hero, My Approach, What I Offer rebuild

**Files:**
- Modify: `app/(app)/services/page.tsx`
- Modify: `components/marketing/services/wedged-hero-headline.tsx`
- Modify: `components/marketing/services/modality-cards.tsx`
- Modify: `components/marketing/services/offer-card.tsx`
- No change: `components/marketing/services/interest-signup-widget.tsx` (reused as-is, POST target/behavior untouched)

**Interfaces:**
- Consumes: existing `InterestSignupWidget` (posts to `/api/interest-signups`, unchanged).
- Produces: no change to anchor IDs `#one-on-one` / `#weekly-group` - Start Here (Task 2) and the homepage Row 2 panels already deep-link to these; preserve them exactly.

- [ ] **Step 1: Replace the pinned-scroll `wedged-hero-headline.tsx` hero** with the wireframe's simpler centered hero (eyebrow "For parents", single-line-ish `h1`, Arvo subhead, one CTA) - this also resolves the open `paths-loop.mp4` Chrome black-box bug (CLAUDE.md open item) by removing the dependency on that video entirely; note in the commit message that this closes that open item as a side effect.
- [ ] **Step 2: Rebuild `modality-cards.tsx`** from the current flip-button interaction into the wireframe's 4 static flip-cards in a row (`ModalityCards` on charcoal background, per CLAUDE.md's existing "inverted palette" note) - keep whatever 4 copy blocks already exist (lived experience / research-backed / no diagnosis needed / built around your family, or the current live equivalents) rather than inventing new ones.
- [ ] **Step 3: Rebuild `offer-card.tsx`** into the wireframe's 2x2 grid of `offer-card`s (1:1 Sessions with Cal.com CTA + `#one-on-one` anchor; Weekly Group with `InterestSignupWidget` + `#weekly-group` anchor; Live Q&As and Cohorts each with `InterestSignupWidget`), preserving the exact anchor IDs.
- [ ] **Step 4: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 5: Manual check** - load `/services`, confirm hero no longer depends on the broken video, confirm `/services#one-on-one` and `/services#weekly-group` still scroll to the right cards, confirm both `InterestSignupWidget` instances still POST successfully.
- [ ] **Step 6: Commit**

```bash
git add "app/(app)/services/page.tsx" components/marketing/services/wedged-hero-headline.tsx components/marketing/services/modality-cards.tsx components/marketing/services/offer-card.tsx
git commit -m "Rebuild Services for Parents hero and approach/offer sections to wireframe"
```

---

## Phase 3 - Guides Index, Quick Guide (new), Blog Index (new)

### Task 8: Guides Index (`/docs`) rebuild - pillar pills, icons, router fallback placeholder, CTA footer

**Files:**
- Modify: `app/(app)/docs/page.tsx`

**Interfaces:**
- Consumes: `getStrapiClient().find("deep-dives", {...})` (existing call, unchanged - same `fields`, same `PILLAR_ORDER`).

- [ ] **Step 1: Restyle the intro** to the wireframe's eyebrow + `h1` + Arvo subhead treatment.
- [ ] **Step 2: Add the router fallback placeholder.** Same rule as Task 4: do not insert the actual `SituationRouterWidget` here (it's not one of the Situation Router plan's named insertion points today, so if Bobby wants it on `/docs` too, that's a follow-up to the router plan, not this one) - instead, leave the wireframe's box out entirely for now and note in a code comment that `GuidesIndex.dc.html`'s router box was not wired because the router plan doesn't name this route; flag this as a decision for Bobby in the plan's own "left to the builder" note (see end of this document).
- [ ] **Step 3: Replace the flat pillar list with the wireframe's pillar-tag-pill header per section** (colored pill: Stabilize=red/pink bg, Connect=green, Structure=amber, Adapt=blue - reuse `PILLAR_COLORS` already defined in the file, extended with background-pill variants) and render each topic as a `g-card` (title + "Long Guide · Quick Guide" or "Quick Guide" caption depending on whether Task 9's Quick Guide type exists for that slug yet - until Task 9 ships, show "Long Guide" only for every card).
- [ ] **Step 4: Add the wireframe's closing CTA banner** ("Get every Long Guide & Quick Guide, free." + email capture) reusing whatever email-capture pattern the newsletter dialog (`components/marketing/newsletter-dialog.tsx`) or the Member Library sign-up flow already uses - do not invent a new email collection endpoint; if no existing endpoint fits, make this CTA link to `/sign-in` or wherever account creation already starts, rather than building a new form.
- [ ] **Step 5: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 6: Manual check** - load `/docs`, confirm pillar pills render per section, confirm the CTA footer links somewhere real (not a dead `#`).
- [ ] **Step 7: Commit**

```bash
git add "app/(app)/docs/page.tsx"
git commit -m "Rebuild Guides Index with pillar pills, icons, and CTA footer per wireframe"
```

---

### Task 9: Quick Guide - new content type + new route

**SUPERSEDED (2026-12-28):** A Short Guide content type and route already shipped
in this session's schema-update work, independent of this plan: Strapi
`short-guide` content type (`slug`, `title`, `pillar`, `longGuide` relation,
`stats`, `decisionTree`, `checklist`, `whenToGetHelpBody`, `whenToGetHelpLink`),
reader at `lib/short-guides-reader.ts`, route at
`app/(app)/parent-guides/quick/[slug]/page.tsx` and index at
`app/(app)/parent-guides/quick/page.tsx` (not `/docs/[slug]/quick-guide` as
drafted below). The shipped schema already matches this task's own
`QuickGuideEntry` interface proposal closely. It does not import `DeepDiveGate`
or check any gate helper, matching this task's Step 4 requirement. The steps
below are left as a historical record of the original design, not a to-do.


**Files:**
- Create: `cms/src/api/quick-guide/` (Strapi content type - mirror the structure of `cms/src/api/deep-dive/`: `content-types/quick-guide/schema.json`, `controllers/`, `routes/`, `services/`; check `cms/src/api/deep-dive/content-types/deep-dive/schema.json` first and copy its shape for shared fields)
- Create: `lib/quick-dives-reader.ts` (or extend `lib/deep-dives-reader.ts` with a `getQuickGuide(slug)` - pick based on how much the two readers would actually share; if Strapi's quick-guide collection links 1:1 to a `deep-dive` via slug, a single reader file covering both is simpler)
- Create: `app/(app)/docs/[slug]/quick-guide/page.tsx`
- Modify: `app/(app)/docs/page.tsx` (Task 8's "Long Guide · Quick Guide" caption becomes accurate once this type exists - add a follow-up note, not a required edit in this task, since Task 8 already ships first)

**Interfaces:**
- Produces: `getQuickGuide(slug: string): Promise<QuickGuideEntry | null>` where `QuickGuideEntry = { id: string; slug: string; title: string; pillar: DeepDiveEntry["pillar"]; stats: { value: string; label: string }[]; decisionTree?: unknown; checklist: string[]; whenToGetHelp: string; relatedSlugs: string[] }` - field shapes are a starting proposal; finalize against whatever the actual Strapi schema ends up being once Step 1 below is done, and keep this interface note updated for later tasks that read it (none currently do).

- [ ] **Step 1: Design and add the `quick-guide` Strapi content type** with fields covering the wireframe's sections: `slug` (unique), `title`, `pillar` (enum matching `deep-dives`' pillar enum), `deepDive` (relation to `deep-dive` by slug), `stats` (repeatable component: value + label, 2-3 entries per the wireframe), `decisionTree` (rich text or simple nested JSON - pick rich text if Strapi's component system makes a tree component heavier than this needs), `checklist` (repeatable component: text), `whenToGetHelpBody` (rich text), `whenToGetHelpLink` (optional URL + label). Mirror `deep-dive`'s `status`/draft-publish setup so the same `status: "published"` filter pattern works.
- [ ] **Step 2: Write `getQuickGuide(slug: string): Promise<QuickGuideEntry | null>`** in the reader file chosen above, following the exact `status: "published"` + try/catch-with-`logStrapiError` pattern already used in `getDeepDive`.
- [ ] **Step 3: Build `app/(app)/docs/[slug]/quick-guide/page.tsx`** rendering the wireframe's sections in order: breadcrumb (Home / [Deep Dive title] / Quick Guide), header with Download PDF + Share buttons (stub these as disabled/"coming soon" if no PDF/share mechanism exists yet - do not build a new PDF pipeline in this task; CLAUDE.md documents `/docs/[slug]/print` + `/api/docs/[slug]/pdf` for Long Guides, so point "Download PDF" at the equivalent print route for this slug if one exists, otherwise disable the button with a tooltip), the 2-3 stat tiles, the decision-tree block, the checklist (static display, not interactive checkboxes requiring persistence - no backend for checkbox state exists, so render as a plain list unless Bobby wants state added later), the "When to get more help" dark callout, and the related-guides footer (reuse `getRelatedDeepDives` from `lib/deep-dives-reader.ts`, filtering to slugs that also have a `quick-guide` entry once more than one exists).
- [ ] **Step 4: Gating check** - confirm this new route does NOT import `DeepDiveGate` or check `OPEN_TEASER_DEEP_DIVE_SLUGS`/`checkFullAccessAndMarkRead`; per `lib/deep-dive-gate.ts`'s own comment, Quick Guides are always free, so this page renders fully for every visitor with no gate component at all.
- [ ] **Step 5: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 6: Manual check** - create one test Quick Guide entry in Strapi (e.g. for `adhd`), load `/docs/adhd/quick-guide`, confirm it renders with no sign-in gate and confirm a slug with no Quick Guide entry 404s cleanly rather than crashing.
- [ ] **Step 7: Commit**

```bash
git add cms/src/api/quick-guide lib/quick-dives-reader.ts "app/(app)/docs/[slug]/quick-guide/page.tsx"
git commit -m "Add Quick Guide content type and route per wireframe"
```

---

### Task 10: Blog Index - new content type + new route

**SUPERSEDED (2026-12-28):** A Blog Post content type and route already shipped
in this session's schema-update work, independent of this plan, at `/blog` and
`/blog/[slug]` (not `/notes` as drafted below). Its actual content model differs
from this task's proposal: Strapi `blog-post` holds `slug`, `title`,
`sourceTitle`, `sourceUrl`, `synopsis`, `take` (Bobby's own commentary, rich
text), `category` (plain string, not the four-value enum below), and `noindex`
- no `excerpt`, `coverImage`, or `alsoOnSubstack` field exists. Reader at
`lib/blog-posts-reader.ts`. The steps below are left as a historical record of
the original design, not a to-do. If Bobby wants the dropped fields
(cover-photo slot, "Also on Substack" badge, category filter pills) added
later, that's a follow-up against the shipped schema, not a rebuild from this
task.


**Files:**
- Create: `cms/src/api/blog-post/` (new Strapi content type - simpler than deep-dives: no pillar system, just category tags)
- Create: `lib/blog-reader.ts`
- Create: `app/(app)/notes/page.tsx` (route choice: `/notes` over `/blog`, matching the wireframe's own breadcrumb label "Notes from the practice" rather than a generic "/blog" slug - confirm this with Bobby if possible before building; if no confirmation channel exists mid-plan, proceed with `/notes` since it's what the wireframe's own UI text says, and flag the alternate `/blog` path name in the commit message so it's a one-line rename if Bobby prefers it)
- Create: `app/(app)/notes/[slug]/page.tsx` (individual post page - not detailed on the wireframe beyond the index, so build the minimum: title, date, body via whatever rich-text renderer `deep-dives` already uses, `@strapi/blocks-react-renderer`)

**Interfaces:**
- Produces: `getBlogPosts(options?: { category?: string }): Promise<BlogPostSummary[]>`, `getBlogPost(slug: string): Promise<BlogPostEntry | null>` where `BlogPostSummary = { slug: string; title: string; excerpt: string; publishedAt: string; category: string; alsoOnSubstack: boolean }` and `BlogPostEntry = BlogPostSummary & { body: unknown }`.

- [ ] **Step 1: Add the `blog-post` Strapi content type**: `slug`, `title`, `excerpt`, `body` (Strapi Blocks, same renderer as deep-dives), `category` (enum: Behavior / Screens & tech / Teens / Parent burnout, matching the wireframe's filter pills), `alsoOnSubstack` (boolean), `coverImage` (media, optional), `publishedAt` (Strapi's built-in field, used for sort).
- [ ] **Step 2: Write `lib/blog-reader.ts`** with `getBlogPosts` and `getBlogPost`, same `status: "published"` + try/catch + `logStrapiError` pattern as the other readers.
- [ ] **Step 3: Build `app/(app)/notes/page.tsx`** per `BlogIndex.dc.html`: `h1` + Arvo subhead, category filter pills (client-side filter over the fetched list - no need for server-side category query params unless post volume later demands it), post list with cover-photo slot, "Also on Substack" badge when `alsoOnSubstack` is true, date, title, excerpt; right rail with a Substack subscribe CTA (link out to the existing Substack subdomain in `lib/links.ts`) and a "Want the full library?" CTA linking to `/docs`.
- [ ] **Step 4: Build `app/(app)/notes/[slug]/page.tsx`** rendering `body` via `<BlocksRenderer>`, title, date, and a back-link to `/notes`.
- [ ] **Step 5: Add `/notes` to `app/sitemap.ts`** alongside the other dynamic routes, following the existing `/docs/[slug]` pattern (non-`noindex` only, if blog posts get a `noindex` field - otherwise all published posts).
- [ ] **Step 6: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 7: Manual check** - create one test blog post entry in Strapi, load `/notes` and `/notes/[that-slug]`, confirm category pill filtering works, confirm the Substack badge and link render correctly.
- [ ] **Step 8: Commit**

```bash
git add cms/src/api/blog-post lib/blog-reader.ts "app/(app)/notes"
git commit -m "Add Blog Index content type and routes per wireframe"
```

---

## Phase 4 - Tech Safety trim-down

### Task 11: Trim Tech Safety tool to wireframe's simple quiz scope

**Files:**
- Modify: `app/(app)/tech-safety/page.tsx`
- Modify: `components/marketing/tools/tech-safety-tool/tech-safety-tool-guide.tsx` (rewritten, not just trimmed - becomes a question-by-question quiz instead of a device-setup guide)
- Delete: `components/marketing/tools/tech-safety-tool/device-picker-grid.tsx`, `device-panel.tsx`, `parent-phone-picker.tsx`, `wifi-panel.tsx`, `workarounds-list.tsx`, `consequence-framework.tsx`, `checklist-section.tsx` - **only after Step 1's grep confirms no other importer**
- Keep: `components/marketing/tools/tech-safety-tool/callout.tsx`, `print-button.tsx` (both are generic enough to reuse in the simplified quiz's result screen)
- Modify or delete: `lib/tools/tech-safety-tool-data.ts` - the device/consequence data this feeds is no longer needed by the quiz; a new, much smaller data file for the 6 questions + result copy replaces it

**Interfaces:**
- Produces: a new, smaller result type, e.g. `type QuizAnswer = { questionId: string; optionIndex: number }`, `type QuizResult = { headline: string; body: string; recommendedDeepDiveSlug: string }` - exact question/option/result copy is Bobby's content to supply; this task's job is the mechanism (6-question flow, step tracker, result screen linking to a Deep Dive), using placeholder copy drawn from the wireframe's own example question/result text until Bobby supplies the real 6 questions.

- [ ] **Step 1: Grep for every importer of the 7 components slated for deletion**, across `app/`, `components/`, and `lib/tools/` - confirm none of `/tools` (index page), `/dashboard/adhd`, or any Deep Dive page imports them before deleting. If any of them are imported elsewhere, keep that file and only remove its usage from the guide component.

Run: `grep -rln "device-picker-grid\|device-panel\|parent-phone-picker\|wifi-panel\|workarounds-list\|consequence-framework\|checklist-section" app components lib`

- [ ] **Step 2: Rewrite `TechSafetyToolGuide`** as a 6-question radio-button quiz with a step tracker (reuse the wireframe's 4-dot-style tracker concept, scaled to 6 steps), one question per screen or one scroll-through list (pick scroll-through - simpler, no client routing needed, matches "Question 2 of 6" wireframe label rendered as a running counter instead of hard client-side pagination, unless Bobby's placeholder copy implies otherwise) - on the last question, show the wireframe's result screen (headline + body + a recommended Deep Dive link card + "Book a free call" CTA), reusing the existing `callout.tsx` style for the black "when to get more help"-style box if applicable.
- [ ] **Step 3: Update `app/(app)/tech-safety/page.tsx`'s hero copy** to the wireframe's "Is your kid's screen time actually a problem? / A 5-minute interactive assessment" framing, dropping the current "11 device types covered" / "Print & hand out" feature-list line (those features no longer exist in the trimmed tool).
- [ ] **Step 4: Delete the 7 components confirmed dead in Step 1**, and delete or drastically shrink `lib/tools/tech-safety-tool-data.ts` to just the quiz's question/option/result data.
- [ ] **Step 5: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 6: Manual check** - load `/tech-safety`, step through all 6 questions, confirm the result screen renders and its Deep Dive link works, confirm the homepage Start Here tile and the homepage Tech Safety teaser section still link to `/tech-safety` correctly (no broken deep link into a now-deleted device-picker anchor).
- [ ] **Step 7: Commit**

```bash
git add "app/(app)/tech-safety/page.tsx" components/marketing/tools/tech-safety-tool lib/tools/tech-safety-tool-data.ts
git commit -m "Trim Tech Safety tool to wireframe's 6-question quiz scope"
```

---

## Phase 5 - ADHD stub fix (execute first in practice; see Phase ordering note above)

### Task 12: Remove the ADHD page entirely for now (unconditional 404, not CMS-status-dependent)

**Update (2026-12-23): Bobby decided to remove this entirely for now, not just gate it on CMS publish status** - the fix below is changed from a conditional 404 to an unconditional one, so the page is pulled regardless of what the Strapi "adhd" entry's status is, until he deliberately re-enables it later.

**Investigation finding (already confirmed during planning, repeated here so the task is self-contained):**
This branch (`migrate/payload-to-strapi`, 51 commits ahead of `main`) already replaced the Payload-era ADHD mechanism with a Strapi-backed one in `app/(app)/docs/adhd/page.tsx`: it calls `getDeepDive("adhd")` from `lib/deep-dives-reader.ts`, which filters `status: "published"` and returns `null` on a draft/missing entry (never throws for that case - it only throws/returns `null` via `logStrapiError` on an actual fetch error). The page's current logic is:
```
try { const doc = await getDeepDive("adhd"); if (doc) { ...assign... } } catch { notFound(); }
```
Because `getDeepDive` returns `null` rather than throwing when the entry is unpublished or has no body, the `if (doc)` branch is simply skipped and the function falls through to rendering the page shell with a hardcoded fallback paragraph: "ADHD deep dive content is being migrated. Check back soon." - this is the exact stub text seen live. `main` (the currently-deployed branch per CLAUDE.md's "Hosting: Vercel (watches `main`)") has an older, pre-Strapi version of this same file that hardcodes the identical stub text unconditionally - so the stub is live in production regardless of which branch's mechanism is examined.
Separately, `app/(app)/docs/page.tsx` (the index) already excludes unpublished entries automatically, since it queries `status: "published"` - so once the entry is unpublished, the index already stops listing it with no code change needed there. The gap is only direct navigation to `/docs/adhd` by URL, which currently still renders the stub shell instead of 404ing.

**Files:**
- Modify: `app/(app)/docs/adhd/page.tsx` (this branch's version; this task's branch is `migrate/payload-to-strapi`, so this is the only file this task touches - no change needed on `main` from this task, since merging this branch forward will carry the fix)

**Interfaces:**
- Consumes: `getDeepDive(slug: string): Promise<DeepDiveEntry | null>` (existing, unchanged).

- [ ] **Step 1: Make `/docs/adhd` call `notFound()` unconditionally at the top of the function**, before the `getDeepDive("adhd")` call - do not call `getDeepDive` at all. Delete the fallback-paragraph JSX branch and the now-unused doc-fetch logic entirely. This is a deliberate full pull, not a status check: the route 404s no matter what the Strapi "adhd" entry's publish status is, so a future accidental publish in Strapi cannot bring the broken page back. Re-enabling ADHD later is a separate, explicit task (restore the fetch logic from git history), not something this task should leave half-wired.
- [ ] **Step 2: Grep the codebase for any other direct link to `/docs/adhd`** (nav, footer, sitemap, internal cross-links from other deep dives or pain points) and remove/redirect each one found, since the index page already excludes unpublished entries automatically and needs no change itself - this step only catches hardcoded links elsewhere, not the index.
- [ ] **Step 3: Run build/lint/typecheck**

Run: `npm run build && npm run lint && npx tsc --noEmit`

- [ ] **Step 4: Manual check** - with the Strapi "adhd" `deep-dives` entry left unpublished (its current real state), load `/docs/adhd` directly and confirm it now 404s instead of showing the migrating-stub text; confirm `/docs` does not list an ADHD card.
- [ ] **Step 5: Operator action (not code - flag to Bobby, do not perform without his go-ahead):** in the Strapi admin, confirm the "adhd" `deep-dives` entry's publish state matches "unpublished/draft" so this guard actually takes effect; if it's currently published with an empty `body`, either unpublish it or populate `body` before this fix changes visitor-facing behavior. This is a one-click CMS action, not a code change, and is the only step in this task that touches content rather than code.
- [ ] **Step 6: Commit**

```bash
git add "app/(app)/docs/adhd/page.tsx"
git commit -m "404 the ADHD deep dive instead of showing the migrating-content stub"
```

---

## Phase 6 - CLAUDE.md Site Map reconciliation (execute last, after every route above has landed or been explicitly deferred)

### Task 13: Reconcile CLAUDE.md's Site Map and related sections

**Files:**
- Modify: `CLAUDE.md`

- [ ] **Step 1: Update the "Public Routes" table** to add: `/docs/[slug]/quick-guide` (from Task 9, status "Live" once merged), `/notes` and `/notes/[slug]` (from Task 10, status "Live" once merged, replacing any "no blog route exists" note if one exists elsewhere in the file). Update `/docs/adhd`'s status from "Live - ... 8 interactive components" to reflect Task 12's outcome: "Pulled - unpublished in Strapi pending content; direct navigation 404s" (adjust wording to match whatever Task 12's actual merged state is at reconciliation time - if Bobby has since republished it with real content, this row should instead read "Live" again; check the live Strapi entry's status before writing this row, don't assume).
- [ ] **Step 2: Update `/tech-safety`'s row** to drop any device-count/feature language made stale by Task 11's trim (e.g. remove "11 device types covered" if quoted anywhere in CLAUDE.md's prose, not just the page itself) and describe it as the wireframe-scoped 6-question assessment.
- [ ] **Step 3: Check for and correct any remaining Payload-era references** left over from the in-progress Strapi migration elsewhere in the file (the file already has some Strapi-aware sections, e.g. around `/docs/[slug]`'s description - this step is a full-file pass, not limited to the Site Map section, per the file's own rule to "reconcile the whole file" rather than append contradictory sections). Specifically check the "CMS / Admin / Internal" table's `/admin` row and the "Payload CMS" section further down for accuracy against this branch's actual Strapi setup.
- [ ] **Step 4: Add a one-line FAQ note** recording Bobby's call from this plan's audit: no dedicated `/faq` route was built - the homepage `#faq` anchor section is the single source, restyled to the wireframe's content/tone as a lower-priority follow-up (not part of this plan's phases; flag as an open item at the bottom of the file if the homepage FAQ section itself hasn't been restyled by the time this task runs).
- [ ] **Step 5: Manual check** - re-read the whole "Site Map" section plus any section touched in Step 3 against the actual repo state (grep for route folders under `app/(app)/` to confirm the table lists every live route and no dead ones).
- [ ] **Step 6: Commit**

```bash
git add CLAUDE.md
git commit -m "Reconcile CLAUDE.md Site Map with the completed redesign"
```

---

## Left to the builder / open questions for Bobby (not resolved by this plan)

- **FAQ page:** no dedicated `/faq` route is built by this plan (see Task 13 Step 4) - the homepage `#faq` section stays the only FAQ surface, restyled per `FAQ.dc.html` as a lower-priority follow-up if Bobby wants the content/tone refreshed (categories, crisis-line callout, etc.) but not promoted to its own route unless he says otherwise.
- **`/docs` router fallback box** (Task 8, Step 2): the Situation Router plan doesn't currently name this route as an insertion point; if Bobby wants the router widget on Guides Index too, that's a one-task addition to the router plan, not this one.
- **Blog route name** (Task 10): built at `/notes` to match the wireframe's own "Notes from the practice" UI copy; rename to `/blog` is a one-line change if Bobby prefers that instead.
- **Tech Safety quiz copy** (Task 11): the mechanism (6-question flow, result screen) is built; the actual 6 questions/options/result copy is Bobby's content to supply - placeholder copy from the wireframe ships until he does.
- **Quick Guide "Download PDF" button** (Task 9, Step 3): stubbed/disabled until a PDF pipeline is confirmed for Quick Guides specifically (the existing one is Long-Guide-only).
