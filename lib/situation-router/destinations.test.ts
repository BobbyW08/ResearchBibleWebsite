import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { resolveGuideDestination } from "./destinations.ts";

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
