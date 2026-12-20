import { NOTIFY_FROM_EMAIL, NOTIFY_TO_EMAIL } from "@/lib/links";

// Best-effort transactional email via Resend. Needs RESEND_API_KEY set and
// the peerparentsupport.org sending domain verified in Resend — until both
// are true this silently no-ops rather than failing the request it's called
// from. Recipient defaults to bobby@peerparentsupport.org (NOTIFY_TO_EMAIL),
// overridable via the NOTIFY_EMAIL env var.
export async function sendNotificationEmail(params: { subject: string; text: string }) {
  if (!process.env.RESEND_API_KEY) return;

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: NOTIFY_FROM_EMAIL,
      to: NOTIFY_TO_EMAIL,
      subject: params.subject,
      text: params.text,
    });
  } catch (error) {
    console.error("Failed to send notification email:", error);
  }
}
