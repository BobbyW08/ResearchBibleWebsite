import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { getPayloadClient } from "@/lib/payload-client";
import { getAllLongGuides } from "@/lib/long-guides-reader";
import { getAllShortGuidesWithLongGuide } from "@/lib/short-guides-reader";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { PageContainer } from "@/components/layout/page-container";
import { buttonVariants } from "@/components/ui/button";
import MemberLibraryBoard, {
  type LibraryCatalogEntry,
} from "@/components/marketing/account/member-library-board";
import LibraryFeedbackWidget from "@/components/marketing/account/library-feedback-widget";
import { CAL_COM_INTRO_CALL_URL } from "@/lib/links";

export const metadata: Metadata = {
  title: "My Library",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

// The full Long Guide catalog, cross-referenced against this visitor's
// read/saved state (VisitorProfiles.readSlugs/savedSlugs/readShortSlugs) -
// every guide in the library, not just the ones they've opened. The
// progress count is Long Guide reads plus Quick Guide reads together,
// matching MemberLibrary.dc.html's "X of 72 read" - 72 only once every
// Long Guide has a Quick Guide pair; today it's however many of each
// actually exist.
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
    | {
        readSlugs?: { slug: string }[];
        readShortSlugs?: { slug: string }[];
        savedSlugs?: { slug: string }[];
        status?: string;
      }
    | undefined;
  if (!profile) redirect("/welcome");
  if (profile.status === "suspended") redirect("/sign-in?error=suspended");

  const readSlugs = new Set((profile.readSlugs ?? []).map((r) => r.slug));
  const readShortSlugs = new Set((profile.readShortSlugs ?? []).map((r) => r.slug));
  const savedSlugs = (profile.savedSlugs ?? []).map((s) => s.slug);

  const [longGuides, shortGuides] = await Promise.all([
    getAllLongGuides(),
    getAllShortGuidesWithLongGuide(),
  ]);
  const longSlugsWithQuickGuide = new Set(
    shortGuides.map((g) => g.longGuide?.slug).filter((s): s is string => Boolean(s)),
  );

  const catalog: LibraryCatalogEntry[] = longGuides.map((g) => ({
    slug: g.slug,
    title: g.title,
    pillar: g.pillar,
    hasQuickGuide: longSlugsWithQuickGuide.has(g.slug),
    read: readSlugs.has(g.slug),
  }));

  const totalCount = catalog.length;
  const totalReadableCount = longGuides.length + shortGuides.length;
  const shortReadCount = shortGuides.filter((g) => readShortSlugs.has(g.slug)).length;
  const readCount = catalog.filter((g) => g.read).length + shortReadCount;
  const progressPct =
    totalReadableCount > 0 ? Math.round((readCount / totalReadableCount) * 100) : 0;

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        <PageContainer className="py-16 lg:py-20">
          <h1 className="font-heading text-3xl font-medium tracking-tight">Your guide library</h1>
          <p className="mt-3 text-base text-muted-foreground">
            Every Long Guide, with its Quick Guide pair where one exists. {savedSlugs.length} of{" "}
            {totalCount} saved.
          </p>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <div className="flex-1 rounded-lg border border-border bg-card p-5">
              <p className="font-heading text-sm font-medium text-foreground">
                Your progress — {readCount} of {totalReadableCount} read
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
            <LibraryFeedbackWidget />
          </div>

          {catalog.length === 0 ? (
            <div className="mt-10 rounded-lg border border-border bg-card p-8 text-center">
              <p className="text-base text-muted-foreground">
                Nothing here yet.{" "}
                <Link href="/parent-guides/long" className="font-medium text-secondary">
                  Browse the Long Guide library
                </Link>{" "}
                to get started.
              </p>
            </div>
          ) : (
            <MemberLibraryBoard catalog={catalog} initialSavedSlugs={savedSlugs} />
          )}
        </PageContainer>

        <div className="bg-brand-gradient py-16 text-center text-white sm:py-20">
          <div className="mx-auto max-w-xl px-4 sm:px-8">
            <h2 className="font-heading text-2xl font-medium tracking-tight sm:text-3xl">
              Reading on your own only gets you so far.
            </h2>
            <p className="mt-3 text-sm text-white/80">
              Book a free 30-minute call to talk through your specific situation.
            </p>
            <div className="mt-7">
              <Link
                href={CAL_COM_INTRO_CALL_URL}
                className={buttonVariants({ size: "lg", variant: "secondary" })}
              >
                Book a free call →
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
