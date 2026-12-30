import { getAnthropicClient, SITUATION_ROUTER_MODEL } from "./client.ts";
import { GLOSSARY_IDS } from "./glossary.ts";
import { QUESTION_BANK_IDS } from "./question-bank.ts";

// Safe-default fallback ids (Task 3). general-fallback is a glossary entry
// added for this purpose (lib/situation-router/glossary.ts); the fallback
// questions reuse 3 existing, broadly-applicable question-bank entries
// rather than adding duplicates, since those already ask something useful
// regardless of topic.
export const FALLBACK_GLOSSARY_ID = "general-fallback";
export const FALLBACK_QUESTION_IDS: [string, string, string] = ["own-reaction", "what-tried", "goal"];

export type InitialDecision = {
  hardStop: boolean;
  acuteDanger: boolean;
  route: "direct" | "questionnaire" | null;
  glossaryEntryId: string | null;
  reworded: string | null;
  questionIds: [string, string, string] | null;
};

export type FollowupDecision = {
  outcome: "guide" | "bookACall";
  glossaryEntryId: string | null;
  reworded: string | null;
};

const SAFE_DEFAULT_INITIAL: InitialDecision = {
  hardStop: false,
  acuteDanger: false,
  route: "questionnaire",
  glossaryEntryId: FALLBACK_GLOSSARY_ID,
  reworded: null,
  questionIds: FALLBACK_QUESTION_IDS,
};

const INITIAL_TOOL_NAME = "classify_initial";
const FOLLOWUP_TOOL_NAME = "classify_followup";

const INITIAL_TOOL = {
  name: INITIAL_TOOL_NAME,
  description:
    "Classify a parent's free-text description of a situation with their child: crisis risk first, then (if no hard stop) a routing decision.",
  input_schema: {
    type: "object" as const,
    properties: {
      hardStop: { type: "boolean" },
      acuteDanger: { type: "boolean" },
      route: { type: ["string", "null"], enum: ["direct", "questionnaire", null] },
      glossaryEntryId: { type: ["string", "null"], enum: [...GLOSSARY_IDS, null] },
      reworded: { type: ["string", "null"] },
      questionIds: {
        type: ["array", "null"],
        items: { type: "string", enum: [...QUESTION_BANK_IDS] },
        minItems: 3,
        maxItems: 3,
      },
    },
    required: ["hardStop", "acuteDanger", "route", "glossaryEntryId", "reworded", "questionIds"],
  },
};

const FOLLOWUP_TOOL = {
  name: FOLLOWUP_TOOL_NAME,
  description:
    "Resolve a parent's situation after a 3-question follow-up, to either existing guide content or a call with Bobby.",
  input_schema: {
    type: "object" as const,
    properties: {
      outcome: { type: "string", enum: ["guide", "bookACall"] },
      glossaryEntryId: { type: ["string", "null"], enum: [...GLOSSARY_IDS, null] },
      reworded: { type: ["string", "null"] },
    },
    required: ["outcome", "glossaryEntryId", "reworded"],
  },
};

function isValidRoute(value: unknown): value is "direct" | "questionnaire" | null {
  return value === "direct" || value === "questionnaire" || value === null;
}

function isValidGlossaryId(value: unknown): value is string | null {
  return value === null || (typeof value === "string" && GLOSSARY_IDS.has(value));
}

function isValidQuestionIds(value: unknown): value is [string, string, string] | null {
  if (value === null) return true;
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every((id) => typeof id === "string" && QUESTION_BANK_IDS.has(id))
  );
}

function validateInitialDecision(input: unknown): InitialDecision | null {
  if (typeof input !== "object" || input === null) return null;
  const candidate = input as Record<string, unknown>;
  if (typeof candidate.hardStop !== "boolean") return null;
  if (typeof candidate.acuteDanger !== "boolean") return null;
  if (!isValidRoute(candidate.route)) return null;
  if (!isValidGlossaryId(candidate.glossaryEntryId)) return null;
  if (candidate.reworded !== null && typeof candidate.reworded !== "string") return null;
  if (!isValidQuestionIds(candidate.questionIds)) return null;

  return {
    hardStop: candidate.hardStop,
    acuteDanger: candidate.acuteDanger,
    route: candidate.route as InitialDecision["route"],
    glossaryEntryId: candidate.glossaryEntryId as string | null,
    reworded: candidate.reworded as string | null,
    questionIds: candidate.questionIds as [string, string, string] | null,
  };
}

function validateFollowupDecision(input: unknown, fallbackGlossaryEntryId: string): FollowupDecision | null {
  if (typeof input !== "object" || input === null) return null;
  const candidate = input as Record<string, unknown>;
  if (candidate.outcome !== "guide" && candidate.outcome !== "bookACall") return null;
  if (!isValidGlossaryId(candidate.glossaryEntryId)) return null;
  if (candidate.reworded !== null && typeof candidate.reworded !== "string") return null;

  return {
    outcome: candidate.outcome,
    glossaryEntryId: (candidate.glossaryEntryId as string | null) ?? fallbackGlossaryEntryId,
    reworded: candidate.reworded as string | null,
  };
}

function extractToolInput(message: { content: Array<{ type: string; name?: string; input?: unknown }> }, toolName: string): unknown {
  const block = message.content.find((b) => b.type === "tool_use" && b.name === toolName);
  return block?.input ?? null;
}

export async function classifyInitial(freeText: string): Promise<InitialDecision> {
  const client = getAnthropicClient();
  if (!client) return SAFE_DEFAULT_INITIAL;

  try {
    const message = await client.messages.create({
      model: SITUATION_ROUTER_MODEL,
      max_tokens: 1024,
      system:
        "You classify a parent's described situation with their child. First, classify crisis risk: " +
        "distinguish acute/imminent danger (to self or others, right now) from general (non-acute) risk " +
        "language. If either is present, set hardStop true (and acuteDanger accordingly) and leave route, " +
        "glossaryEntryId, and questionIds null. Otherwise, pick the single best-matching glossary entry by " +
        "id and lightly reword its whyText to the parent's own phrasing without inventing new claims. " +
        "Choose route \"direct\" only for unambiguous, simple input; otherwise \"questionnaire\". When " +
        "routing to the questionnaire, select the 3 most relevant question ids from the tagged question bank.",
      messages: [{ role: "user", content: freeText }],
      tools: [INITIAL_TOOL],
      tool_choice: { type: "tool", name: INITIAL_TOOL_NAME },
    });

    console.log(`[situation-router] classifyInitial ok, request id ${message.id}`);
    const toolInput = extractToolInput(message, INITIAL_TOOL_NAME);
    return validateInitialDecision(toolInput) ?? SAFE_DEFAULT_INITIAL;
  } catch (error) {
    console.error("[situation-router] classifyInitial failed:", error instanceof Error ? error.message : "unknown error");
    return SAFE_DEFAULT_INITIAL;
  }
}

export async function classifyFollowup(
  freeText: string,
  initialGlossaryEntryId: string,
  answers: [string, string, string],
): Promise<FollowupDecision> {
  const fallback: FollowupDecision = { outcome: "guide", glossaryEntryId: initialGlossaryEntryId, reworded: null };

  const client = getAnthropicClient();
  if (!client) return fallback;

  try {
    const message = await client.messages.create({
      model: SITUATION_ROUTER_MODEL,
      max_tokens: 1024,
      system:
        "You resolve a parent's situation after a 3-question follow-up. Resolve to \"guide\" whenever the " +
        "situation now maps clearly to existing content - optionally pick a different, better-matching " +
        "glossaryEntryId now that more is known, with its own lightly reworded whyText. Resolve to " +
        "\"bookACall\" when the answers describe a chronic, escalating, or complex pattern outside what " +
        "any existing guide can responsibly address.",
      messages: [
        {
          role: "user",
          content: `Original description: ${freeText}\nInitial glossary entry: ${initialGlossaryEntryId}\nAnswers: ${answers.join(" | ")}`,
        },
      ],
      tools: [FOLLOWUP_TOOL],
      tool_choice: { type: "tool", name: FOLLOWUP_TOOL_NAME },
    });

    console.log(`[situation-router] classifyFollowup ok, request id ${message.id}`);
    const toolInput = extractToolInput(message, FOLLOWUP_TOOL_NAME);
    return validateFollowupDecision(toolInput, initialGlossaryEntryId) ?? fallback;
  } catch (error) {
    console.error("[situation-router] classifyFollowup failed:", error instanceof Error ? error.message : "unknown error");
    return fallback;
  }
}
