import type { Metadata } from "next";
import Link from "next/link";
import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { getDisclaimer } from "@/lib/disclaimer-reader";

export const metadata: Metadata = {
  title: "Disclaimer | Peer Parent Support",
  alternates: { canonical: "/disclaimer" },
};

// Styled to match the redesign's single-article pattern (see
// blog/[slug]/page.tsx): narrow breadcrumb bar, eyebrow + title, prose body.
export default async function DisclaimerPage() {
  const doc = await getDisclaimer();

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
            <span className="font-semibold text-foreground">Disclaimer</span>
          </div>
        </div>

        <div className="mx-auto max-w-2xl px-4 py-12 sm:px-8 lg:py-16">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">
            Legal
          </span>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            {doc?.title ?? "Disclaimer"}
          </h1>
          {doc?.lastUpdated && (
            <p className="mt-3 text-xs text-muted-foreground">
              Last updated {new Date(doc.lastUpdated).toLocaleDateString("en-US")}
            </p>
          )}

          <article className="prose prose-neutral mt-8 max-w-none border-t border-border pt-8 dark:prose-invert">
            {doc?.body ? (
              <BlocksRenderer content={doc.body as unknown as Parameters<typeof BlocksRenderer>[0]["content"]} />
            ) : (
              <p className="text-muted-foreground">Content coming soon.</p>
            )}
          </article>

          <div className="mt-10">
            <Link href="/" className="text-sm font-semibold text-primary">
              ← Back to Home
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
