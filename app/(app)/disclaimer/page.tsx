import type { Metadata } from "next";
import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { PageContainer } from "@/components/layout/page-container";
import { getDisclaimer } from "@/lib/disclaimer-reader";

export const metadata: Metadata = {
  title: "Disclaimer | Peer Parent Support",
  alternates: { canonical: "/disclaimer" },
};

export default async function DisclaimerPage() {
  const doc = await getDisclaimer();

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        <PageContainer className="py-12 lg:py-16">
          <h1 className="font-heading text-3xl font-medium tracking-tight">
            {doc?.title ?? "Disclaimer"}
          </h1>
          {doc?.lastUpdated && (
            <p className="mt-2 text-xs text-muted-foreground">
              Last updated {new Date(doc.lastUpdated).toLocaleDateString("en-US")}
            </p>
          )}
          <article className="prose prose-neutral mt-8 max-w-none dark:prose-invert">
            {doc?.body ? (
              <BlocksRenderer content={doc.body as unknown as Parameters<typeof BlocksRenderer>[0]["content"]} />
            ) : (
              <p className="text-muted-foreground">Content coming soon.</p>
            )}
          </article>
        </PageContainer>
      </main>
      <Footer />
    </div>
  );
}
