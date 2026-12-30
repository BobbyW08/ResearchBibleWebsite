import { classifyInitial } from "@/lib/situation-router/classify";
import { GLOSSARY } from "@/lib/situation-router/glossary";
import { QUESTION_BANK } from "@/lib/situation-router/question-bank";
import { resolveGlossaryDestination } from "@/lib/situation-router/destinations";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientKey, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS, MAX_TEXT_LENGTH } from "@/lib/situation-router/shared";

export async function POST(request: Request): Promise<Response> {
  const rateLimit = checkRateLimit(`situation-router:initial:${getClientKey(request)}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS);
  if (!rateLimit.allowed) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const freeText = typeof body?.freeText === "string" ? body.freeText.trim() : "";
  if (!freeText || freeText.length > MAX_TEXT_LENGTH) {
    return Response.json({ error: "freeText is required" }, { status: 400 });
  }

  const decision = await classifyInitial(freeText);

  if (decision.status === "unavailable") {
    console.log(JSON.stringify({ status: "unavailable" }));
    return Response.json({ status: "unavailable" });
  }

  if (decision.hardStop) {
    console.log(JSON.stringify({ status: "ok", hardStop: true, acuteDanger: decision.acuteDanger }));
    return Response.json({ status: "ok", hardStop: true, acuteDanger: decision.acuteDanger });
  }

  // decision.glossaryEntryId is already validated against GLOSSARY_IDS by
  // classify.ts, so the entry is guaranteed to exist.
  const entry = GLOSSARY.find((e) => e.id === decision.glossaryEntryId)!;
  const why = decision.reworded ?? entry.whyText;

  if (decision.route === "direct") {
    const destination = await resolveGlossaryDestination(entry);
    console.log(JSON.stringify({ status: "ok", hardStop: false, route: "direct", glossaryEntryId: decision.glossaryEntryId }));
    return Response.json({
      status: "ok",
      hardStop: false,
      route: "direct",
      why,
      destination,
      glossaryEntryId: decision.glossaryEntryId,
    });
  }

  const questions = decision.questionIds.map((id) => {
    const question = QUESTION_BANK.find((q) => q.id === id)!;
    return { id: question.id, text: question.text };
  });

  console.log(JSON.stringify({ status: "ok", hardStop: false, route: "questionnaire", glossaryEntryId: decision.glossaryEntryId }));
  return Response.json({
    status: "ok",
    hardStop: false,
    route: "questionnaire",
    why,
    questions,
    glossaryEntryId: decision.glossaryEntryId,
  });
}
