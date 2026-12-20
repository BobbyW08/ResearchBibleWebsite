import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/payload-client";

// Backs the 2-question Deep Dive feedback widget (components/marketing/
// deep-dive-feedback.tsx). No visitor account required — the Long Guide
// gate is cookie-only, so this is joined by guide slug, not a user.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
  const matchScore = Number(body?.matchScore);
  const npsScore = Number(body?.npsScore);
  const comment = typeof body?.comment === "string" ? body.comment.trim().slice(0, 2000) : "";

  const scoreValid = (n: number) => Number.isInteger(n) && n >= 1 && n <= 5;

  if (!slug || !scoreValid(matchScore) || !scoreValid(npsScore)) {
    return NextResponse.json(
      { error: "A guide slug and two 1-5 scores are required." },
      { status: 400 }
    );
  }

  const payload = await getPayloadClient();

  await payload.create({
    collection: "guide-feedback",
    data: {
      slug,
      matchScore,
      npsScore,
      ...(comment ? { comment } : {}),
    },
  });

  return NextResponse.json({ ok: true });
}
