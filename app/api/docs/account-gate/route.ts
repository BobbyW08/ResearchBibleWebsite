import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { appendSheetRow } from "@/lib/google/sheets";
import { sendNotificationEmail } from "@/lib/notify";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SHEET_TAB = "Signups";

// Backs the Long Guide gate's email step (components/marketing/deep-dive-gate.tsx)
// and the homepage's "Get every Guide — free" band (components/marketing/
// guide-library-cta.tsx), which has no specific guide slug to attach. Starts
// (or resumes) a Neon Auth magic-link sign-up for the given email — this is
// what "finishes creating the account" once clicked, landing on
// /account/finish. Never creates a VisitorProfiles row itself; that happens
// lazily once the session is verified (lib/library-access.ts, app/(app)/account/finish).
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
  const isResend = body?.resend === true;

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
  }

  try {
    const url = new URL(request.url);
    const returnTo = slug ? `/docs/${slug}` : "/account/library";
    const callbackURL = `${url.origin}/account/finish?returnTo=${encodeURIComponent(returnTo)}`;
    const { error } = await auth.signIn.magicLink({ email, callbackURL });
    if (error) {
      console.error("Magic link sign-in failed:", error);
      return NextResponse.json({ error: "Could not send the link." }, { status: 502 });
    }
  } catch (error) {
    console.error("Magic link sign-in threw:", error);
    return NextResponse.json({ error: "Could not send the link." }, { status: 502 });
  }

  // Mirror to the same lead-tracking Bobby already relies on for every
  // other signup point — best-effort, never fails the request.
  if (!isResend) {
    const source = slug ? `deep-dive-gate-account:${slug}` : "homepage-guide-library-cta";
    const sheetId = process.env.INTEREST_SIGNUPS_SHEET_ID;
    if (sheetId) {
      try {
        await appendSheetRow(sheetId, SHEET_TAB, [email, source, new Date().toISOString()]);
      } catch (error) {
        console.error("Failed to mirror account-gate signup to Google Sheet:", error);
      }
    }
    try {
      await sendNotificationEmail({
        subject: "New Long Guide account started",
        text: slug
          ? `${email} started an account after reading "${slug}" for free.`
          : `${email} started an account from the homepage's guide-library CTA.`,
      });
    } catch (error) {
      console.error("Failed to send account-gate notification email:", error);
    }
  }

  return NextResponse.json({ ok: true });
}
