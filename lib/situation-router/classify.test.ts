import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { classifyInitial, classifyFollowup } from "./classify.ts";

const realFetch = globalThis.fetch;
let nextToolInput: unknown = null;
let noToolCall = false;
let shouldThrow = false;
let capturedLogs: string[] = [];
let lastRequestBody: Record<string, unknown> | null = null;
const originalConsoleError = console.error;
const originalConsoleLog = console.log;

function mockAnthropicResponse(toolName: string, input: unknown) {
  if (noToolCall) {
    return {
      id: "msg_test123",
      type: "message",
      role: "assistant",
      model: "claude-sonnet-5-6",
      content: [{ type: "text", text: "I'm not sure how to classify this." }],
      stop_reason: "end_turn",
      usage: { input_tokens: 10, output_tokens: 10 },
    };
  }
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
  noToolCall = false;
  nextToolInput = null;
  capturedLogs = [];
  lastRequestBody = null;
  console.error = (...args: unknown[]) => capturedLogs.push(args.map(String).join(" "));
  console.log = (...args: unknown[]) => capturedLogs.push(args.map(String).join(" "));
  process.env.ANTHROPIC_API_KEY = "test-key";
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (shouldThrow) throw new Error("simulated network error");
    if (!url.includes("api.anthropic.com")) {
      return new Response("not found", { status: 404 });
    }
    if (init?.body) lastRequestBody = JSON.parse(init.body as string);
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

test("classifyInitial sends tool_choice: auto with a strict tool, never a forced tool_choice (C1 regression guard)", async () => {
  nextToolInput = {
    __toolName: "classify_initial",
    hardStop: false,
    acuteDanger: false,
    route: "direct",
    glossaryEntryId: "bedtime",
    reworded: null,
    questionIds: null,
  };

  await classifyInitial("bedtime is a nightly battle");

  assert.ok(lastRequestBody, "a request should have been sent");
  assert.deepEqual(lastRequestBody!.tool_choice, { type: "auto" });
  assert.equal((lastRequestBody!.tools as Array<{ strict?: boolean }>)[0].strict, true);
});

test("classifyInitial sends the glossary whyText and question bank text in the prompt, not just ids (C4 regression guard)", async () => {
  nextToolInput = {
    __toolName: "classify_initial",
    hardStop: false,
    acuteDanger: false,
    route: "direct",
    glossaryEntryId: "bedtime",
    reworded: null,
    questionIds: null,
  };

  await classifyInitial("bedtime is a nightly battle");

  const system = lastRequestBody!.system as string;
  assert.ok(system.includes("power struggle layered on top of a real sleep"), "the real bedtime whyText must be in the prompt");
  assert.ok(system.includes("Does this ever escalate to a point"), "a real question-bank text must be in the prompt");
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

  assert.deepEqual(result, { status: "ok", hardStop: true, acuteDanger: true });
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

  assert.deepEqual(result, { status: "ok", hardStop: true, acuteDanger: false });
});

test("classifyInitial coerces hardStop to true when the model sets acuteDanger true but hardStop false (I1 regression guard)", async () => {
  nextToolInput = {
    __toolName: "classify_initial",
    hardStop: false,
    acuteDanger: true,
    route: "direct",
    glossaryEntryId: "bedtime",
    reworded: null,
    questionIds: null,
  };

  const result = await classifyInitial("something concerning");

  assert.deepEqual(result, { status: "ok", hardStop: true, acuteDanger: true });
});

test("classifyInitial returns unavailable when the API key is absent", async () => {
  delete process.env.ANTHROPIC_API_KEY;

  const result = await classifyInitial("my kid won't do homework");

  assert.deepEqual(result, { status: "unavailable" });
});

test("classifyInitial returns unavailable when the model answers with no tool_use block", async () => {
  noToolCall = true;

  const result = await classifyInitial("my kid won't do homework");

  assert.deepEqual(result, { status: "unavailable" });
});

test("classifyInitial returns unavailable when the model returns an unknown glossaryEntryId or questionId", async () => {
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

  assert.deepEqual(result, { status: "unavailable" });
});

test("classifyInitial returns unavailable for a route: questionnaire result with null questionIds (I1 regression guard)", async () => {
  nextToolInput = {
    __toolName: "classify_initial",
    hardStop: false,
    acuteDanger: false,
    route: "questionnaire",
    glossaryEntryId: "bedtime",
    reworded: null,
    questionIds: null,
  };

  const result = await classifyInitial("something ambiguous");

  assert.deepEqual(result, { status: "unavailable" });
});

test("classifyInitial returns unavailable for a route: null, hardStop: false result (I1 regression guard)", async () => {
  nextToolInput = {
    __toolName: "classify_initial",
    hardStop: false,
    acuteDanger: false,
    route: null,
    glossaryEntryId: null,
    reworded: null,
    questionIds: null,
  };

  const result = await classifyInitial("something ambiguous");

  assert.deepEqual(result, { status: "unavailable" });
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

  assert.deepEqual(result, {
    status: "ok",
    hardStop: false,
    route: "direct",
    glossaryEntryId: "bedtime",
    reworded: "Bedtime might be a power struggle layered on a real sleep issue.",
  });
});

test("classifyInitial returns unavailable when the API call throws", async () => {
  shouldThrow = true;

  const result = await classifyInitial("my kid won't do homework");

  assert.deepEqual(result, { status: "unavailable" });
  assert.ok(
    capturedLogs.some((log) => log.includes("classifyInitial failed")),
    "a failure must still be logged (without the free text)",
  );
});

test("classifyFollowup sends the real question text (not just ids) paired with each answer (C4 regression guard)", async () => {
  nextToolInput = {
    __toolName: "classify_followup",
    hardStop: false,
    acuteDanger: false,
    outcome: "guide",
    glossaryEntryId: "de-escalation",
    reworded: null,
  };

  await classifyFollowup(
    "my kid melts down over everything",
    "meltdowns",
    ["own-reaction", "what-tried", "goal"],
    ["frustrated", "nothing worked", "fewer blowups"],
  );

  const userContent = (lastRequestBody!.messages as Array<{ content: string }>)[0].content;
  assert.ok(userContent.includes("what's the first thing that comes up for you"), "real question text must be sent");
  assert.ok(userContent.includes("frustrated"), "the matching answer must be sent");
});

test("classifyFollowup returns outcome: guide for a questionnaire answer set that resolves cleanly", async () => {
  nextToolInput = {
    __toolName: "classify_followup",
    hardStop: false,
    acuteDanger: false,
    outcome: "guide",
    glossaryEntryId: "de-escalation",
    reworded: "Sounds like de-escalation is the right fit.",
  };

  const result = await classifyFollowup(
    "my kid melts down over everything",
    "meltdowns",
    ["own-reaction", "what-tried", "goal"],
    ["frustrated", "nothing worked", "every evening"],
  );

  assert.deepEqual(result, {
    status: "ok",
    hardStop: false,
    outcome: "guide",
    glossaryEntryId: "de-escalation",
    reworded: "Sounds like de-escalation is the right fit.",
  });
});

test("classifyFollowup returns outcome: bookACall for answers describing a chronic/escalating pattern", async () => {
  nextToolInput = {
    __toolName: "classify_followup",
    hardStop: false,
    acuteDanger: false,
    outcome: "bookACall",
    glossaryEntryId: null,
    reworded: null,
  };

  const result = await classifyFollowup(
    "this has been getting worse for two years",
    "meltdowns",
    ["own-reaction", "what-tried", "goal"],
    ["scared", "everything", "it keeps escalating"],
  );

  assert.deepEqual(result, { status: "ok", hardStop: false, outcome: "bookACall" });
});

test("classifyFollowup returns hardStop true when a crisis is disclosed only in the follow-up answers (C3 regression guard)", async () => {
  nextToolInput = {
    __toolName: "classify_followup",
    hardStop: true,
    acuteDanger: true,
    outcome: null,
    glossaryEntryId: null,
    reworded: null,
  };

  const result = await classifyFollowup(
    "my kid won't do homework",
    "homework",
    ["own-reaction", "what-tried", "goal"],
    ["frustrated", "nothing", "my son said he wants to end it all"],
  );

  assert.deepEqual(result, { status: "ok", hardStop: true, acuteDanger: true });
});

test("classifyFollowup falls back to the original glossaryEntryId when the API returns an invalid id on an otherwise-valid guide outcome", async () => {
  nextToolInput = {
    __toolName: "classify_followup",
    hardStop: false,
    acuteDanger: false,
    outcome: "guide",
    glossaryEntryId: "not-a-real-id",
    reworded: "something",
  };

  const result = await classifyFollowup("something", "meltdowns", ["own-reaction", "what-tried", "goal"], ["a", "b", "c"]);

  assert.deepEqual(result, { status: "ok", hardStop: false, outcome: "guide", glossaryEntryId: "meltdowns", reworded: "something" });
});

test("classifyFollowup returns unavailable when the API call throws", async () => {
  shouldThrow = true;

  const result = await classifyFollowup("something", "meltdowns", ["own-reaction", "what-tried", "goal"], ["a", "b", "c"]);

  assert.deepEqual(result, { status: "unavailable" });
});

test("classifyFollowup returns unavailable when the model answers with no tool_use block", async () => {
  noToolCall = true;

  const result = await classifyFollowup("something", "meltdowns", ["own-reaction", "what-tried", "goal"], ["a", "b", "c"]);

  assert.deepEqual(result, { status: "unavailable" });
});
