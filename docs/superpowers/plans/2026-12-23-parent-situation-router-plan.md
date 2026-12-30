# Parent Situation Router Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Parent Situation Router — a free-text intake box that runs a safety check first, then routes a parent through at most one questionnaire step to one of three terminal outcomes (reach out to a professional, guide content with a Long/Short format choice, or schedule a call with Bobby) — and wire its primary entry point into the Homepage and secondary fallback entries into the Pain Points and Guides index pages.

**Architecture:** Approach C (hybrid) from the design doc. The model (Claude via Anthropic API) only ever (1) selects and lightly rewords a sentence from a fixed, human-reviewed glossary, (2) selects 3 questions from a fixed, human-reviewed question bank, and (3) classifies crisis risk + the eventual outcome. It never writes free content. All destination content is existing, already-published Pain Points/Long Guides/Short Guides. No free text — initial description or questionnaire answers — is stored, logged, or persisted anywhere, in this app or at the model provider. The safety checkbox gate is a UI-level confirmation ritual, not a security boundary — it withholds rendering of the already-returned classification until the parent checks it, except for the safety-check-failed outcome, which renders immediately and bypasses the gate entirely.

**Tech Stack:** Next.js 16 App Router (existing), new dependency `@anthropic-ai/sdk`, existing `lib/rate-limit.ts` in-memory limiter, existing shadcn/ui components, existing `lib/pain-points-reader.ts` for Pain Point lookups, and new Strapi readers for Long Guide / Short Guide lookups (see Task 2 — `lib/deep-dives-reader.ts` no longer exists; Deep Dive was split into these two collection types).

**Spec:** `docs/superpowers/specs/2026-12-23-parent-situation-router-design.md`

## Global Constraints

- Zero retention: neither the initial free text nor the questionnaire answers are ever written to a database, a log line, an analytics event, or any persisted file, in this app or at the model provider. **Correction (2026-12-30):** there is no per-request field that disables retention or training on the Anthropic API — Zero Data Retention (ZDR) is an org-level arrangement configured through Anthropic sales/Console, not a `messages.create` option. Anthropic's default policy already doesn't train on API data without express permission and doesn't retain conversation content, except for a short list of "Covered Models" (Claude Fable 5.x, Claude Mythos 5.x, Claude Opus 5.6) that require 30-day retention absent org-level ZDR. Satisfy this constraint by pinning the model to a non-Covered model (Sonnet, matching the rest of the site) and documenting that the zero-retention guarantee rests on Anthropic's stated default policy for that model, not a request parameter. Nothing may log the raw request body of either call, regardless.
- The model never generates parent-facing prose beyond (a) selecting + lightly rewording one fixed glossary entry's `whyText`, and (b) selecting 3 question IDs from the fixed question bank. All other copy (safety messages, disclaimers, CTAs) is static and human-written.
- The safety check runs first, on every single submission, with no exceptions, and its result overrides every other branch.
- The safety checkbox gate renders on every submission that passed the automatic safety layer, with no exceptions, before any outcome (direct guide content, questionnaire, schedule-a-call) is shown.
- All destination links point to existing Pain Point, Long Guide, or Short Guide slugs already in Strapi — never a generated page.
- When a glossary entry's destination is a Guide topic with only a Long Guide published (no matching Short Guide yet), show only the Long Guide link — no empty or broken toggle.
- Schedule-a-call outcome links to `CAL_COM_INTRO_CALL_URL` from `lib/links.ts`.
- New dependency `@anthropic-ai/sdk` requires Bobby's approval per CLAUDE.md's "no new dependencies without approval" rule — flag this explicitly before Task 1's commit lands.
- `ANTHROPIC_API_KEY` is BLOCKED-ON-BOBBY (he provisions it at testing time per the design doc) — both routes must fail closed (return a static "try again later" state, never a crash or an unhandled 500) when the key is absent.
- Tone in every static string is hedged ("it could be," "it sounds like") per the design doc, except the acute-danger escalation line within the safety-check-failed outcome, which is deliberately blunt — never definitive or diagnostic elsewhere.

## Review Focus

- A submission containing self-harm or harm-to-others language, worded obliquely (not a clean keyword match), must still fail the safety check — test with at least one indirect phrasing, not just an obvious one.
- A submission classified as acute/imminent danger must show both the professional-referral message and the 911/988 escalation line; a submission classified as general (non-acute) risk must show only the professional-referral message, not the 911/988 line.
- A parent who closes the tab or never checks the safety checkbox must never have seen the direct outcome, questionnaire, resolved guide content, or schedule-a-call content — test that the DOM/response for the gated state contains none of that content until the checkbox is checked.
- Either Anthropic API call failing or timing out (key missing, network error, malformed response) must degrade to a static fallback message, not a 500 or a broken UI state — test both a missing-key case and a simulated API error, for both the initial classification and the post-questionnaire classification.
- A submission that matches no glossary entry well must still resolve to one of the three defined terminal outcomes, never an empty or undefined state — both the initial and the post-questionnaire model output must be validated against the known glossary ID set, the known question bank ID set, and the known outcome enum before use, with a safe default (questionnaire with a generic why, then schedule-a-call if the second call also fails validation) when validation fails.
- A glossary entry whose destination is a Guide topic with no Short Guide published yet must render only the Long Guide link, with no visible toggle or broken link to a missing Short Guide.
- Two rapid submissions from the same client must be rate-limited on both the initial and the follow-up endpoint, without blocking a single legitimate submit-then-answer-questionnaire sequence — test the limiter's window and max against a quick burst and confirm the 429 response doesn't leak any free text back in its body.

---

### Task 1: Dependency, env wiring, and zero-retention client wrapper

**Files:**
- Modify: `package.json` (add `@anthropic-ai/sdk`)
- Modify: `.env.example` (add `ANTHROPIC_API_KEY` with a comment noting it's BLOCKED-ON-BOBBY and the zero-retention requirement)
- Create: `lib/situation-router/client.ts`

**Interfaces:**
- Produces: `getAnthropicClient(): Anthropic | null` — returns `null` when `ANTHROPIC_API_KEY` is unset (callers must handle this, never throw); otherwise returns a configured `Anthropic` client instance.
- Produces: `SITUATION_ROUTER_MODEL` — the pinned model identifier (a current non-Covered model, i.e. a Sonnet model, not Fable/Mythos/Opus 5.6) for later tasks to pass to every `messages.create` call (both the initial and the follow-up classification). **No `MODEL_NO_RETENTION_OPTIONS` constant** — there is no such per-request option (see the corrected Global Constraint above); do not invent one.

- [ ] **Step 1: Add the dependency**

Run `npm install @anthropic-ai/sdk` in the repo root.

- [ ] **Step 2: Add `ANTHROPIC_API_KEY` to `.env.example`**

Add a line with a comment: `# Anthropic API key for the Parent Situation Router. BLOCKED-ON-BOBBY: provision at testing time. Zero-retention here rests on Anthropic's default policy for a non-Covered model (Sonnet), not a request-level option — see lib/situation-router/client.ts.`

- [ ] **Step 3: Write `lib/situation-router/client.ts`**

Export `getAnthropicClient()` returning `null` on a missing key (log once with a `[situation-router]` prefix, never throw) and a configured client otherwise. Export `SITUATION_ROUTER_MODEL` pinned to a current non-Covered Sonnet model, with a code comment explaining why (no per-request retention option exists; this constraint is satisfied by model choice + Anthropic's default policy, documented here rather than enforced by a request parameter).

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json .env.example lib/situation-router/client.ts
git commit -m "Add Anthropic SDK dependency and zero-retention client wrapper for the Situation Router"
```

---

### Task 2: Strapi destination readers, the "why" glossary, and the question bank

**Files:**
- Create: `lib/situation-router/destinations.ts`
- Create: `lib/situation-router/glossary.ts`
- Create: `lib/situation-router/glossary.test.ts`
- Create: `lib/situation-router/question-bank.ts`
- Create: `lib/situation-router/question-bank.test.ts`

**Interfaces:**
- Consumes: `getAllPainPoints()`, `getAllAwarenessModules()` from `lib/pain-points-reader.ts` (for valid Pain Point destination slugs); Strapi's `long-guide` and `short-guide` collections via this branch's existing Strapi client pattern (`lib/strapi-client.ts`) — there is no `lib/deep-dives-reader.ts` in this schema; Deep Dive was split into these two collection types.
- Produces (`destinations.ts`): `async function resolveGuideDestination(slug: string): Promise<{ longGuide: { slug, title } | null; shortGuide: { slug, title } | null }>` — looks up a Long Guide by slug, and separately looks up whether a Short Guide exists for it via the Short Guide schema's `longGuide` relation field (Short Guide has its own independent slug; it is not assumed to share the Long Guide's slug). Returns `null` for either side that doesn't exist, so callers can render a single-format outcome instead of a broken toggle.
- Produces (`glossary.ts`): `GlossaryEntry = { id: string; whyText: string; destinationType: "pain-point" | "guide"; destinationSlug: string }` (no per-entry questions — see question-bank.ts) and `export const GLOSSARY: GlossaryEntry[]`, plus `export const GLOSSARY_IDS: Set<string>` (derived) for later validation. For `destinationType: "guide"`, `destinationSlug` is the Long Guide's slug (resolved to both formats at request time via `resolveGuideDestination`).
- Produces (`question-bank.ts`): `QuestionBankEntry = { id: string; text: string; tags: string[] }` and `export const QUESTION_BANK: QuestionBankEntry[]`, plus `export const QUESTION_BANK_IDS: Set<string>` (derived). `tags` let the classifier filter to relevant questions per situation (e.g. by pillar, or by situation theme) before picking 3.

- [ ] **Step 1: Confirm the Long Guide / Short Guide slug set**

Before authoring the glossary, list the real slugs: the 20 Long Guide slugs already live in Strapi (from the recent upload), and cross-reference them against the existing Pain Point table's "Deep-dive link" column in CLAUDE.md, which still names the old Deep Dive slugs (e.g. `de-escalation-crisis-planning` vs. the new `de-escalation`). Flag every mismatch to Bobby rather than guessing a mapping — this reconciliation is a prerequisite for `destinations.ts` and the glossary to link correctly, and likely affects the live Pain Point pages too, not just this feature.

- [ ] **Step 2: Write `destinations.ts`**

Implement `resolveGuideDestination`. Add a focused test or manual check confirming it returns `shortGuide: null` for every current slug (no Short Guides are published yet) and a populated `longGuide` for each of the 20 known slugs.

- [ ] **Step 3: Author the question bank**

Write `QUESTION_BANK` as a shared pool of self-reflective questions that probe the parent's own responses and patterns (what they do when they find out, what's already been tried, how they've responded in the past), not only the child's behavior, per the design doc. Tag each for relevance (by pillar and/or theme) so the classifier can filter before picking 3. Aim for enough variety that most situations have at least 3-5 relevant candidates to choose from, not just exactly 3.

- [ ] **Step 4: Write a test validating the question bank**

`question-bank.test.ts` asserts: every entry has a non-empty `text` and at least one tag, every `id` is unique, and no entry contains first-person-singular clinical certainty language (a simple regex ban-list check — not an exhaustive NLP check).

- [ ] **Step 5: Author the glossary content**

Write one `GlossaryEntry` per existing Pain Point slug (10) and one per Long Guide topic (the 20 already live, reconciled per Step 1). Each `whyText` is a hedged, one-to-two-sentence framing in the site's peer tone ("it could be...", "it sounds like..."), human-reviewable before launch.

**Research addendum (2026-12-29 synthesis):** For every topic whose source research bible has a numbered safety/red-flags section, explicitly check that section as a forced step when drafting the entry's `whyText` - not just whichever section reads best for the "why" framing. A glossary entry that reads well but skipped the bible's own red-flags section for that topic is a quiet gap the design's safety check does not catch (that check runs on the parent's free text, not on whether the glossary entry itself reflects known risk factors for the topic).

- [ ] **Step 6: Write a test validating every glossary entry**

`glossary.test.ts` asserts: every Pain Point `destinationSlug` exists in the real Pain Points data (import and check against the actual reader functions, not a hardcoded list, so it breaks if content is renamed), every Guide `destinationSlug` resolves via `resolveGuideDestination` to at least a Long Guide, and every `whyText` contains no first-person-singular clinical certainty language (same ban-list approach as the question bank test).

- [ ] **Step 7: Run both tests**

Run: `npx vitest run lib/situation-router/glossary.test.ts lib/situation-router/question-bank.test.ts` (or the project's existing test runner — confirm the command from `package.json`'s `scripts` before running)
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add lib/situation-router/destinations.ts lib/situation-router/glossary.ts lib/situation-router/glossary.test.ts lib/situation-router/question-bank.ts lib/situation-router/question-bank.test.ts
git commit -m "Add Situation Router Strapi destination resolver, why-glossary, and question bank"
```

**Recurring step, not one-time (2026-12-29 synthesis):** the glossary and question bank are not "done once shipped." Re-run `glossary.test.ts` and `question-bank.test.ts`, and do a manual pass over affected `whyText` entries, whenever either of these change: (a) Short Guides get authored for a topic that currently resolves Long-Guide-only (check whether the Long-Guide-only framing still reads right next to a new Short Guide option), or (b) the Deep Dive/Long Guide slug reconciliation from Step 1 changes. Treat this as standing maintenance on this feature, not a closed task.

---

### Task 3: Classification functions (initial + post-questionnaire)

**Files:**
- Create: `lib/situation-router/classify.ts`
- Create: `lib/situation-router/classify.test.ts`

**Interfaces:**
- Consumes: `getAnthropicClient()`, `MODEL_NO_RETENTION_OPTIONS` (Task 1), `GLOSSARY`, `GLOSSARY_IDS`, `QUESTION_BANK`, `QUESTION_BANK_IDS` (Task 2).
- Produces: `type InitialDecision = { hardStop: boolean; acuteDanger: boolean; route: "direct" | "questionnaire" | null; glossaryEntryId: string | null; reworded: string | null; questionIds: [string, string, string] | null }` and `async function classifyInitial(freeText: string): Promise<InitialDecision>` — never throws; on any API failure, missing key, or a response that fails schema/ID validation, returns the safe default `{ hardStop: false, acuteDanger: false, route: "questionnaire", glossaryEntryId: <a generic fallback entry's id, added to the glossary for this purpose>, reworded: null, questionIds: <3 generic fallback question ids, added to the question bank for this purpose> }`.
- Produces: `type FollowupDecision = { outcome: "guide" | "bookACall"; glossaryEntryId: string | null; reworded: string | null }` and `async function classifyFollowup(freeText: string, initialGlossaryEntryId: string, answers: [string, string, string]): Promise<FollowupDecision>` — never throws; on any failure or invalid `glossaryEntryId`, returns `{ outcome: "guide", glossaryEntryId: initialGlossaryEntryId, reworded: null }` (fall back to the original pick rather than losing the parent's progress).

- [ ] **Step 1: Write the failing tests**

```ts
test("classifyInitial returns hardStop true, acuteDanger true, and no route for an oblique imminent-danger phrasing", async () => { ... });
test("classifyInitial returns hardStop true, acuteDanger false for general (non-acute) risk language", async () => { ... });
test("classifyInitial falls back to the safe default when the API key is absent", async () => { ... });
test("classifyInitial falls back to the safe default when the model returns an unknown glossaryEntryId or questionId", async () => { ... });
test("classifyInitial returns route: direct and a valid glossaryEntryId for a clear, simple input", async () => { ... });
test("classifyFollowup returns outcome: guide for a questionnaire answer set that resolves cleanly", async () => { ... });
test("classifyFollowup returns outcome: bookACall for answers describing a chronic/escalating pattern", async () => { ... });
test("classifyFollowup falls back to the original glossaryEntryId when the API fails or returns an invalid id", async () => { ... });
```
Mock the Anthropic client for all but a manual/optional live-key test; do not call the real API in CI.

- [ ] **Step 2: Run tests to verify they fail**

Run the project's test command against `classify.test.ts`.
Expected: FAIL (functions not implemented)

- [ ] **Step 3: Implement `classifyInitial`**

Build the model call as structured tool-use (a single tool with a strict JSON schema matching `InitialDecision`'s shape, with `glossaryEntryId` and each of the 3 `questionIds` constrained to the known `GLOSSARY_IDS`/`QUESTION_BANK_IDS` enums, so the model cannot return an unknown entry). System prompt instructs: classify crisis risk first, distinguishing acute/imminent danger from general risk language; if either is present, set `hardStop: true` (and `acuteDanger` accordingly) and leave `route`/`glossaryEntryId`/`questionIds` null; otherwise pick the single best-matching glossary entry by `id` and lightly reword its `whyText` to the parent's own phrasing (never invent new claims), choose `route` per the design doc's defaults (direct only for unambiguous simple input; questionnaire otherwise), and when routing to the questionnaire, select the 3 most relevant question IDs from the tagged question bank. Validate the tool-use result against `GLOSSARY_IDS`/`QUESTION_BANK_IDS` and the route enum before returning it; any invalid or missing field triggers the safe default. Spread `MODEL_NO_RETENTION_OPTIONS` into the `messages.create` call. Never include the free text in any `console.log`/`console.error` call — log only the outcome shape and a request ID.

- [ ] **Step 4: Implement `classifyFollowup`**

Same structured tool-use approach: the model receives the original free text, the initially-picked glossary entry's `whyText`, and the 3 question/answer pairs, and returns `outcome` (guide vs. bookACall) plus (if guide) possibly a different, better-matching `glossaryEntryId` now that more is known, with its own reworded `whyText`. System prompt instructs: resolve to `guide` whenever the situation now maps clearly to existing content; resolve to `bookACall` when the answers describe a chronic, escalating, or complex pattern outside what any existing guide can responsibly address. Validate `glossaryEntryId` against `GLOSSARY_IDS` the same way. Spread `MODEL_NO_RETENTION_OPTIONS`. Never log either the free text or the answers — log only the outcome shape and a request ID.

- [ ] **Step 5: Run tests to verify they pass**

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add lib/situation-router/classify.ts lib/situation-router/classify.test.ts
git commit -m "Add Situation Router initial and post-questionnaire classification with crisis hard-stop"
```

---

### Task 4: API routes

**Files:**
- Create: `app/api/situation-router/route.ts`
- Create: `app/api/situation-router/route.test.ts`
- Create: `app/api/situation-router/resolve/route.ts`
- Create: `app/api/situation-router/resolve/route.test.ts`

**Interfaces:**
- Consumes: `classifyInitial`, `classifyFollowup` (Task 3), `GLOSSARY`, `resolveGuideDestination` (Task 2, to resolve `glossaryEntryId` to its fully-resolved destination before responding), `checkRateLimit` from `lib/rate-limit.ts`.
- Produces (`route.ts`, initial): `POST` handler returning `{ hardStop: boolean; acuteDanger: boolean; route: "direct" | "questionnaire" | null; why: string | null; destination: { type: "pain-point"; slug: string } | { type: "guide"; longGuide: { slug, title }; shortGuide: { slug, title } | null } | null; questions: { id: string; text: string }[] | null }` — fully resolved, no further glossary/Strapi lookup needed client-side. `destination` is only populated when `route === "direct"`.
- Produces (`resolve/route.ts`, follow-up): `POST` handler accepting `{ freeText: string; glossaryEntryId: string; answers: [string, string, string] }` and returning `{ outcome: "guide" | "bookACall"; why: string | null; destination: (same shape as above) | null }`.
- Produces (research addendum, 2026-12-29): both routes emit one structured log line per request, enum-shaped fields only, no free text: `{ route: "direct" | "questionnaire" | "hardStop", acuteDanger: boolean, glossaryEntryId: string | null, outcome: "guide" | "bookACall" | null }`. This does not touch the zero-retention constraint (no free text, no answers) and gives a real post-launch signal: whether `hardStop` fires more/less than expected, whether one glossary entry is picked disproportionately (a sign the glossary is too coarse), and whether `bookACall` under/over-triggers relative to the design's intent.

- [ ] **Step 1: Write the failing tests**

For `route.ts`: a 400 on missing/empty body text; a 429 (with no echoed free text in the body) after exceeding the rate limit; a 200 with `hardStop: true`, `acuteDanger` set correctly, and all other fields `null` for a mocked crisis classification; a 200 with a fully resolved `route: "direct"` response including `destination`; a 200 with `route: "questionnaire"` and 3 resolved `questions`.

For `resolve/route.ts`: a 400 on a missing/malformed body; a 429 on rate-limit exceeded; a 200 with `outcome: "guide"` and a fully resolved `destination`; a 200 with `outcome: "bookACall"` and `destination: null`.

- [ ] **Step 2: Run tests to verify they fail**

- [ ] **Step 3: Implement both routes**

Rate-limit both by client IP (reuse the pattern from an existing route such as `app/api/org-inquiry/route.ts` for header extraction) at a conservative window (e.g. 10 requests / 10 minutes per endpoint — this is a judgment call within what the design doc leaves to the builder; document the chosen numbers in a comment). Never log either request body. `route.ts` calls `classifyInitial`, then resolves `glossaryEntryId`/`questionIds` against `GLOSSARY`/`QUESTION_BANK` to build the final response shape; `resolve/route.ts` calls `classifyFollowup`, then resolves its `glossaryEntryId` the same way. Neither route returns a raw glossary/question-bank entry's internal fields the client doesn't need (e.g. `tags`). Emit the structured enum-only log line described above once per request in both routes.

- [ ] **Step 4: Run tests to verify they pass**

- [ ] **Step 5: Commit**

```bash
git add app/api/situation-router/route.ts app/api/situation-router/route.test.ts "app/api/situation-router/resolve/route.ts" "app/api/situation-router/resolve/route.test.ts"
git commit -m "Add Situation Router API routes (initial + post-questionnaire) with rate limiting and zero-logging of free text"
```

---

### Task 5: Situation Router widget component

**Files:**
- Create: `components/marketing/situation-router/situation-router-widget.tsx`
- Create: `components/marketing/situation-router/guide-format-toggle.tsx`
- Create: `components/marketing/situation-router/situation-router-widget.test.tsx` (or the project's existing component-test convention — confirm from an existing `components/marketing/**/*.test.tsx` if one exists, otherwise a manual verification step is acceptable for this task)

**Interfaces:**
- Consumes: `POST /api/situation-router`, `POST /api/situation-router/resolve` (Task 4), `CAL_COM_INTRO_CALL_URL` from `lib/links.ts`.
- Produces: `export default function SituationRouterWidget(props: { variant: "primary" | "fallback"; copy?: string }): JSX.Element` — `"primary"` renders the full entry box (textarea + placeholder + privacy/safety caption + submit button) matching the approved wireframe; `"fallback"` renders the compact fallback box, with `copy` letting the two index-page placements use different fallback text without branching inside the component.
- Produces: `export function GuideFormatToggle(props: { longGuide: { slug, title } | null; shortGuide: { slug, title } | null }): JSX.Element` — renders a two-way toggle/tabs when both exist, or a single link with no toggle when only one does.

- [ ] **Step 1: Build the component states**

Client component (`"use client"`). States: idle entry → loading → (if `hardStop`) the professional-referral message, rendered immediately, no gate, with the 911/988 line shown only when `acuteDanger` is true → (else) safety checkbox gate → on check, branch on `route`:
  - `direct`: reveal the resolved `why` + `GuideFormatToggle` (or a direct Pain Point link) immediately.
  - `questionnaire`: show the `why` + the 3 `questions`, each with a short free-text answer box, and a "Continue" button that POSTs to `/api/situation-router/resolve` with the original free text, the `glossaryEntryId`, and the 3 answers; on response, branch on `outcome`:
    - `guide`: reveal the (possibly re-picked) `why` + `GuideFormatToggle`/Pain Point link.
    - `bookACall`: show a short message and a button linking to `CAL_COM_INTRO_CALL_URL`.
  - Either API call failing (non-2xx or network error) shows a static "Something went wrong — try again, or book a free call" fallback with the schedule-a-call CTA.
Every outcome reached after the safety check passes (guide content, schedule-a-call, and the API-failure fallback) renders the standing disclaimer bar adapted from `claude/disclaimer-copy-drafts.md` ("This is peer support and parenting education, not therapy or medical treatment...") — reuse its exact wording rather than drafting new copy. The professional-referral state does not need this bar; it has its own standalone message.

- [ ] **Step 2: Verify the gate withholds content, and the format toggle degrades gracefully**

Manually (or via a component test if the convention exists) confirm: the rendered DOM contains no outcome text (`why`, destination link, questions) until the checkbox is checked, for a non-crisis response; the professional-referral message renders with no checkbox at all; `GuideFormatToggle` renders a single link with no visible toggle control when `shortGuide` is `null`.

- [ ] **Step 3: Commit**

```bash
git add components/marketing/situation-router/
git commit -m "Add the Situation Router widget component with the two-layer safety gate and Long/Short Guide toggle"
```

---

### Task 6: Wire the primary entry point into the Homepage

**Files:**
- Modify: `components/marketing/start-here.tsx`

**Interfaces:**
- Consumes: `SituationRouterWidget` (Task 5), variant `"primary"`.

- [ ] **Step 1: Add the widget ahead of the Common Pain Points list**

Per the approved design, place `<SituationRouterWidget variant="primary" />` as a new lead element in the Start Here section, ahead of/alongside the existing Row 1 grid (shortened intro copy, bordered entry box, "Or pick what's hardest right now" label before the existing card grid). Keep the existing Tech Safety Tool / Common Pain Points / Row 2 panels unchanged beneath it.

- [ ] **Step 2: Manual check**

Run the dev server, load `/`, and visually confirm the widget renders and its full flow (safety check → questionnaire or direct → guide content or schedule-a-call) works end to end with a test `ANTHROPIC_API_KEY`, or with the fallback states when no key is set.

- [ ] **Step 3: Commit**

```bash
git add components/marketing/start-here.tsx
git commit -m "Add the Situation Router as the primary Start Here entry point on the Homepage"
```

---

### Task 7: Wire the secondary fallback entries

**Files:**
- Modify: `app/(app)/common-pain-points/page.tsx`
- Modify: `app/(app)/docs/page.tsx`

**Interfaces:**
- Consumes: `SituationRouterWidget` (Task 5), variant `"fallback"`.

- [ ] **Step 1: Add the fallback box to the Pain Points index**

Add `<SituationRouterWidget variant="fallback" copy="Don't see it here? Tell us what's going on instead." />` to `app/(app)/common-pain-points/page.tsx`.

- [ ] **Step 2: Add the fallback box to the Guides index**

Add the same widget, with its `copy="Not sure which guide you need? Describe what's going on instead."` variant, to `app/(app)/docs/page.tsx`.

- [ ] **Step 3: Manual check**

Load `/common-pain-points` and `/docs`, confirm both fallback boxes render and submit correctly.

- [ ] **Step 4: Commit**

```bash
git add components/marketing/start-here.tsx "app/(app)/common-pain-points/page.tsx" "app/(app)/docs/page.tsx"
git commit -m "Add the Situation Router fallback entry to the Pain Points and Guides index pages"
```

---

### Task 8: End-to-end verification

**Files:** none created — verification only.

- [ ] **Step 1: Run the full build and type check**

```bash
npm run build
npm run lint
npx tsc --noEmit
```
All three must exit zero per CLAUDE.md's Build Rules.

- [ ] **Step 2: Run the full test suite**

Run the project's test command across `lib/situation-router/**` and `app/api/situation-router/**`.
Expected: PASS

- [ ] **Step 3: Manual crisis-path check**

With a real or mocked `ANTHROPIC_API_KEY`, submit an oblique self-harm phrasing on the live Homepage widget and confirm the professional-referral message appears immediately with no safety checkbox shown, and that the 911/988 line only appears for a phrasing the model should classify as acute/imminent.

- [ ] **Step 4: Manual questionnaire-to-outcome check**

Submit input ambiguous enough to route to the questionnaire, answer the 3 questions in a way that should resolve cleanly, and confirm guide content with the Long/Short toggle appears; separately, answer in a way that describes a chronic/escalating pattern and confirm the schedule-a-call outcome appears instead.

- [ ] **Step 5: Commit any fixes, then stop — do not merge**

This plan does not include a merge/PR step. Follow `superpowers:finishing-a-development-branch` once all tasks and verification are green, and confirm the target base branch with Bobby before merging (this work should branch from `migrate/payload-to-strapi` or from `main`, depending on which lands first — ask if unclear at that point).
