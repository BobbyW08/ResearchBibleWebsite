import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { PageContainer } from "@/components/layout/page-container";
import { getShortGuide } from "@/lib/short-guides-reader";

type PageProps = { params: Promise<{ slug: string }> };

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

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        <PageContainer className="py-12 lg:py-16">
          <nav className="mb-6 text-sm text-muted-foreground">
            <Link href="/parent-guides/quick" className="hover:text-foreground transition-colors">
              Quick Guides
            </Link>
            <span className="mx-2">/</span>
            <span>{doc.title}</span>
          </nav>

          <h1 className="font-heading text-3xl font-medium tracking-tight sm:text-4xl">
            {doc.title}
          </h1>

          {doc.longGuide && (
            <p className="mt-3 text-sm text-muted-foreground">
              Full background:{" "}
              <Link
                href={`/parent-guides/long/${doc.longGuide.slug}`}
                className="font-medium text-secondary"
              >
                {doc.longGuide.title}
              </Link>
            </p>
          )}

          {doc.stats && doc.stats.length > 0 && (
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {doc.stats.map((stat, i) => (
                <div key={i} className="rounded-lg border border-border p-4 text-center">
                  <p className="font-heading text-2xl font-medium text-primary">{stat.value}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          )}

          {doc.decisionTree ? (
            <article className="prose prose-neutral mt-10 max-w-none dark:prose-invert">
              <h2 className="font-heading text-xl font-medium">What to do</h2>
              <BlocksRenderer
                content={doc.decisionTree as unknown as Parameters<typeof BlocksRenderer>[0]["content"]}
              />
            </article>
          ) : null}

          {doc.checklist && doc.checklist.length > 0 && (
            <div className="mt-10">
              <h2 className="font-heading text-xl font-medium">Checklist</h2>
              <ul className="mt-4 space-y-2">
                {doc.checklist.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="mt-1 h-4 w-4 flex-shrink-0 rounded border border-border" />
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {doc.whenToGetHelpBody ? (
            <article className="prose prose-neutral mt-10 max-w-none dark:prose-invert">
              <h2 className="font-heading text-xl font-medium">When to get help</h2>
              <BlocksRenderer
                content={
                  doc.whenToGetHelpBody as unknown as Parameters<typeof BlocksRenderer>[0]["content"]
                }
              />
              {doc.whenToGetHelpLink && (
                <p>
                  <Link href={doc.whenToGetHelpLink.href} className="font-medium text-secondary">
                    {doc.whenToGetHelpLink.label}
                  </Link>
                </p>
              )}
            </article>
          ) : null}
        </PageContainer>
      </main>
      <Footer />
    </div>
  );
}
