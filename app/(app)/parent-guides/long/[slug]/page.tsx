import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { PageContainer } from "@/components/layout/page-container";
import { getLongGuide, getRelatedLongGuides } from "@/lib/long-guides-reader";
import { getShortGuideByLongGuideSlug } from "@/lib/short-guides-reader";
import DeepDiveGate from "@/components/marketing/deep-dive-gate";
import DeepDiveActions from "@/components/marketing/deep-dive-actions";
import DeepDiveFeedback from "@/components/marketing/deep-dive-feedback";
import LongGuideToc from "@/components/marketing/long-guide-toc";
import { makeHeadingBlock } from "@/components/marketing/long-guide-blocks";
import { extractHeadings } from "@/lib/blocks-toc";
import { OPEN_TEASER_DEEP_DIVE_SLUGS } from "@/lib/deep-dive-gate";
import { checkFullAccessAndMarkRead } from "@/lib/library-access";
import { PILLAR_LABELS, PILLAR_EMOJI } from "@/lib/guide-pillars";
import { buttonVariants } from "@/components/ui/button";
import { CAL_COM_INTRO_CALL_URL } from "@/lib/links";
import type { LongGuideEntry } from "@/lib/long-guides-reader";

type PageProps = { params: Promise<{ slug: string }> };

// The page reads the visitor's session (checkFullAccessAndMarkRead), so it can
// never be prerendered. Saying so matters: with generateStaticParams, any slug
// Next.js did not see at build time (every slug, if Strapi was unreachable
// then) fails with "Page changed from static to dynamic at runtime", a 500.
// Strapi responses are still cached (lib/strapi-client.ts).
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const doc = await getLongGuide(slug);
  if (!doc) return {};
  return {
    title: doc.title,
    description: doc.description ?? undefined,
    alternates: { canonical: `/parent-guides/long/${slug}` },
    robots: { index: !doc.noindex, follow: !doc.noindex },
  };
}

export default async function LongGuidePage({ params }: PageProps) {
  const { slug } = await params;

  let doc: LongGuideEntry | null = null;
  let pillarDocs: { slug: string; title: string }[] = [];
  try {
    doc = await getLongGuide(slug);
    if (doc) {
      pillarDocs = await getRelatedLongGuides(doc.pillar, doc.slug, 4);
    }
  } catch {
    notFound();
  }

  if (!doc) notFound();

  const [hasFullAccess, pairedShortGuide] = await Promise.all([
    checkFullAccessAndMarkRead(doc.slug),
    getShortGuideByLongGuideSlug(doc.slug),
  ]);

  const headings = extractHeadings(doc.body);
  const tocHeadings = headings.filter((h) => h.level === 2);
  const HeadingBlock = makeHeadingBlock(headings);

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-border">
          <PageContainer className="flex items-center gap-2 py-4 text-[13px] text-muted-foreground">
            <Link href="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/parent-guides/long" className="hover:text-foreground transition-colors">
              Guides
            </Link>
            <span>/</span>
            <span className="font-semibold text-foreground">{doc.title}</span>
          </PageContainer>
        </div>

        {/* Hero */}
        <div className="bg-brand-black py-12 text-white sm:py-14">
          <PageContainer className="flex flex-col gap-3">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-red-bright">
                {PILLAR_EMOJI[doc.pillar]} {PILLAR_LABELS[doc.pillar]} pillar · Long Guide
              </span>
              <DeepDiveActions title={doc.title} slug={doc.slug} />
            </div>
            <h1 className="font-heading text-3xl font-medium tracking-tight sm:text-4xl">
              {doc.title}
            </h1>
            {doc.description && (
              <p className="max-w-xl font-subtitle text-base text-white/80">{doc.description}</p>
            )}
          </PageContainer>
        </div>

        <PageContainer className="py-12 lg:py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
            {/* On-this-page TOC */}
            <aside className="hidden lg:block">
              <div className="sticky top-8">
                <LongGuideToc headings={tocHeadings} />
              </div>
            </aside>

            {/* Main article */}
            <div>
              <article className="prose prose-neutral max-w-none dark:prose-invert">
                <DeepDiveGate
                  slug={doc.slug}
                  isOpenTeaser={OPEN_TEASER_DEEP_DIVE_SLUGS.includes(doc.slug)}
                  hasFullAccess={hasFullAccess}
                >
                  {doc.body ? (
                    <BlocksRenderer
                      content={doc.body as unknown as Parameters<typeof BlocksRenderer>[0]["content"]}
                      blocks={{ heading: HeadingBlock }}
                    />
                  ) : (
                    <p className="text-muted-foreground">Content coming soon.</p>
                  )}
                </DeepDiveGate>
              </article>

              <DeepDiveFeedback slug={doc.slug} />

              {(pairedShortGuide || pillarDocs.length > 0) && (
                <div className="mt-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {pairedShortGuide && (
                    <Link
                      href={`/parent-guides/quick/${pairedShortGuide.slug}`}
                      className="rounded-lg border border-border bg-card p-4 transition hover:border-primary/40"
                    >
                      <p className="font-heading text-sm font-medium text-foreground">
                        {pairedShortGuide.title}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">Quick Guide pair</p>
                    </Link>
                  )}
                  {pillarDocs.slice(0, pairedShortGuide ? 1 : 2).map((related) => (
                    <Link
                      key={related.slug}
                      href={`/parent-guides/long/${related.slug}`}
                      className="rounded-lg border border-border bg-card p-4 transition hover:border-primary/40"
                    >
                      <p className="font-heading text-sm font-medium text-foreground">
                        {related.title}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Related Long Guide · {PILLAR_LABELS[doc.pillar]}
                      </p>
                    </Link>
                  ))}
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-brand-black p-7 text-white">
                <p className="font-heading text-base font-medium">
                  Want to talk through your specific situation?
                </p>
                <Link
                  href={CAL_COM_INTRO_CALL_URL}
                  className={buttonVariants({ size: "default" })}
                >
                  Book a free call
                </Link>
              </div>

              {pillarDocs.length > (pairedShortGuide ? 1 : 2) && (
                <div className="mt-10">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    More in this pillar
                  </p>
                  <ul className="mt-3 flex flex-col gap-2">
                    {pillarDocs.slice(pairedShortGuide ? 1 : 2).map((related) => (
                      <li key={related.slug}>
                        <Link
                          href={`/parent-guides/long/${related.slug}`}
                          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {related.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </PageContainer>
      </main>
      <Footer />
    </div>
  );
}
