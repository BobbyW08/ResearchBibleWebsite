import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { PageContainer } from "@/components/layout/page-container";
import { getPayloadClient } from "@/lib/payload-client";
import DeepDiveGate from "@/components/marketing/deep-dive-gate";
import DeepDiveActions from "@/components/marketing/deep-dive-actions";
import DeepDiveFeedback from "@/components/marketing/deep-dive-feedback";
import { OPEN_TEASER_DEEP_DIVE_SLUGS } from "@/lib/deep-dive-gate";
import { injectAdhComponents } from "@/lib/adhd-content";
import { checkFullAccessAndMarkRead } from "@/lib/library-access";

export const metadata: Metadata = {
  title: "Understanding ADHD | Peer Parent Support",
  description:
    "A research-backed deep dive into ADHD — how it works, what the evidence says, and practical strategies for parents.",
  alternates: { canonical: "/docs/adhd" },
};

// Renders the "adhd-component-marker" blocks that injectAdhComponents() swaps
// in for "[COMPONENT: X]" marker paragraphs. Not part of @strapi/blocks-react-renderer's
// known RootNode union, so this is wired in via its `blocks` prop (keyed by
// a custom block type) rather than the Node["type"]-typed overrides it ships with.
type AdhdMarkerBlockProps = { injectionIndex?: number };

export default async function AdhhdPage() {
  let rawBody: unknown = null;
  let docTitle = "Understanding ADHD";

  try {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: "deep-dives",
      where: { and: [{ slug: { equals: "adhd" } }, { _status: { equals: "published" } }] },
      limit: 1,
      depth: 0,
    });
    if (docs.length > 0) {
      const doc = docs[0] as unknown as { title: string; body: unknown };
      docTitle = doc.title;
      rawBody = doc.body;
    }
  } catch {
    notFound();
  }

  const { data: processedBody, injections } = injectAdhComponents(rawBody);
  const hasFullAccess = await checkFullAccessAndMarkRead("adhd");

  const blocksOverride = {
    "adhd-component-marker": ({ injectionIndex }: AdhdMarkerBlockProps) => {
      const injection = injectionIndex !== undefined ? injections[injectionIndex] : undefined;
      if (!injection) return null;
      const Component = injection.Component;
      return <Component key={injection.key} />;
    },
  };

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
                  {processedBody.length > 0 ? (
                    <BlocksRenderer
                      content={processedBody as unknown as Parameters<typeof BlocksRenderer>[0]["content"]}
                      blocks={blocksOverride as unknown as Parameters<typeof BlocksRenderer>[0]["blocks"]}
                    />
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
