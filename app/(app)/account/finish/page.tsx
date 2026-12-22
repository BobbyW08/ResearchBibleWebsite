import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { getPayloadClient } from "@/lib/payload-client";

export const metadata: Metadata = {
  title: "Finishing your account",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

const DEFAULT_ROLE = "parent";

// Landing page after a Long Guide visitor clicks their magic-link email.
// Lazily creates the VisitorProfiles row (same default-role rule as
// lib/library-access.ts, kept in sync deliberately) so a Long-Guide-only
// signup never gets routed through the Community/Courses role picker
// first, then sends them back to the guide they were reading.
export default async function FinishAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/sign-in");

  const user = session.user as { id: string; email?: string };

  try {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: "visitor-profiles",
      where: { userId: { equals: user.id } },
      limit: 1,
    });

    if (docs.length === 0) {
      await payload.create({
        collection: "visitor-profiles",
        data: {
          userId: user.id,
          userRole: DEFAULT_ROLE,
          displayName: (user.email?.split("@")[0] ?? "").slice(0, 50),
          status: "active",
        },
      });
    }
  } catch {
    // If Payload hiccups here, still send them on — lib/library-access.ts
    // will create the profile on the next Deep Dive visit if this failed.
  }

  const { returnTo } = await searchParams;
  // Same open-redirect guard as /sign-in: only internal paths.
  const safe =
    typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//")
      ? returnTo
      : "/account/library";
  redirect(safe);
}
