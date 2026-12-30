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
        content: [{ type: "tool_use", id: "toolu_test", name: "classify_followup", input: anthropicToolInput }],
        stop_reason: "tool_use",
        usage: { input_tokens: 1, output_tokens: 1 },
      });
    }
    if (url.includes("/api/long-guides")) return jsonResponse({ data: strapiResponses.longGuides ?? [] });
    if (url.includes("/api/short-guides")) return jsonResponse({ data: strapiResponses.shortGuides ?? [] });
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

let testIpCounter = 0;
function makeRequest(body: unknown, ip?: string): Request {
  testIpCounter += 1;
  return new Request("http://localhost/api/situation-router/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip ?? `10.0.1.${testIpCounter}` },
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

test("returns 400 on a missing/malformed body", async () => {
  const res = await POST(makeRequest({ freeText: "something" }));
  assert.equal(res.status, 400);
});

test("returns 429 on rate limit exceeded", async () => {
  anthropicToolInput = { outcome: "guide", glossaryEntryId: "meltdowns", reworded: null };

  let lastRes: Response | null = null;
  for (let i = 0; i < 11; i++) {
    lastRes = await POST(
      makeRequest(
        { freeText: "a secret payload", glossaryEntryId: "meltdowns", answers: ["a", "b", "c"] },
        "10.0.1.99",
      ),
    );
  }

  assert.equal(lastRes!.status, 429);
  const text = await lastRes!.text();
  assert.ok(!text.includes("secret payload"));
});

test("returns 200 with outcome: guide and a fully resolved destination", async () => {
  anthropicToolInput = {
    outcome: "guide",
    glossaryEntryId: "bedtime",
    reworded: "Bedtime might be the right place to look.",
  };

  const res = await POST(
    makeRequest({ freeText: "bedtime battle", glossaryEntryId: "bedtime", answers: ["a", "b", "c"] }),
  );
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.equal(json.outcome, "guide");
  assert.equal(json.why, "Bedtime might be the right place to look.");
  assert.deepEqual(json.destination, { type: "pain-point", slug: "bedtime" });
});

test("returns 200 with outcome: bookACall and destination: null", async () => {
  anthropicToolInput = { outcome: "bookACall", glossaryEntryId: null, reworded: null };

  const res = await POST(
    makeRequest({ freeText: "this has been going on for years", glossaryEntryId: "meltdowns", answers: ["a", "b", "c"] }),
  );
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.equal(json.outcome, "bookACall");
  assert.equal(json.destination, null);
});
