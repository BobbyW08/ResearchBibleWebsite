import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { getBlogPost } from "@/lib/blog-posts-reader";

type PageProps = { params: Promise<{ slug: string }> };

function formatDate(iso?: string) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const doc = await getBlogPost(slug);
  if (!doc) return {};
  return {
    title: doc.title,
    description: doc.synopsis,
    alternates: { canonical: `/blog/${slug}` },
    robots: { index: !doc.noindex, follow: !doc.noindex },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const doc = await getBlogPost(slug);
  if (!doc) notFound();

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        <div className="border-b border-border">
          <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-4 text-[13px] text-muted-foreground sm:px-8">
            <Link href="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/blog" className="hover:text-foreground transition-colors">
              Blog
            </Link>
            <span>/</span>
            <span className="truncate font-semibold text-foreground">{doc.title}</span>
          </div>
        </div>

        <div className="mx-auto max-w-2xl px-4 py-12 sm:px-8 lg:py-16">
          <div className="flex items-center gap-2">
            {doc.alsoOnSubstack && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                ● Also on Substack
              </span>
            )}
            {doc.category && (
              <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                {doc.category}
              </span>
            )}
            {formatDate(doc.createdAt) && (
              <span className="text-xs text-muted-foreground">{formatDate(doc.createdAt)}</span>
            )}
          </div>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            {doc.title}
          </h1>

          {doc.sourceTitle && (
            <p className="mt-4 text-sm text-muted-foreground">
              Source:{" "}
              {doc.sourceUrl ? (
                <a
                  href={doc.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-secondary"
                >
                  {doc.sourceTitle}
                </a>
              ) : (
                doc.sourceTitle
              )}
            </p>
          )}

          <p className="mt-6 font-subtitle text-lg leading-relaxed text-muted-foreground">
            {doc.synopsis}
          </p>

          <article className="prose prose-neutral mt-8 max-w-none border-t border-border pt-8 dark:prose-invert">
            <h2 className="font-heading text-xl font-bold">My take</h2>
            <BlocksRenderer content={doc.take as unknown as Parameters<typeof BlocksRenderer>[0]["content"]} />
          </article>

          <div className="mt-10">
            <Link href="/blog" className="text-sm font-semibold text-primary">
              ← Back to Blog
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
