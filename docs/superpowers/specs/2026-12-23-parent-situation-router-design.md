# Parent Situation Router — Design

**Status:** Approved concept, open questions resolved, ready for planning.

## Intent / Why

Today, a parent has to already know the right category word ("vaping,"
"screens," "defiance") to find the matching Pain Point or Guide. Most
parents arrive describing a situation, not a topic. This feature lets a
parent type a free-text description of what's happening and routes them
through a short funnel to one of three terminal outcomes: a referral to
reach out to a professional in their area (safety check failed), guide
content with a choice of format, or an invitation to schedule a direct
call with Bobby.

## Goals

- Accept a free-text description of a parenting situation and route the
  parent somewhere useful without requiring them to self-categorize.
- Run a safety check first, on every single submission, with no
  exceptions, overriding every other branch when it fails.
- Surface a likely underlying "why," in hedged, non-diagnostic language,
  not just a keyword-matched content link.
- Guarantee that no freely-generated advice text ever reaches a parent —
  only pre-approved content, pre-approved "why" framings, and pre-approved
  questions ever appear.
- Default to a short questionnaire in most cases — pulling 3 relevant
  questions from a shared, pre-written question bank that probes the
  parent's own responses and patterns, not only the child's behavior —
  before deciding the final outcome. Reserve the direct fast path for
  genuinely unambiguous, simple input.
- When a submission resolves to guide content, let the parent choose
  between the Long Guide ("what to do and why") and the Short Guide
  ("what to do") for that topic.
- Store, log, or share none of the free-text input — the initial
  description or the questionnaire answers — anywhere, ever, including
  with the model provider.

## Non-Goals

- Not an open-ended chatbot. One submitted situation produces one of
  three terminal outcomes (reach out to a professional, guide content,
  schedule a call) by way of at most one intermediate questionnaire step
  — never a back-and-forth conversation.
- Not a diagnostic tool. Never states certainty ("this is X"); only
  hedged possibility language ("it could be," "it sounds like").
- Not tied to accounts or persistent history at this stage. A parent may
  separately choose to save details to their own profile later — that is
  unrelated to this flow and is never implied or requested by it.
- Not a replacement for the existing Pain Point/Guide browsing
  experience — an additional entry point alongside it.
- Not a local-provider directory or lookup tool. The "reach out to a
  professional" outcome is a static, human-written message naming
  professional types (pediatrician, therapist, school counselor), not a
  real-time finder of local providers.

## Anti-Goals

Any of these would mean this feature failed even if it runs without
errors:

- Output that reads as a diagnosis or a definitive clinical claim.
- Free text — the initial description or any questionnaire answer —
  appearing in any database, log, or analytics event, in this app or at
  the model provider.
- A crisis disclosure being routed anywhere except the immediate,
  professional-referral hard-stop.
- Any sentence reaching a parent that wasn't pre-written and
  human-reviewed, however small or seemingly harmless.
- Results shown without the parent affirmatively passing the safety
  check first, even once.
- A parent landing on guide content for a topic where only a Long Guide
  (or only a Short Guide) exists and being shown a broken or empty
  toggle for the missing format.

## Constraints

- Zero retention of all free text — both the initial description and the
  questionnaire answers — beyond the single request/response cycle each
  is part of. The model provider must be configured for no
  retention/no training use of the request content, not just "our own
  database doesn't save it."
- All visible "why" framings come from a fixed, human-reviewed glossary
  derived from the research bibles (and the existing Long/Short Guide
  content, and other relevant research where applicable). The research
  bibles themselves are never queried live or exposed to a parent in
  whole or in part — they are practitioner-level documents, not
  parent-facing content, per the site's existing content policy.
- All questionnaire questions come from a fixed, human-reviewed shared
  question bank — the model selects 3 relevant ones per situation, it
  never writes a new question.
- All destination content (Pain Points, Long Guides, Short Guides) is
  existing, already-published, already-reviewed content. Nothing is
  generated per-request.
- Tone is hedged for the general case only: "it could be," "it sounds
  like," "I'd recommend starting with...," "you should have a
  conversation with your kid / doctor / therapist...." The acute-danger
  escalation line within the safety-check-failed outcome is the one
  deliberate exception — blunt, not hedged.
- Mirrors the site's existing peer-support-not-clinical positioning
  (CPRS, not a replacement for licensed care) already established in
  `claude/disclaimer-copy-drafts.md` and CLAUDE.md.

## Approaches Considered

**A. Classification-only.** The model never writes anything a parent
sees. It outputs a category, a safety flag, and a confidence score, and
the app selects from a fixed menu of pre-written outcomes. Safest
possible: structurally impossible for the model to say something
off-brand, since it never writes a sentence anyone reads. Trade-off: the
"why" framing can't be shaped to the parent's specific words, only picked
from a fixed set.

**B. Full grounded generation.** The model reads the free text, retrieves
from the research bibles, and writes its own synthesized response under a
system prompt restricting what it can say. Most personalized, but the
guardrail is a system prompt holding under real, messy, emotional input —
the weakest point in the whole design, and the one most likely to drift
over time without constant review.

**C. Hybrid (chosen).** The model's only generative acts are (1)
selecting and lightly rewording a short "why" framing sentence from a
fixed, pre-approved glossary, and (2) selecting 3 questions from a fixed,
pre-approved question bank. Everything after that — actual guidance — is
a link to existing vetted Pain Point/Long Guide/Short Guide content,
never generated. This keeps the safety guarantee of A for everything that
matters (the actual advice) while getting much of the personalization of
B for the two parts where it's valuable (naming the why in the parent's
own terms, and asking the most relevant follow-up questions).

## Decided

- **Architecture:** C, the hybrid above.
- **Model/provider:** Claude (Anthropic API). Bobby will provision the
  API key when the build reaches testing.
- **Seed library:** the research bibles, used only as the one-time,
  human-reviewed source for building the "why" glossary and the question
  bank — never queried live by this feature.
- **Glossary authorship:** Claude generates the glossary, synthesized
  from the full set of research bibles, the existing Long/Short Guide
  content, and other relevant research where applicable. This is its own
  build task, producing a document for Bobby's review before any of it
  goes live — nothing in the glossary reaches a parent unreviewed.
- **Question bank authorship:** same process as the glossary — Claude
  drafts it, Bobby reviews it, before anything goes live. Questions probe
  the parent's own responses and patterns (what they do when they find
  out, what's already been tried), not only the child's behavior, per the
  design's routing default.
- **Data policy:** zero retention anywhere, including at the model
  provider, for both the initial free text and any questionnaire answers.
  Unrelated to a parent's own choice to save details to a future
  account/profile.

### The flow

1. **Safety check (first, every submission, no exceptions).** Two
   layers, same as before:
   - **Automatic hard-stop:** if the free text itself describes
     self-injurious behavior or a stated desire to harm self or someone
     else, the check fails immediately.
   - **Mandatory acknowledgment gate:** regardless of what the automatic
     layer found, the parent must affirmatively confirm a safety
     checkbox ("I confirm this doesn't involve risk of harm to myself,
     my child, or someone else right now") before any other outcome is
     revealed. Checking it "fails" the safety check the same as the
     automatic layer finding risk; unchecking/declining to check also
     keeps the parent on this screen.
   - **On failure (either layer):** show the "reach out to a
     professional" outcome immediately, with no checkbox and no further
     branching:
     - A static, hedged message naming professional types to reach out
       to (e.g. a pediatrician, a therapist, the child's school
       counselor).
     - When the automatic layer specifically classified the input as
       acute/imminent danger (not just general risk), additionally show
       the existing blunt crisis line from `disclaimer-copy-drafts.md`:
       "This isn't a crisis service. If you or your child are in
       immediate danger, call 911 or the 988 Suicide and Crisis
       Lifeline." This line is deliberately blunt, not hedged, and is
       the only exception to the hedged-tone constraint above.
   - **On pass:** proceed to step 2.
2. **Routing decision.** The model classifies the input and either:
   - **Routes direct** (reserved for genuinely unambiguous, simple
     input): picks the single best-matching glossary entry, rewords its
     `whyText` to the parent's own phrasing, and proceeds straight to
     step 4 (guide content) — or
   - **Routes to the questionnaire** (the default/lean case): picks the
     best-matching glossary entry and its reworded `whyText`, and selects
     3 questions from the shared question bank relevant to the
     situation.
3. **Questionnaire (only on that route).** The parent sees the "why"
   framing and answers the 3 selected questions (free text, same
   zero-retention policy as the initial description). Those answers are
   sent back, together with the original free text and the picked
   glossary entry, for a second classification call that decides:
   - **Resolved → guide content** (step 4), possibly re-picking a better-
     matching glossary entry now that more is known, or
   - **Unresolved / chronic / escalating / outside what any existing
     guide can responsibly address → schedule a call with Bobby**
     (terminal outcome; this is also where "talk to an expert" lands —
     Bobby is the expert).
4. **Guide content (terminal outcome, reached via direct or via a
   resolved questionnaire).** Shows the "why" framing and the matched
   destination:
   - If the glossary entry's destination is a **Pain Point**, link
     straight to it — a Pain Point is a single triage page, so there is
     no format choice.
   - If the glossary entry's destination is a **Guide topic**, offer the
     parent a choice: the **Long Guide** ("what to do and why") or the
     **Short Guide** ("what to do"). If only one format currently exists
     for that topic (Short Guides are not yet authored as of this plan —
     see "What's Left to the Builder"), show only the one that exists
     and no toggle, rather than a broken second option.
5. **Schedule a call with Bobby (terminal outcome).** Reached only from
   an unresolved questionnaire. Links to the existing Cal.com
   `intro-call` URL, same as the rest of the site.
- **Standing disclaimer:** shown on every outcome reached after the
  safety check passes (guide content, schedule-a-call), using the same
  drafted line from `disclaimer-copy-drafts.md`, lightly adapted for this
  placement. The safety-check-failed outcome has its own standalone
  message and does not need this bar.
- **Placement:**
  - Primary: homepage Start Here section, as a new lead element
    alongside/ahead of the existing Pain Point list.
  - Secondary: a "didn't find it? describe what's going on instead"
    fallback on the Pain Points index and Guides index pages.
  - Not in scope for this build: a persistent/global entry point
    (header search, floating widget).

## What's Left to the Builder

- Exact UI copy for the input prompt, the safety checkbox gate, the
  placeholder text, the questionnaire question inputs, and all outcome
  states.
- Exact confidence-scoring mechanism and threshold tuning for the direct
  vs. questionnaire split, and for the resolved-guide vs.
  schedule-a-call split after the questionnaire.
- Rate limiting / abuse handling for both model-call endpoints (the site
  already has an in-memory sliding-window limiter in `lib/rate-limit.ts`
  that may be reusable).
- The book-a-call outcome's destination (expected to be the existing
  Cal.com intro-call link already used site-wide, unless told otherwise).
- **Short Guide content does not exist yet.** 20 Long Guides are live in
  Strapi as of this plan; Short Guide is an empty collection. Every
  glossary entry whose destination is a Guide topic will, for now,
  resolve to a Long-Guide-only outcome until matching Short Guides are
  authored and published. This is a separate, not-yet-scheduled content
  task, not part of this build.
- **Slug reconciliation between the old Deep Dive topic slugs (used in
  the existing Pain Point table's "Deep-dive link" column, e.g.
  `de-escalation-crisis-planning`) and the new Long Guide slugs (e.g.
  `de-escalation`) has not been done.** These were authored independently
  and don't all match. Resolving this is a prerequisite for the glossary
  (Task 2 of the implementation plan) to link Pain Points to the right
  Guide topic, and is likely worth fixing site-wide (the existing Pain
  Point → Deep Dive links are presumably already broken against the new
  Strapi schema), not just for this feature.
