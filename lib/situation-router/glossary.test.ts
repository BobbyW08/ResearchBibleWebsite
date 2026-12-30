import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { GLOSSARY, GLOSSARY_IDS } from "./glossary.ts";
import { resolveGuideDestination } from "./destinations.ts";
import { getAllPainPoints } from "../pain-points-reader.ts";

// Same ban-list approach as question-bank.test.ts - a simple check, not
// exhaustive NLP.
const CLINICAL_CERTAINTY_PATTERNS = [
  /\bI diagnose\b/i,
  /\bI('m| am) (certain|sure|positive) (you|your (child|kid))\b/i,
  /\bthis (means|proves) (you|your (child|kid)) (has|have)\b/i,
  /\byou (definitely|certainly) have\b/i,
  /\byour (child|kid) (definitely|certainly) has\b/i,
];

// Mirrors the real Pain Points and Long/Short Guide slugs confirmed live in
// Strapi at authoring time (lib/pain-points-reader.ts, lib/long-guides-reader.ts,
// lib/short-guides-reader.ts all read the same collections through
// lib/strapi-client.ts). This mocked fixture only catches drift between the
// glossary and THIS snapshot, not live Strapi renames - see the Task 2 ledger
// ruling on glossary.test.ts for why a live-network test was not used.
const REAL_PAIN_POINT_SLUGS = [
  "aggression",
  "anxiety",
  "bedtime",
  "burnout",
  "homework",
  "meltdowns",
  "routines",
  "screens",
  "teen",
  "wontlisten",
];

const REAL_LONG_GUIDE_SLUGS = [
  "co-parenting",
  "communication",
  "connection-principles",
  "contribution-and-chores",
  "de-escalation",
  "family-dynamics",
  "friendship-social-coaching",
  "healthy-bodies-calm-homes",
  "high-risk-kids",
  "household-finance-money-skills",
  "mindsets",
  "modern-digital-social-world",
  "motivation",
  "parental-mental-health-substance-abuse",
  "parenting-styles",
  "principles-effective-discipline",
  "public-places-without-panic",
  "raising-resilient-kind-kids",
  "understanding-adhd",
  "values",
];

const realFetch = globalThis.fetch;

function mockStrapiFetch() {
  globalThis.fetch = (async (url: string) => {
    if (url.includes("/api/pain-points")) {
      const data = REAL_PAIN_POINT_SLUGS.map((slug) => ({ slug }));
      return new Response(JSON.stringify({ data }), { status: 200 });
    }
    if (url.includes("/api/awareness-modules")) {
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    }
    if (url.includes("/api/long-guides")) {
      const slugMatch = decodeURIComponent(url).match(/filters\[slug\]\[\$eq\]=([^&]+)/);
      const data =
        slugMatch && REAL_LONG_GUIDE_SLUGS.includes(slugMatch[1])
          ? [{ slug: slugMatch[1], title: slugMatch[1] }]
          : [];
      return new Response(JSON.stringify({ data }), { status: 200 });
    }
    if (url.includes("/api/short-guides")) {
      const slugMatch = decodeURIComponent(url).match(
        /filters\[longGuide\]\[slug\]\[\$eq\]=([^&]+)/,
      );
      const data =
        slugMatch && REAL_LONG_GUIDE_SLUGS.includes(slugMatch[1])
          ? [{ slug: slugMatch[1], title: slugMatch[1] }]
          : [];
      return new Response(JSON.stringify({ data }), { status: 200 });
    }
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

beforeEach(() => {
  process.env.STRAPI_URL = "https://cms.example.com";
  process.env.STRAPI_API_TOKEN = "test-token";
  mockStrapiFetch();
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("GLOSSARY_IDS matches the entries' ids, all unique", () => {
  const ids = GLOSSARY.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(GLOSSARY_IDS.has(id));
  assert.equal(GLOSSARY_IDS.size, GLOSSARY.length);
});

test("every pain-point glossary entry's destinationSlug exists in the real Pain Points data", async () => {
  const painPoints = await getAllPainPoints();
  const realSlugs = new Set(painPoints.map((p) => p.slug));
  const painPointEntries = GLOSSARY.filter((e) => e.destinationType === "pain-point");
  assert.ok(painPointEntries.length > 0);
  for (const entry of painPointEntries) {
    assert.ok(
      realSlugs.has(entry.destinationSlug),
      `${entry.id} points at unknown pain-point slug "${entry.destinationSlug}"`,
    );
  }
});

test("every guide glossary entry's destinationSlug resolves to at least a Long Guide", async () => {
  const guideEntries = GLOSSARY.filter((e) => e.destinationType === "guide");
  assert.ok(guideEntries.length > 0);
  for (const entry of guideEntries) {
    const resolved = await resolveGuideDestination(entry.destinationSlug);
    assert.ok(
      resolved.longGuide !== null,
      `${entry.id} points at a slug with no live Long Guide: "${entry.destinationSlug}"`,
    );
  }
});

test("no glossary whyText contains first-person-singular clinical certainty language", () => {
  for (const entry of GLOSSARY) {
    for (const pattern of CLINICAL_CERTAINTY_PATTERNS) {
      assert.ok(!pattern.test(entry.whyText), `${entry.id} matched ${pattern}: "${entry.whyText}"`);
    }
  }
});

test("every glossary entry covers exactly one Pain Point (10) plus one Long Guide topic (20), plus one generic fallback", () => {
  assert.equal(GLOSSARY.filter((e) => e.destinationType === "pain-point").length, 10);
  assert.equal(GLOSSARY.filter((e) => e.destinationType === "guide").length, 21);
  assert.ok(GLOSSARY_IDS.has("general-fallback"));
});
