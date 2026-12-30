import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "./route.ts";

const realFetch = globalThis.fetch;
let anthropicToolInput: unknown = null;
let strapiResponses: Record<string, unknown> = {};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function mockFetch() {
  globalThis.fetch = (async (url: string) => {
    if (url.includes("api.anthropic.com")) {
      return jsonResponse({
        id: "msg_test",
        type: "message",
        role: "assistant",
        model: "claude-sonnet-5-6",
        content: [{ type: "tool_use", id: "toolu_test", name: "classify_initial", input: anthropicToolInput }],
        stop_reason: "tool_use",
        usage: { input_tokens: 1, output_tokens: 1 },
      });
    }
    if (url.includes("/api/long-guides")) return jsonResponse({ data: strapiResponses.longGuides ?? [] });
    if (url.includes("/api/short-guides")) return jsonResponse({ data: strapiResponses.shortGuides ?? [] });
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

// Each test uses its own IP: lib/rate-limit.ts's limiter is an in-memory
// module-level singleton with no test reset hook, so sharing an IP across
// tests (including the one that deliberately exhausts it) would poison
// later tests in this file.
let testIpCounter = 0;
function makeRequest(body: unknown, ip?: string): Request {
  testIpCounter += 1;
  return new Request("http://localhost/api/situation-router", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip ?? `10.0.0.${testIpCounter}` },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = "test-key";
  strapiResponses = {};
  anthropicToolInput = null;
  mockFetch();
});

afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.ANTHROPIC_API_KEY;
});

test("returns 400 on missing/empty body text", async () => {
  const res = await POST(makeRequest({ freeText: "" }));
  assert.equal(res.status, 400);
});

test("returns 429 after exceeding the rate limit, with no free text echoed", async () => {
  anthropicToolInput = {
    hardStop: false,
    acuteDanger: false,
    route: "questionnaire",
    glossaryEntryId: "general-fallback",
    reworded: null,
    questionIds: ["own-reaction", "what-tried", "goal"],
  };

  let lastRes: Response | null = null;
  for (let i = 0; i < 11; i++) {
    lastRes = await POST(makeRequest({ freeText: "a secret free text payload" }, "10.0.0.99"));
  }

  assert.equal(lastRes!.status, 429);
  const text = await lastRes!.text();
  assert.ok(!text.includes("secret free text payload"));
});

test("returns 200 with hardStop true and all other fields null for a crisis classification", async () => {
  anthropicToolInput = {
    hardStop: true,
    acuteDanger: true,
    route: null,
    glossaryEntryId: null,
    reworded: null,
    questionIds: null,
  };

  const res = await POST(makeRequest({ freeText: "something worrying" }));
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.deepEqual(json, {
    hardStop: true,
    acuteDanger: true,
    route: null,
    why: null,
    destination: null,
    questions: null,
    glossaryEntryId: null,
  });
});

test("returns 200 with a fully resolved route: direct response including destination", async () => {
  anthropicToolInput = {
    hardStop: false,
    acuteDanger: false,
    route: "direct",
    glossaryEntryId: "bedtime",
    reworded: "Bedtime might be a struggle layered on a real sleep issue.",
    questionIds: null,
  };

  const res = await POST(makeRequest({ freeText: "bedtime is a nightly battle" }));
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.equal(json.route, "direct");
  assert.equal(json.why, "Bedtime might be a struggle layered on a real sleep issue.");
  assert.deepEqual(json.destination, { type: "pain-point", slug: "bedtime" });
  assert.equal(json.questions, null);
  assert.equal(json.glossaryEntryId, "bedtime");
});

test("returns 200 with route: questionnaire and 3 resolved questions", async () => {
  anthropicToolInput = {
    hardStop: false,
    acuteDanger: false,
    route: "questionnaire",
    glossaryEntryId: "meltdowns",
    reworded: null,
    questionIds: ["own-reaction", "what-tried", "goal"],
  };

  const res = await POST(makeRequest({ freeText: "my kid melts down over everything" }));
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.equal(json.route, "questionnaire");
  assert.equal(json.destination, null);
  assert.equal(json.questions.length, 3);
  assert.deepEqual(
    json.questions.map((q: { id: string }) => q.id),
    ["own-reaction", "what-tried", "goal"],
  );
  assert.ok(json.questions.every((q: { text: string }) => typeof q.text === "string" && q.text.length > 0));
  assert.equal(json.glossaryEntryId, "meltdowns");
});
