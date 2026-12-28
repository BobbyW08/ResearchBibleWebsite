import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { getShortGuide, getAllShortGuides } from "@/lib/short-guides-reader";

type PageProps = { params: Promise<{ slug: string }> };

const PILLAR_LABELS: Record<string, string> = {
  stabilize: "Stabilize",
  connect: "Connect",
  structure: "Structure",
  adapt: "Adapt",
};
const PILLAR_PILL_CLASSES: Record<string, string> = {
  stabilize: "bg-red-100 text-red-700",
  connect: "bg-green-100 text-green-800",
  structure: "bg-amber-100 text-amber-800",
  adapt: "bg-blue-100 text-blue-800",
};
// Rotates through the brand palette for the stat tiles, matching the
// wireframe's red/green/blue number treatment (not tied to any particular
// stat's meaning - just a visual rhythm across however many tiles exist).
const STAT_COLOR_CLASSES = ["text-primary", "text-green-700", "text-blue-700"];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const doc = await getShortGuide(slug);
  if (!doc) return {};
  return {
    title: doc.title,
    alternates: { canonical: `/parent-guides/quick/${slug}` },
    robots: { index: !doc.noindex, follow: !doc.noindex },
  };
}

export default async function QuickGuidePage({ params }: PageProps) {
  const { slug } = await params;
  const doc = await getShortGuide(slug);
  if (!doc) notFound();

  const allGuides = await getAllShortGuides();
  const related = allGuides
    .filter((g) => g.slug !== slug && g.pillar === doc.pillar)
    .slice(0, 4);

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-border">
          <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-4 text-[13px] text-muted-foreground sm:px-8">
            <Link href="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <span>/</span>
            {doc.longGuide ? (
              <Link
                href={`/parent-guides/long/${doc.longGuide.slug}`}
                className="hover:text-foreground transition-colors"
              >
                {doc.longGuide.title}
              </Link>
            ) : (
              <Link href="/parent-guides/quick" className="hover:text-foreground transition-colors">
                Quick Guides
              </Link>
            )}
            <span>/</span>
            <span className="font-semibold text-foreground">Quick Guide</span>
          </div>
        </div>

        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8 lg:py-14">
          {/* Header + stub action buttons */}
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                  Quick Guide
                </span>
                {doc.pillar && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${PILLAR_PILL_CLASSES[doc.pillar] ?? ""}`}
                  >
                    {PILLAR_LABELS[doc.pillar] ?? doc.pillar}
                  </span>
                )}
              </div>
              <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
                {doc.title}
              </h1>
              {doc.longGuide && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Full background:{" "}
                  <Link
                    href={`/parent-guides/long/${doc.longGuide.slug}`}
                    className="font-medium text-secondary"
                  >
                    {doc.longGuide.title}
                  </Link>
                </p>
              )}
            </div>
            {/* No PDF pipeline exists yet for Quick Guides specifically (the
                existing one is Long-Guide-only), and there's no sign-in gate
                to point this at either - Quick Guides are always free, per
                lib/deep-dive-gate.ts. Stubbed disabled rather than wired to
                either. */}
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                disabled
                title="PDF export coming soon"
                className="rounded border border-border px-4 py-2 text-sm font-semibold text-muted-foreground opacity-60"
              >
                Download PDF
              </button>
              <button
                type="button"
                disabled
                title="Coming soon"
                className="rounded border border-border px-4 py-2 text-sm font-semibold text-muted-foreground opacity-60"
              >
                Share
              </button>
            </div>
          </div>

          {/* Stats */}
          {doc.stats && doc.stats.length > 0 && (
            <div className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3">
              {doc.stats.map((stat, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-border p-5 text-center"
                >
                  <p
                    className={`font-heading text-3xl font-black ${STAT_COLOR_CLASSES[i % STAT_COLOR_CLASSES.length]}`}
                  >
                    {stat.value}
                  </p>
                  <p className="mt-1.5 text-xs leading-snug text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          )}

          {/* What to do */}
          {doc.decisionTree ? (
            <div className="mt-10 rounded-lg border border-border p-6">
              <article className="prose prose-neutral max-w-none dark:prose-invert">
                <h2 className="font-heading text-xl font-bold">What to do</h2>
                <BlocksRenderer
                  content={doc.decisionTree as unknown as Parameters<typeof BlocksRenderer>[0]["content"]}
                />
              </article>
            </div>
          ) : null}

          {/* Checklist */}
          {doc.checklist && doc.checklist.length > 0 && (
            <div className="mt-10">
              <h2 className="font-heading text-xl font-bold">Checklist</h2>
              <div className="mt-4 rounded-lg border border-border p-5">
                <ul className="flex flex-col gap-3.5">
                  {doc.checklist.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-border"
                      />
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* When to get more help */}
          {doc.whenToGetHelpBody ? (
            <div className="mt-10 rounded-lg bg-brand-black p-7 text-white">
              <h2 className="font-heading text-base font-bold text-brand-red-bright">
                When to get more help
              </h2>
              <article className="prose prose-invert prose-sm mt-3 max-w-none">
                <BlocksRenderer
                  content={
                    doc.whenToGetHelpBody as unknown as Parameters<typeof BlocksRenderer>[0]["content"]
                  }
                />
              </article>
              {doc.whenToGetHelpLink && (
                <Link
                  href={doc.whenToGetHelpLink.href}
                  className="mt-3 inline-block text-sm font-semibold text-white underline"
                >
                  {doc.whenToGetHelpLink.label}
                </Link>
              )}
            </div>
          ) : null}

          {/* Related Quick Guides */}
          {related.length > 0 && (
            <div className="mt-12 border-t border-border pt-8">
              <p className="font-heading text-sm font-bold">Related Quick Guides</p>
              <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                {related.map((g) => (
                  <Link
                    key={g.slug}
                    href={`/parent-guides/quick/${g.slug}`}
                    className="rounded-lg border border-border p-3.5 text-sm font-bold hover:border-primary hover:bg-primary/5 transition-colors"
                  >
                    {g.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
