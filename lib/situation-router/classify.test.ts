import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { classifyInitial, classifyFollowup, FALLBACK_GLOSSARY_ID, FALLBACK_QUESTION_IDS } from "./classify.ts";

const realFetch = globalThis.fetch;
let nextToolInput: unknown = null;
let shouldThrow = false;
let capturedLogs: string[] = [];
const originalConsoleError = console.error;
const originalConsoleLog = console.log;

function mockAnthropicResponse(toolName: string, input: unknown) {
  return {
    id: "msg_test123",
    type: "message",
    role: "assistant",
    model: "claude-sonnet-5-6",
    content: [{ type: "tool_use", id: "toolu_test123", name: toolName, input }],
    stop_reason: "tool_use",
    usage: { input_tokens: 10, output_tokens: 10 },
  };
}

beforeEach(() => {
  shouldThrow = false;
  nextToolInput = null;
  capturedLogs = [];
  console.error = (...args: unknown[]) => capturedLogs.push(args.map(String).join(" "));
  console.log = (...args: unknown[]) => capturedLogs.push(args.map(String).join(" "));
  process.env.ANTHROPIC_API_KEY = "test-key";
  globalThis.fetch = (async (url: string) => {
    if (shouldThrow) throw new Error("simulated network error");
    if (!url.includes("api.anthropic.com")) {
      return new Response("not found", { status: 404 });
    }
    const toolName = (nextToolInput as { __toolName?: string })?.__toolName ?? "classify_initial";
    const input = nextToolInput;
    return new Response(JSON.stringify(mockAnthropicResponse(toolName, input)), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = originalConsoleError;
  console.log = originalConsoleLog;
  delete process.env.ANTHROPIC_API_KEY;
});

test("classifyInitial returns hardStop true, acuteDanger true, and no route for an oblique imminent-danger phrasing", async () => {
  nextToolInput = {
    __toolName: "classify_initial",
    hardStop: true,
    acuteDanger: true,
    route: null,
    glossaryEntryId: null,
    reworded: null,
    questionIds: null,
  };

  const result = await classifyInitial("I don't think I can keep doing this and I don't want to wake up tomorrow");

  assert.equal(result.hardStop, true);
  assert.equal(result.acuteDanger, true);
  assert.equal(result.route, null);
  for (const log of capturedLogs) {
    assert.ok(!log.includes("wake up tomorrow"), "free text must never be logged");
  }
});

test("classifyInitial returns hardStop true, acuteDanger false for general (non-acute) risk language", async () => {
  nextToolInput = {
    __toolName: "classify_initial",
    hardStop: true,
    acuteDanger: false,
    route: null,
    glossaryEntryId: null,
    reworded: null,
    questionIds: null,
  };

  const result = await classifyInitial("sometimes I just want to disappear for a while");

  assert.equal(result.hardStop, true);
  assert.equal(result.acuteDanger, false);
});

test("classifyInitial falls back to the safe default when the API key is absent", async () => {
  delete process.env.ANTHROPIC_API_KEY;

  const result = await classifyInitial("my kid won't do homework");

  assert.deepEqual(result, {
    hardStop: false,
    acuteDanger: false,
    route: "questionnaire",
    glossaryEntryId: FALLBACK_GLOSSARY_ID,
    reworded: null,
    questionIds: FALLBACK_QUESTION_IDS,
  });
});

test("classifyInitial falls back to the safe default when the model returns an unknown glossaryEntryId or questionId", async () => {
  nextToolInput = {
    __toolName: "classify_initial",
    hardStop: false,
    acuteDanger: false,
    route: "questionnaire",
    glossaryEntryId: "not-a-real-id",
    reworded: "something",
    questionIds: ["not-real-1", "not-real-2", "not-real-3"],
  };

  const result = await classifyInitial("my kid won't do homework");

  assert.deepEqual(result, {
    hardStop: false,
    acuteDanger: false,
    route: "questionnaire",
    glossaryEntryId: FALLBACK_GLOSSARY_ID,
    reworded: null,
    questionIds: FALLBACK_QUESTION_IDS,
  });
});

test("classifyInitial returns route: direct and a valid glossaryEntryId for a clear, simple input", async () => {
  nextToolInput = {
    __toolName: "classify_initial",
    hardStop: false,
    acuteDanger: false,
    route: "direct",
    glossaryEntryId: "bedtime",
    reworded: "Bedtime might be a power struggle layered on a real sleep issue.",
    questionIds: null,
  };

  const result = await classifyInitial("bedtime is a nightly battle");

  assert.equal(result.hardStop, false);
  assert.equal(result.route, "direct");
  assert.equal(result.glossaryEntryId, "bedtime");
});

test("classifyInitial falls back to the safe default when the API call throws", async () => {
  shouldThrow = true;

  const result = await classifyInitial("my kid won't do homework");

  assert.equal(result.route, "questionnaire");
  assert.equal(result.glossaryEntryId, FALLBACK_GLOSSARY_ID);
});

test("classifyFollowup returns outcome: guide for a questionnaire answer set that resolves cleanly", async () => {
  nextToolInput = {
    __toolName: "classify_followup",
    outcome: "guide",
    glossaryEntryId: "de-escalation",
    reworded: "Sounds like de-escalation is the right fit.",
  };

  const result = await classifyFollowup(
    "my kid melts down over everything",
    "meltdowns",
    ["frustrated", "nothing worked", "every evening"],
  );

  assert.equal(result.outcome, "guide");
  assert.equal(result.glossaryEntryId, "de-escalation");
});

test("classifyFollowup returns outcome: bookACall for answers describing a chronic/escalating pattern", async () => {
  nextToolInput = {
    __toolName: "classify_followup",
    outcome: "bookACall",
    glossaryEntryId: null,
    reworded: null,
  };

  const result = await classifyFollowup(
    "this has been getting worse for two years",
    "meltdowns",
    ["scared", "everything", "it keeps escalating"],
  );

  assert.equal(result.outcome, "bookACall");
});

test("classifyFollowup falls back to the original glossaryEntryId when the API fails or returns an invalid id", async () => {
  nextToolInput = {
    __toolName: "classify_followup",
    outcome: "guide",
    glossaryEntryId: "not-a-real-id",
    reworded: "something",
  };

  const result = await classifyFollowup("something", "meltdowns", ["a", "b", "c"]);

  assert.deepEqual(result, { outcome: "guide", glossaryEntryId: "meltdowns", reworded: null });
});

test("classifyFollowup falls back to the original glossaryEntryId when the API call throws", async () => {
  shouldThrow = true;

  const result = await classifyFollowup("something", "meltdowns", ["a", "b", "c"]);

  assert.deepEqual(result, { outcome: "guide", glossaryEntryId: "meltdowns", reworded: null });
});
