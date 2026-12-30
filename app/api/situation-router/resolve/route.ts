import { classifyFollowup } from "@/lib/situation-router/classify";
import { GLOSSARY, GLOSSARY_IDS } from "@/lib/situation-router/glossary";
import { QUESTION_BANK_IDS } from "@/lib/situation-router/question-bank";
import { resolveGlossaryDestination } from "@/lib/situation-router/destinations";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientKey, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS, MAX_TEXT_LENGTH } from "@/lib/situation-router/shared";

export async function POST(request: Request): Promise<Response> {
  const rateLimit = checkRateLimit(`situation-router:resolve:${getClientKey(request)}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS);
  if (!rateLimit.allowed) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const freeText = typeof body?.freeText === "string" ? body.freeText.trim() : "";
  const glossaryEntryId = typeof body?.glossaryEntryId === "string" ? body.glossaryEntryId : "";
  const questionIds = Array.isArray(body?.questionIds) ? body.questionIds : null;
  const answers = Array.isArray(body?.answers) ? body.answers : null;

  const validQuestionIds =
    questionIds !== null &&
    questionIds.length === 3 &&
    questionIds.every((id: unknown) => typeof id === "string" && QUESTION_BANK_IDS.has(id));
  const validAnswers =
    answers !== null &&
    answers.length === 3 &&
    answers.every((a: unknown) => typeof a === "string" && a.length <= MAX_TEXT_LENGTH);

  // The client-supplied glossaryEntryId is validated against the known id
  // set before any use - it was previously trusted as-is, which both wrote
  // an unvalidated client string into the logs and let it reach the prompt
  // unchecked (final-review finding I3).
  if (
    !freeText ||
    freeText.length > MAX_TEXT_LENGTH ||
    !glossaryEntryId ||
    !GLOSSARY_IDS.has(glossaryEntryId) ||
    !validQuestionIds ||
    !validAnswers
  ) {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const decision = await classifyFollowup(
    freeText,
    glossaryEntryId,
    questionIds as [string, string, string],
    answers as [string, string, string],
  );

  if (decision.status === "unavailable") {
    console.log(JSON.stringify({ status: "unavailable" }));
    return Response.json({ status: "unavailable" });
  }

  if (decision.hardStop) {
    console.log(JSON.stringify({ status: "ok", hardStop: true, acuteDanger: decision.acuteDanger }));
    return Response.json({ status: "ok", hardStop: true, acuteDanger: decision.acuteDanger });
  }

  if (decision.outcome === "bookACall") {
    console.log(JSON.stringify({ status: "ok", hardStop: false, outcome: "bookACall" }));
    return Response.json({ status: "ok", hardStop: false, outcome: "bookACall" });
  }

  // decision.glossaryEntryId is already validated/falls back to a known id
  // inside classify.ts, so the entry is guaranteed to exist.
  const entry = GLOSSARY.find((e) => e.id === decision.glossaryEntryId)!;
  const why = decision.reworded ?? entry.whyText;
  const destination = await resolveGlossaryDestination(entry);

  console.log(JSON.stringify({ status: "ok", hardStop: false, outcome: "guide", glossaryEntryId: decision.glossaryEntryId }));
  return Response.json({ status: "ok", hardStop: false, outcome: "guide", why, destination });
}
