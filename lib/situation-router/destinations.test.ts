import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { resolveGuideDestination, resolveGlossaryDestination } from "./destinations.ts";
import type { GlossaryEntry } from "./glossary.ts";

const realFetch = globalThis.fetch;
let responses: Record<string, unknown> = {};

function mockFetch() {
  globalThis.fetch = (async (url: string) => {
    if (url.includes("/api/long-guides")) {
      return new Response(JSON.stringify(responses.longGuides ?? { data: [] }), { status: 200 });
    }
    if (url.includes("/api/short-guides")) {
      return new Response(JSON.stringify(responses.shortGuides ?? { data: [] }), { status: 200 });
    }
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

beforeEach(() => {
  responses = {};
  process.env.STRAPI_URL = "https://cms.example.com";
  process.env.STRAPI_API_TOKEN = "test-token";
  mockFetch();
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("resolveGuideDestination returns both formats when a Short Guide exists for the Long Guide", async () => {
  responses.longGuides = { data: [{ slug: "de-escalation", title: "De-Escalation" }] };
  responses.shortGuides = { data: [{ slug: "de-escalation", title: "De-Escalation (Quick)" }] };

  const result = await resolveGuideDestination("de-escalation");

  assert.deepEqual(result, {
    longGuide: { slug: "de-escalation", title: "De-Escalation" },
    shortGuide: { slug: "de-escalation", title: "De-Escalation (Quick)" },
  });
});

test("resolveGuideDestination returns shortGuide: null when no Short Guide exists for the topic", async () => {
  responses.longGuides = { data: [{ slug: "values", title: "Values" }] };
  responses.shortGuides = { data: [] };

  const result = await resolveGuideDestination("values");

  assert.deepEqual(result, {
    longGuide: { slug: "values", title: "Values" },
    shortGuide: null,
  });
});

test("resolveGuideDestination returns both null for an unknown slug", async () => {
  responses.longGuides = { data: [] };
  responses.shortGuides = { data: [] };

  const result = await resolveGuideDestination("not-a-real-topic");

  assert.deepEqual(result, { longGuide: null, shortGuide: null });
});

test("resolveGuideDestination returns both null, never throws, when Strapi is unreachable", async () => {
  globalThis.fetch = (async () => {
    throw new Error("network error");
  }) as typeof fetch;

  const result = await resolveGuideDestination("de-escalation");

  assert.deepEqual(result, { longGuide: null, shortGuide: null });
});

test("resolveGlossaryDestination returns a pain-point shape directly, with no Strapi lookup", async () => {
  const entry: GlossaryEntry = {
    id: "meltdowns",
    whyText: "x",
    destinationType: "pain-point",
    destinationSlug: "meltdowns",
  };

  const result = await resolveGlossaryDestination(entry);

  assert.deepEqual(result, { type: "pain-point", slug: "meltdowns" });
});

test("resolveGlossaryDestination resolves a guide entry to both formats when both exist", async () => {
  responses.longGuides = { data: [{ slug: "de-escalation", title: "De-Escalation" }] };
  responses.shortGuides = { data: [{ slug: "de-escalation", title: "De-Escalation (Quick)" }] };
  const entry: GlossaryEntry = {
    id: "de-escalation",
    whyText: "x",
    destinationType: "guide",
    destinationSlug: "de-escalation",
  };

  const result = await resolveGlossaryDestination(entry);

  assert.deepEqual(result, {
    type: "guide",
    longGuide: { slug: "de-escalation", title: "De-Escalation" },
    shortGuide: { slug: "de-escalation", title: "De-Escalation (Quick)" },
  });
});

test("resolveGlossaryDestination returns null for a guide entry whose Long Guide no longer resolves", async () => {
  responses.longGuides = { data: [] };
  responses.shortGuides = { data: [] };
  const entry: GlossaryEntry = {
    id: "ghost",
    whyText: "x",
    destinationType: "guide",
    destinationSlug: "ghost-topic",
  };

  const result = await resolveGlossaryDestination(entry);

  assert.equal(result, null);
});
