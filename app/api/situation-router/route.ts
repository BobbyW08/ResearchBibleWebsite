import { classifyInitial } from "@/lib/situation-router/classify";
import { GLOSSARY } from "@/lib/situation-router/glossary";
import { QUESTION_BANK } from "@/lib/situation-router/question-bank";
import { resolveGlossaryDestination } from "@/lib/situation-router/destinations";
import { checkRateLimit } from "@/lib/rate-limit";

// Conservative judgment call (Task 4 Step 3 leaves the exact numbers to the
// builder) - no existing precedent in this app for an anonymous/public
// endpoint rate-limited by IP rather than by session.user.id.
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

function getClientKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;
  return "unknown-client";
}

export async function POST(request: Request): Promise<Response> {
  const rateLimit = checkRateLimit(
    `situation-router:initial:${getClientKey(request)}`,
    RATE_LIMIT_MAX,
    RATE_LIMIT_WINDOW_MS,
  );
  if (!rateLimit.allowed) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const freeText = typeof body?.freeText === "string" ? body.freeText.trim() : "";
  if (!freeText) {
    return Response.json({ error: "freeText is required" }, { status: 400 });
  }

  const decision = await classifyInitial(freeText);

  if (decision.hardStop) {
    console.log(
      JSON.stringify({
        route: "hardStop",
        acuteDanger: decision.acuteDanger,
        glossaryEntryId: null,
        outcome: null,
      }),
    );
    return Response.json({
      hardStop: true,
      acuteDanger: decision.acuteDanger,
      route: null,
      why: null,
      destination: null,
      questions: null,
      glossaryEntryId: null,
    });
  }

  const entry = decision.glossaryEntryId ? GLOSSARY.find((e) => e.id === decision.glossaryEntryId) : undefined;
  const why = entry ? (decision.reworded ?? entry.whyText) : null;

  const destination =
    decision.route === "direct" && entry ? await resolveGlossaryDestination(entry) : null;

  const questions =
    decision.route === "questionnaire" && decision.questionIds
      ? decision.questionIds
          .map((id) => QUESTION_BANK.find((q) => q.id === id))
          .filter((q): q is NonNullable<typeof q> => q !== undefined)
          .map((q) => ({ id: q.id, text: q.text }))
      : null;

  console.log(
    JSON.stringify({
      route: decision.route,
      acuteDanger: decision.acuteDanger,
      glossaryEntryId: decision.glossaryEntryId,
      outcome: null,
    }),
  );

  return Response.json({
    hardStop: false,
    acuteDanger: decision.acuteDanger,
    route: decision.route,
    why,
    destination,
    questions,
    // Carried back by the client to POST /api/situation-router/resolve
    // (Task 4's response shape didn't expose this; the follow-up endpoint
    // needs it and there is no server-side session to hold it instead).
    glossaryEntryId: decision.glossaryEntryId,
  });
}
