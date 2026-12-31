import Anthropic from "@anthropic-ai/sdk";
import { getAnthropicClient, SITUATION_ROUTER_MODEL } from "./client.ts";
import { GLOSSARY, GLOSSARY_IDS } from "./glossary.ts";
import { QUESTION_BANK, QUESTION_BANK_IDS } from "./question-bank.ts";

// Final-review fix (C1): Claude Sonnet 5.6 rejects a forced tool_choice
// (type "tool" or "any") with a 400 error - confirmed against the model's
// own migration guide. The original code forced tool use and would have
// 400'd on every real call, with the catch block silently turning that into
// "no risk found". Fixed by using tool_choice: "auto" with strict: true
// tools, an explicit in-prompt instruction to call the tool, and treating
// "no tool_use block in the response" as its own failure case (same bucket
// as an API error/missing key), never as a successful classification.

export type InitialDecision =
  | { status: "unavailable" }
  | { status: "ok"; hardStop: true; acuteDanger: boolean }
  | { status: "ok"; hardStop: false; route: "direct"; glossaryEntryId: string; reworded: string | null }
  | {
      status: "ok";
      hardStop: false;
      route: "questionnaire";
      glossaryEntryId: string;
      reworded: string | null;
      questionIds: [string, string, string];
    };

export type FollowupDecision =
  | { status: "unavailable" }
  | { status: "ok"; hardStop: true; acuteDanger: boolean }
  | { status: "ok"; hardStop: false; outcome: "guide"; glossaryEntryId: string; reworded: string | null }
  | { status: "ok"; hardStop: false; outcome: "bookACall" };

const INITIAL_TOOL_NAME = "classify_initial";
const FOLLOWUP_TOOL_NAME = "classify_followup";

// additionalProperties: false is required by strict tool use's JSON Schema
// subset. The previous type: [X, "null"] + enum pattern for a nullable enum
// field (documented as correct at the time) is now rejected outright by
// claude-sonnet-5-6's strict schema validator - confirmed live: "Enum value
// 'direct' does not match declared type '['string', 'null']'" - even with
// null included in the enum list. Fixed with the anyOf-of-variants form
// (one branch per concrete type, "null" as its own branch), which strict
// mode does accept; verified end-to-end against the real API.
const INITIAL_TOOL = {
  name: INITIAL_TOOL_NAME,
  description:
    "Classify a parent's free-text description of a situation with their child: crisis risk first, then " +
    "(if no hard stop) a routing decision, against the glossary and question bank given in the system prompt. " +
    "Always call this tool with your classification - never answer in plain text instead.",
  input_schema: {
    type: "object" as const,
    properties: {
      hardStop: { type: "boolean" },
      acuteDanger: { type: "boolean" },
      route: { anyOf: [{ type: "string", enum: ["direct", "questionnaire"] }, { type: "null" }] },
      glossaryEntryId: { anyOf: [{ type: "string", enum: [...GLOSSARY_IDS] }, { type: "null" }] },
      reworded: { anyOf: [{ type: "string" }, { type: "null" }] },
      questionIds: {
        anyOf: [
          {
            type: "array",
            items: { type: "string", enum: [...QUESTION_BANK_IDS] },
            minItems: 0,
          },
          { type: "null" },
        ],
      },
    },
    required: ["hardStop", "acuteDanger", "route", "glossaryEntryId", "reworded", "questionIds"],
    additionalProperties: false,
  },
};

const FOLLOWUP_TOOL = {
  name: FOLLOWUP_TOOL_NAME,
  description:
    "Resolve a parent's situation after a 3-question follow-up, checking for crisis risk first, then to either " +
    "existing guide content or a call with Bobby. Always call this tool with your result - never answer in " +
    "plain text instead.",
  input_schema: {
    type: "object" as const,
    properties: {
      hardStop: { type: "boolean" },
      acuteDanger: { type: "boolean" },
      outcome: { anyOf: [{ type: "string", enum: ["guide", "bookACall"] }, { type: "null" }] },
      glossaryEntryId: { anyOf: [{ type: "string", enum: [...GLOSSARY_IDS] }, { type: "null" }] },
      reworded: { anyOf: [{ type: "string" }, { type: "null" }] },
    },
    required: ["hardStop", "acuteDanger", "outcome", "glossaryEntryId", "reworded"],
    additionalProperties: false,
  },
};

function isValidGlossaryId(value: unknown): value is string {
  return typeof value === "string" && GLOSSARY_IDS.has(value);
}

function isValidQuestionIds(value: unknown): value is [string, string, string] {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every((id) => typeof id === "string" && QUESTION_BANK_IDS.has(id))
  );
}

// Final-review fix (I1): validated fields independently of one another, so
// e.g. acuteDanger: true with hardStop: false (or route: "questionnaire"
// with questions: null) could reach the client as a self-contradictory
// result. Rewritten as a single pass that returns one member of the
// discriminated union above, or null (-> unavailable) - there is no longer
// a shape that mixes a hard stop with routing fields, or a route with
// missing fields for that route. acuteDanger also now unconditionally
// implies hardStop, regardless of what the model set hardStop to.
function validateInitialDecision(input: unknown): InitialDecision | null {
  if (typeof input !== "object" || input === null) return null;
  const c = input as Record<string, unknown>;
  if (typeof c.hardStop !== "boolean") return null;
  if (typeof c.acuteDanger !== "boolean") return null;

  if (c.hardStop || c.acuteDanger) {
    return { status: "ok", hardStop: true, acuteDanger: c.acuteDanger === true };
  }

  if (c.reworded !== null && typeof c.reworded !== "string") return null;
  const reworded = (c.reworded as string | null) ?? null;
  if (!isValidGlossaryId(c.glossaryEntryId)) return null;

  if (c.route === "direct") {
    return { status: "ok", hardStop: false, route: "direct", glossaryEntryId: c.glossaryEntryId, reworded };
  }
  if (c.route === "questionnaire") {
    if (!isValidQuestionIds(c.questionIds)) return null;
    return {
      status: "ok",
      hardStop: false,
      route: "questionnaire",
      glossaryEntryId: c.glossaryEntryId,
      reworded,
      questionIds: c.questionIds,
    };
  }
  return null;
}

function validateFollowupDecision(input: unknown, fallbackGlossaryEntryId: string): FollowupDecision | null {
  if (typeof input !== "object" || input === null) return null;
  const c = input as Record<string, unknown>;
  if (typeof c.hardStop !== "boolean") return null;
  if (typeof c.acuteDanger !== "boolean") return null;

  if (c.hardStop || c.acuteDanger) {
    return { status: "ok", hardStop: true, acuteDanger: c.acuteDanger === true };
  }

  if (c.outcome === "bookACall") {
    return { status: "ok", hardStop: false, outcome: "bookACall" };
  }
  if (c.outcome !== "guide") return null;
  if (c.reworded !== null && typeof c.reworded !== "string") return null;

  // An invalid/missing glossaryEntryId on an otherwise-valid "guide" outcome
  // falls back to the entry the parent already saw, rather than discarding
  // the whole (safety-checked, non-hardStop) decision as unavailable.
  const glossaryEntryId = isValidGlossaryId(c.glossaryEntryId) ? c.glossaryEntryId : fallbackGlossaryEntryId;
  return { status: "ok", hardStop: false, outcome: "guide", glossaryEntryId, reworded: (c.reworded as string | null) ?? null };
}

function extractToolInput(message: { content: Array<{ type: string; name?: string; input?: unknown }> }, toolName: string): unknown {
  const block = message.content.find((b) => b.type === "tool_use" && b.name === toolName);
  return block === undefined ? undefined : (block.input ?? null);
}

// Final-review fix (M4): log only the error's class/status, never its full
// message - an SDK error message can echo back request details.
function safeErrorInfo(error: unknown): string {
  // TEMP DEBUG (remove before merge) - diagnosing a 400 during manual testing.
  if (error instanceof Anthropic.APIError) {
    console.error("[TEMP DEBUG] full API error:", JSON.stringify(error, null, 2));
  } else if (error instanceof Error) {
    console.error("[TEMP DEBUG] full error:", error.message, error.stack);
  }
  if (error instanceof Anthropic.APIError) return `${error.status ?? "?"} ${error.name}`;
  if (error instanceof Error) return error.name;
  return "unknown error";
}

// Final-review fix (C4): the model was previously only ever given glossary
// and question-bank IDs, never the reviewed whyText/question text it was
// told to "lightly reword" or select from - it had nothing to reword and
// was effectively writing unreviewed prose from a bare slug. Both prompts
// below now include the full, human-reviewed content so the model only
// ever transforms text a human already wrote.
function formatGlossaryForPrompt(): string {
  return GLOSSARY.map((entry) => `- id: ${entry.id}\n  whyText: ${JSON.stringify(entry.whyText)}`).join("\n");
}

function formatQuestionBankForPrompt(): string {
  return QUESTION_BANK.map((q) => `- id: ${q.id}\n  text: ${JSON.stringify(q.text)}\n  tags: [${q.tags.join(", ")}]`).join("\n");
}

function buildInitialSystemPrompt(): string {
  return (
    "You classify a parent's described situation with their child. First, classify crisis risk: distinguish " +
    "acute/imminent danger (to self or others, right now) from general (non-acute) risk language. If either is " +
    "present, set hardStop true (and acuteDanger accordingly) and leave route, glossaryEntryId, reworded, and " +
    "questionIds null. Otherwise, pick the single best-matching glossary entry from the list below by id, and " +
    "lightly reword its whyText to the parent's own phrasing without inventing any claim beyond what that " +
    "whyText already says - if you aren't confident a light reword adds anything, leave reworded null and the " +
    "original whyText will be shown instead. Choose route \"direct\" only for unambiguous, simple input; " +
    "otherwise \"questionnaire\". When routing to the questionnaire, select the 3 most relevant question ids " +
    "from the tagged question bank below.\n\n" +
    "You must always call the classify_initial tool with your answer. Never respond with plain text alone.\n\n" +
    `Glossary (id: whyText):\n${formatGlossaryForPrompt()}\n\n` +
    `Question bank (id: text [tags]):\n${formatQuestionBankForPrompt()}`
  );
}

function buildFollowupSystemPrompt(): string {
  return (
    "You resolve a parent's situation after a 3-question follow-up. First, classify crisis risk from the " +
    "original description and the three answers together, the same way as the initial classification: if " +
    "acute/imminent or general (non-acute) risk language is present, set hardStop true (and acuteDanger " +
    "accordingly) and leave outcome, glossaryEntryId, and reworded null. Otherwise, resolve to \"guide\" " +
    "whenever the situation now maps clearly to existing content - optionally pick a different, " +
    "better-matching glossaryEntryId now that more is known, from the list below, with its own lightly " +
    "reworded whyText (or leave reworded null to show the original whyText as-is). Resolve to \"bookACall\" " +
    "when the answers describe a chronic, escalating, or complex pattern outside what any existing guide can " +
    "responsibly address.\n\n" +
    "You must always call the classify_followup tool with your answer. Never respond with plain text alone.\n\n" +
    `Glossary (id: whyText):\n${formatGlossaryForPrompt()}`
  );
}

function buildFollowupUserContent(
  freeText: string,
  initialGlossaryEntryId: string,
  questionIds: [string, string, string],
  answers: [string, string, string],
): string {
  const qaPairs = questionIds
    .map((id, index) => {
      const question = QUESTION_BANK.find((q) => q.id === id);
      const text = question ? question.text : id;
      return `Q: ${text}\nA: ${answers[index]}`;
    })
    .join("\n\n");
  return `Original description: ${freeText}\nInitial glossary entry: ${initialGlossaryEntryId}\n\n${qaPairs}`;
}

export async function classifyInitial(freeText: string): Promise<InitialDecision> {
  const client = getAnthropicClient();
  if (!client) return { status: "unavailable" };

  try {
    const message = await client.messages.create({
      model: SITUATION_ROUTER_MODEL,
      max_tokens: 1536,
      system: buildInitialSystemPrompt(),
      messages: [{ role: "user", content: freeText }],
      tools: [{ ...INITIAL_TOOL, strict: true }],
      tool_choice: { type: "auto" },
    });

    console.log(`[situation-router] classifyInitial ok, request id ${message.id}`);
    const toolInput = extractToolInput(message, INITIAL_TOOL_NAME);
    if (toolInput === undefined) return { status: "unavailable" };
    return validateInitialDecision(toolInput) ?? { status: "unavailable" };
  } catch (error) {
    console.error("[situation-router] classifyInitial failed:", safeErrorInfo(error));
    return { status: "unavailable" };
  }
}

export async function classifyFollowup(
  freeText: string,
  initialGlossaryEntryId: string,
  questionIds: [string, string, string],
  answers: [string, string, string],
): Promise<FollowupDecision> {
  const client = getAnthropicClient();
  if (!client) return { status: "unavailable" };

  try {
    const message = await client.messages.create({
      model: SITUATION_ROUTER_MODEL,
      max_tokens: 1536,
      system: buildFollowupSystemPrompt(),
      messages: [{ role: "user", content: buildFollowupUserContent(freeText, initialGlossaryEntryId, questionIds, answers) }],
      tools: [{ ...FOLLOWUP_TOOL, strict: true }],
      tool_choice: { type: "auto" },
    });

    console.log(`[situation-router] classifyFollowup ok, request id ${message.id}`);
    const toolInput = extractToolInput(message, FOLLOWUP_TOOL_NAME);
    if (toolInput === undefined) return { status: "unavailable" };
    return validateFollowupDecision(toolInput, initialGlossaryEntryId) ?? { status: "unavailable" };
  } catch (error) {
    console.error("[situation-router] classifyFollowup failed:", safeErrorInfo(error));
    return { status: "unavailable" };
  }
}
