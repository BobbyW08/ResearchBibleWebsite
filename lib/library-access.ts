import "server-only";
import { auth } from "@/lib/auth/server";
import { getPayloadClient } from "@/lib/payload-client";

const DEFAULT_ROLE = "parent";

// A visitor with a verified Neon Auth session has unlimited Long Guide
// access (the one-free-guide limit only applies before they finish an
// account — see lib/deep-dive-gate.ts). This also lazily creates their
// VisitorProfiles row with a default role on first Deep Dive visit, so
// reading a Long Guide never routes someone through the Community/Courses
// role picker first — that's a deliberate default, not an oversight; see
// docs/superpowers/specs/2026-12-22-member-library-design.md.
//
// Call this from a Deep Dive page's Server Component. It also records the
// slug as read (for the Member Library), best-effort — a failure here
// should never block the visitor from reading the guide.
export async function checkFullAccessAndMarkRead(slug: string): Promise<boolean> {
  let session: { user?: { id: string; email?: string; emailVerified?: boolean } } | null = null;
  try {
    const result = await auth.getSession();
    session = result?.data ?? null;
  } catch {
    return false;
  }

  const user = session?.user;
  if (!user?.id || !user.emailVerified) return false;

  try {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: "visitor-profiles",
      where: { userId: { equals: user.id } },
      limit: 1,
    });

    let profile = docs[0] as
      | { id: string | number; status?: string; readSlugs?: { slug: string }[] }
      | undefined;

    if (!profile) {
      profile = (await payload.create({
        collection: "visitor-profiles",
        data: {
          userId: user.id,
          userRole: DEFAULT_ROLE,
          displayName: (user.email?.split("@")[0] ?? "").slice(0, 50),
          status: "active",
        },
      })) as unknown as { id: string | number; status?: string; readSlugs?: { slug: string }[] };
    }

    if (profile.status === "suspended") return false;

    const readSlugs = (profile.readSlugs ?? []).map((r) => r.slug);
    if (!readSlugs.includes(slug)) {
      await payload.update({
        collection: "visitor-profiles",
        id: profile.id,
        data: { readSlugs: [...readSlugs.map((s) => ({ slug: s })), { slug }] },
      });
    }

    return true;
  } catch {
    // Payload/DB hiccup shouldn't block a verified visitor from reading —
    // fail open on the read-tracking, not on access itself.
    return true;
  }
}

// Quick Guides are always free (no gate) - this only records the slug as
// read, for the Member Library's progress count. Best-effort: a visitor
// without a session, or any Payload/DB hiccup, is silently a no-op.
export async function markShortGuideRead(slug: string): Promise<void> {
  let session: { user?: { id: string; emailVerified?: boolean } } | null = null;
  try {
    const result = await auth.getSession();
    session = result?.data ?? null;
  } catch {
    return;
  }

  const user = session?.user;
  if (!user?.id || !user.emailVerified) return;

  try {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: "visitor-profiles",
      where: { userId: { equals: user.id } },
      limit: 1,
    });

    const profile = docs[0] as
      | { id: string | number; status?: string; readShortSlugs?: { slug: string }[] }
      | undefined;
    if (!profile || profile.status === "suspended") return;

    const readShortSlugs = (profile.readShortSlugs ?? []).map((r) => r.slug);
    if (readShortSlugs.includes(slug)) return;

    await payload.update({
      collection: "visitor-profiles",
      id: profile.id,
      data: { readShortSlugs: [...readShortSlugs.map((s) => ({ slug: s })), { slug }] },
    });
  } catch {
    // Best-effort - never blocks reading a Quick Guide.
  }
}
