import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { PageContainer } from "@/components/layout/page-container";
import { getBlogPost } from "@/lib/blog-posts-reader";

type PageProps = { params: Promise<{ slug: string }> };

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
        <PageContainer className="py-12 lg:py-16">
          <nav className="mb-6 text-sm text-muted-foreground">
            <Link href="/blog" className="hover:text-foreground transition-colors">
              Blog
            </Link>
            <span className="mx-2">/</span>
            <span>{doc.title}</span>
          </nav>

          {doc.category && (
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              {doc.category}
            </p>
          )}
          <h1 className="mt-1 font-heading text-3xl font-medium tracking-tight sm:text-4xl">
            {doc.title}
          </h1>

          {doc.sourceTitle && (
            <p className="mt-3 text-sm text-muted-foreground">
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

          <p className="mt-6 text-base text-muted-foreground">{doc.synopsis}</p>

          <article className="prose prose-neutral mt-8 max-w-none dark:prose-invert">
            <h2 className="font-heading text-xl font-medium">My take</h2>
            <BlocksRenderer content={doc.take as unknown as Parameters<typeof BlocksRenderer>[0]["content"]} />
          </article>
        </PageContainer>
      </main>
      <Footer />
    </div>
  );
}
