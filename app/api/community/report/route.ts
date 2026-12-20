import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { getPayloadClient } from "@/lib/payload-client";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendNotificationEmail } from "@/lib/notify";

const VALID_REASONS = ["harassment", "hate_speech", "spam", "privacy", "misinformation", "other"];

/**
 * POST /api/community/report
 * Body: { targetType: 'post' | 'comment'; targetId: string; reason: string; note?: string }
 *
 * Creates a report and emails bobby@peerparentsupport.org (non-fatal on
 * email failure). Still BLOCKED-ON-BOBBY until RESEND_API_KEY is set and the
 * peerparentsupport.org sending domain is verified in Resend — the
 * recipient address itself is confirmed live (see lib/notify.ts).
 */
export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Rate limit: 10 reports per user per hour
  const rl = checkRateLimit(`report:${session.user.id}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const body = await request.json().catch(() => null);
  const { targetType, targetId, reason, note } = body ?? {};

  if (targetType !== "post" && targetType !== "comment") {
    return NextResponse.json({ error: "Invalid targetType" }, { status: 400 });
  }
  if (!targetId || typeof targetId !== "string") {
    return NextResponse.json({ error: "targetId is required" }, { status: 400 });
  }
  if (!VALID_REASONS.includes(reason)) {
    return NextResponse.json({ error: "Invalid reason" }, { status: 400 });
  }

  const noteText =
    typeof note === "string" ? note.trim().slice(0, 500) : "";

  const payload = await getPayloadClient();

  // Verify target exists
  const collection = targetType === "post" ? "posts" : "comments";
  const { docs } = await payload.find({
    collection,
    where: { id: { equals: targetId } },
    limit: 1,
  });
  if (!docs[0]) return NextResponse.json({ error: "Target not found" }, { status: 404 });

  await payload.create({
    collection: "reports",
    data: {
      reporterUserId: session.user.id,
      targetType,
      targetId,
      reason,
      note: noteText || undefined,
      status: "open",
    },
  });

  await sendNotificationEmail({
    subject: `Community report: ${targetType} ${targetId}`,
    text: `A new community report has been filed.\n\nType: ${targetType}\nTarget ID: ${targetId}\nReason: ${reason}\nNote: ${noteText || "—"}\n\nReview at /admin/collections/reports`,
  });

  return NextResponse.json({ ok: true });
}
