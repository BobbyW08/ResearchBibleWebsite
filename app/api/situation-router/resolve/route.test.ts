import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "./route.ts";

const realFetch = globalThis.fetch;
let anthropicToolInput: unknown = null;
let anthropicNoToolCall = false;
let strapiResponses: Record<string, unknown> = {};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function mockFetch() {
  globalThis.fetch = (async (url: string) => {
    if (url.includes("api.anthropic.com")) {
      if (anthropicNoToolCall) {
        return jsonResponse({
          id: "msg_test",
          type: "message",
          role: "assistant",
          model: "claude-sonnet-5-6",
          content: [{ type: "text", text: "not sure" }],
          stop_reason: "end_turn",
          usage: { input_tokens: 1, output_tokens: 1 },
        });
      }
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

const VALID_QUESTION_IDS = ["own-reaction", "what-tried", "goal"];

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
  anthropicNoToolCall = false;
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

test("returns 400 when glossaryEntryId is not a known id (I3 regression guard)", async () => {
  const res = await POST(
    makeRequest({
      freeText: "something",
      glossaryEntryId: "not-a-real-id",
      questionIds: VALID_QUESTION_IDS,
      answers: ["a", "b", "c"],
    }),
  );
  assert.equal(res.status, 400);
});

test("never logs an invalid client-supplied glossaryEntryId (I3 regression guard)", async () => {
  const originalLog = console.log;
  const logs: string[] = [];
  console.log = (...args: unknown[]) => logs.push(args.map(String).join(" "));
  try {
    await POST(
      makeRequest({
        freeText: "something",
        glossaryEntryId: "SECRET-INJECTED-ID",
        questionIds: VALID_QUESTION_IDS,
        answers: ["a", "b", "c"],
      }),
    );
  } finally {
    console.log = originalLog;
  }
  assert.ok(!logs.some((log) => log.includes("SECRET-INJECTED-ID")));
});

test("returns 400 when answers exceed the length cap (M1 regression guard)", async () => {
  const res = await POST(
    makeRequest({
      freeText: "something",
      glossaryEntryId: "meltdowns",
      questionIds: VALID_QUESTION_IDS,
      answers: ["a".repeat(2001), "b", "c"],
    }),
  );
  assert.equal(res.status, 400);
});

test("returns 429 on rate limit exceeded", async () => {
  anthropicToolInput = { hardStop: false, acuteDanger: false, outcome: "guide", glossaryEntryId: "meltdowns", reworded: null };

  let lastRes: Response | null = null;
  for (let i = 0; i < 11; i++) {
    lastRes = await POST(
      makeRequest(
        { freeText: "a secret payload", glossaryEntryId: "meltdowns", questionIds: VALID_QUESTION_IDS, answers: ["a", "b", "c"] },
        "10.0.1.99",
      ),
    );
  }

  assert.equal(lastRes!.status, 429);
  const text = await lastRes!.text();
  assert.ok(!text.includes("secret payload"));
});

test("returns 200 with status: unavailable when the model answers with no tool_use block", async () => {
  anthropicNoToolCall = true;

  const res = await POST(
    makeRequest({ freeText: "something", glossaryEntryId: "meltdowns", questionIds: VALID_QUESTION_IDS, answers: ["a", "b", "c"] }),
  );
  const json = await res.json();

  assert.deepEqual(json, { status: "unavailable" });
});

test("returns 200 with hardStop true when a crisis is disclosed only in the follow-up answers (C3 regression guard)", async () => {
  anthropicToolInput = { hardStop: true, acuteDanger: true, outcome: null, glossaryEntryId: null, reworded: null };

  const res = await POST(
    makeRequest({
      freeText: "my kid won't do homework",
      glossaryEntryId: "homework",
      questionIds: VALID_QUESTION_IDS,
      answers: ["frustrated", "nothing", "my son said he wants to end it all"],
    }),
  );
  const json = await res.json();

  assert.deepEqual(json, { status: "ok", hardStop: true, acuteDanger: true });
});

test("returns 200 with outcome: guide and a fully resolved destination", async () => {
  anthropicToolInput = {
    hardStop: false,
    acuteDanger: false,
    outcome: "guide",
    glossaryEntryId: "bedtime",
    reworded: "Bedtime might be the right place to look.",
  };

  const res = await POST(
    makeRequest({ freeText: "bedtime battle", glossaryEntryId: "bedtime", questionIds: VALID_QUESTION_IDS, answers: ["a", "b", "c"] }),
  );
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.equal(json.status, "ok");
  assert.equal(json.hardStop, false);
  assert.equal(json.outcome, "guide");
  assert.equal(json.why, "Bedtime might be the right place to look.");
  assert.deepEqual(json.destination, { type: "pain-point", slug: "bedtime" });
});

test("returns 200 with outcome: bookACall and no destination field", async () => {
  anthropicToolInput = { hardStop: false, acuteDanger: false, outcome: "bookACall", glossaryEntryId: null, reworded: null };

  const res = await POST(
    makeRequest({
      freeText: "this has been going on for years",
      glossaryEntryId: "meltdowns",
      questionIds: VALID_QUESTION_IDS,
      answers: ["a", "b", "c"],
    }),
  );
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.deepEqual(json, { status: "ok", hardStop: false, outcome: "bookACall" });
});
