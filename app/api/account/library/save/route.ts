import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { getPayloadClient } from "@/lib/payload-client";

// Toggles a Long Guide slug on VisitorProfiles.savedSlugs (the Member
// Library's star). Idempotent either direction: posting an already-saved
// slug unsaves it.
export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
  if (!slug) return NextResponse.json({ error: "A guide slug is required" }, { status: 400 });

  const payload = await getPayloadClient();

  const { docs } = await payload.find({
    collection: "visitor-profiles",
    where: { userId: { equals: session.user.id } },
    limit: 1,
  });

  const profile = docs[0] as { id: string | number; savedSlugs?: { slug: string }[] } | undefined;
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  const savedSlugs = (profile.savedSlugs ?? []).map((s) => s.slug);
  const saved = !savedSlugs.includes(slug);
  const nextSlugs = saved ? [...savedSlugs, slug] : savedSlugs.filter((s) => s !== slug);

  await payload.update({
    collection: "visitor-profiles",
    id: profile.id,
    data: { savedSlugs: nextSlugs.map((s) => ({ slug: s })) },
  });

  return NextResponse.json({ ok: true, saved });
}
