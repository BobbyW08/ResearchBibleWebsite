import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { getPayloadClient } from "@/lib/payload-client";
import { getDashboardSlugs } from "@/lib/dashboard-data";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { PageContainer } from "@/components/layout/page-container";

export const metadata: Metadata = {
  title: "My Library",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

type DeepDiveDoc = { slug: string; title: string; description?: string | null };

// Every Long Guide this visitor has opened while signed in
// (VisitorProfiles.readSlugs, written by lib/library-access.ts). A finished
// account is what unlocks reading beyond the one free guide, and this page
// is the payoff for finishing it: your guides, from any device.
export default async function MemberLibraryPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/sign-in?returnTo=/account/library");

  const user = session.user as { id: string };
  const payload = await getPayloadClient();

  const { docs: profileDocs } = await payload.find({
    collection: "visitor-profiles",
    where: { userId: { equals: user.id } },
    limit: 1,
  });
  const profile = profileDocs[0] as
    | { readSlugs?: { slug: string }[]; status?: string }
    | undefined;
  if (!profile) redirect("/welcome");
  if (profile.status === "suspended") redirect("/sign-in?error=suspended");

  const readSlugs = (profile.readSlugs ?? []).map((r) => r.slug);

  let guides: DeepDiveDoc[] = [];
  if (readSlugs.length > 0) {
    const { docs } = await payload.find({
      collection: "deep-dives",
      where: { slug: { in: readSlugs } },
      limit: readSlugs.length,
      depth: 0,
    });
    guides = docs as unknown as DeepDiveDoc[];
  }

  const dashboardSlugs = new Set(await getDashboardSlugs().catch(() => []));

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        <PageContainer className="py-16 lg:py-20">
          <h1 className="font-heading text-3xl font-medium tracking-tight">My Library</h1>
          <p className="mt-3 text-base text-muted-foreground">
            Every Long Guide you&apos;ve opened, in one place — available from any device now
            that you&apos;re signed in.
          </p>

          {guides.length === 0 ? (
            <div className="mt-12 rounded-lg border border-border bg-card p-8 text-center">
              <p className="text-base text-muted-foreground">
                Nothing here yet.{" "}
                <Link href="/docs" className="font-medium text-secondary">
                  Browse the Long Guide library
                </Link>{" "}
                to get started.
              </p>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {guides.map((guide) => (
                <Link
                  key={guide.slug}
                  href={`/docs/${guide.slug}`}
                  className="flex flex-col gap-2 rounded-lg border border-border bg-card p-5 transition hover:border-primary/40"
                >
                  <h2 className="font-heading text-base font-medium text-foreground">
                    {guide.title}
                  </h2>
                  {guide.description && (
                    <p className="text-sm text-muted-foreground">{guide.description}</p>
                  )}
                  {dashboardSlugs.has(guide.slug) && (
                    <span className="mt-1 text-xs font-medium text-secondary">
                      + Quick Guide available
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </PageContainer>
      </main>
      <Footer />
    </div>
  );
}
