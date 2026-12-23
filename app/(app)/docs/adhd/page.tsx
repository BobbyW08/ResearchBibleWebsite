import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { PageContainer } from "@/components/layout/page-container";
import { getDeepDive } from "@/lib/deep-dives-reader";
import AdhdBlocks from "@/components/marketing/adhd-blocks";
import DeepDiveGate from "@/components/marketing/deep-dive-gate";
import DeepDiveActions from "@/components/marketing/deep-dive-actions";
import DeepDiveFeedback from "@/components/marketing/deep-dive-feedback";
import { OPEN_TEASER_DEEP_DIVE_SLUGS } from "@/lib/deep-dive-gate";
import { checkFullAccessAndMarkRead } from "@/lib/library-access";

export const metadata: Metadata = {
  title: "Understanding ADHD | Peer Parent Support",
  description:
    "A research-backed deep dive into ADHD — how it works, what the evidence says, and practical strategies for parents.",
  alternates: { canonical: "/docs/adhd" },
};

export default async function AdhhdPage() {
  let rawBody: unknown = null;
  let docTitle = "Understanding ADHD";

  try {
    const doc = await getDeepDive("adhd");
    if (doc) {
      docTitle = doc.title;
      rawBody = doc.body;
    }
  } catch {
    notFound();
  }

  const hasFullAccess = await checkFullAccessAndMarkRead("adhd");

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        <PageContainer className="py-12 lg:py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[2fr_1fr] lg:gap-14">
            <div>
              <nav className="mb-6 text-sm text-muted-foreground">
                <Link href="/docs" className="hover:text-foreground transition-colors">
                  Deep Dives
                </Link>
                <span className="mx-2">/</span>
                <span>{docTitle}</span>
              </nav>

              <div className="flex items-start justify-between gap-4">
                <h1 className="font-heading text-3xl font-medium tracking-tight sm:text-4xl">
                  {docTitle}
                </h1>
                <DeepDiveActions title={docTitle} slug="adhd" />
              </div>

              <article className="prose prose-neutral mt-8 max-w-none dark:prose-invert">
                <DeepDiveGate
                  slug="adhd"
                  isOpenTeaser={OPEN_TEASER_DEEP_DIVE_SLUGS.includes("adhd")}
                  hasFullAccess={hasFullAccess}
                >
                  {Array.isArray(rawBody) && rawBody.length > 0 ? (
                    <AdhdBlocks body={rawBody} />
                  ) : (
                    <p className="text-muted-foreground">
                      ADHD deep dive content is being migrated. Check back soon.
                    </p>
                  )}
                </DeepDiveGate>
              </article>

              <DeepDiveFeedback slug="adhd" />
            </div>

            <aside className="hidden lg:block">
              <div className="sticky top-8">
                <Link
                  href="/docs"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  &larr; All deep dives
                </Link>
              </div>
            </aside>
          </div>
        </PageContainer>
      </main>
      <Footer />
    </div>
  );
}
