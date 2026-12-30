import { classifyFollowup } from "@/lib/situation-router/classify";
import { GLOSSARY } from "@/lib/situation-router/glossary";
import { resolveGlossaryDestination } from "@/lib/situation-router/destinations";
import { checkRateLimit } from "@/lib/rate-limit";

// Same conservative window as the initial endpoint (app/api/situation-router/route.ts).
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
    `situation-router:resolve:${getClientKey(request)}`,
    RATE_LIMIT_MAX,
    RATE_LIMIT_WINDOW_MS,
  );
  if (!rateLimit.allowed) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const freeText = typeof body?.freeText === "string" ? body.freeText.trim() : "";
  const glossaryEntryId = typeof body?.glossaryEntryId === "string" ? body.glossaryEntryId : "";
  const answers = Array.isArray(body?.answers) ? body.answers : null;
  const validAnswers =
    answers && answers.length === 3 && answers.every((a: unknown) => typeof a === "string");

  if (!freeText || !glossaryEntryId || !validAnswers) {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const decision = await classifyFollowup(freeText, glossaryEntryId, answers as [string, string, string]);

  const entry = decision.glossaryEntryId ? GLOSSARY.find((e) => e.id === decision.glossaryEntryId) : undefined;
  const why = entry ? (decision.reworded ?? entry.whyText) : null;

  const destination = decision.outcome === "guide" && entry ? await resolveGlossaryDestination(entry) : null;

  console.log(
    JSON.stringify({
      route: "questionnaire",
      acuteDanger: false,
      glossaryEntryId: decision.glossaryEntryId,
      outcome: decision.outcome,
    }),
  );

  return Response.json({ outcome: decision.outcome, why, destination });
}
