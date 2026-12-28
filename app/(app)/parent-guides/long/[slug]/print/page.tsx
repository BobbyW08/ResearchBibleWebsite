import { notFound } from "next/navigation";
import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import { getLongGuide } from "@/lib/long-guides-reader";

export const metadata = {
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ slug: string }> };

// Print-styled rendering of a Long Guide, with no header/footer/sidebar
// chrome from the site's normal layout. This is the page the PDF route
// (app/api/parent-guides/long/[slug]/pdf/route.ts) navigates a headless
// browser to and snapshots as a PDF. Also reachable directly as a plain
// "open this in a new tab and print from the browser" fallback.
//
// This still renders inside the shared root layout (app/(app)/layout.tsx
// doubles as the Next.js root layout here — there's no separate top-level
// app/layout.tsx), so it inherits the <html>/<body> wrapper, fonts, and
// analytics scripts, but not Header/Footer, since those are added per-page
// rather than in the root layout.
//
// Mirrors the main /parent-guides/long/[slug] page's actual content policy:
// that page's email gate (components/marketing/deep-dive-gate.tsx) is
// explicitly cosmetic only ("nothing here protects against reading the HTML
// directly, by design") — full content is always server-rendered for SEO.
// So this route renders the full body unconditionally too, rather than
// inventing a stricter gate the live page doesn't actually have.
export default async function LongGuidePrintPage({ params }: PageProps) {
  const { slug } = await params;

  let title = "";
  let description: string | null | undefined = null;
  let body: unknown = null;

  try {
    const doc = await getLongGuide(slug);
    if (!doc) notFound();
    title = doc.title;
    description = doc.description;
    body = doc.body;
  } catch {
    notFound();
  }

  return (
    <main className="print-guide mx-auto max-w-[7.5in] px-10 py-10">
      <style>{`
        @page { margin: 0.75in; }
        .print-guide-footer {
          margin-top: 2rem;
          padding-top: 1rem;
          border-top: 1px solid #e5e5e5;
          font-size: 0.75rem;
          color: #6b7280;
        }
      `}</style>
      <h1 className="font-heading text-3xl font-medium tracking-tight">{title}</h1>
      {description && <p className="mt-2 text-base text-muted-foreground">{description}</p>}
      <article className="prose prose-neutral mt-6 max-w-none">
        {!Array.isArray(body) || body.length === 0 ? (
          <p className="text-muted-foreground">Content coming soon.</p>
        ) : (
          <BlocksRenderer content={body as Parameters<typeof BlocksRenderer>[0]["content"]} />
        )}
      </article>
      <p className="print-guide-footer">
        peerparentsupport.org/parent-guides/long/{slug} &middot; generated{" "}
        {new Date().toLocaleDateString("en-US")}
      </p>
    </main>
  );
}
