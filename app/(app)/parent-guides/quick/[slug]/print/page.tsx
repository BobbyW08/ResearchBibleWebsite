import { notFound } from "next/navigation";
import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import { getShortGuide } from "@/lib/short-guides-reader";

export const metadata = {
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ slug: string }> };

// Print-styled rendering of a Quick Guide - mirrors
// app/(app)/parent-guides/long/[slug]/print/page.tsx. This is the page the
// Quick Guide PDF route navigates a headless browser to and snapshots.
export default async function QuickGuidePrintPage({ params }: PageProps) {
  const { slug } = await params;

  const doc = await getShortGuide(slug);
  if (!doc) notFound();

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
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        Quick Guide
      </p>
      <h1 className="font-heading text-3xl font-medium tracking-tight">{doc.title}</h1>

      {doc.stats && doc.stats.length > 0 && (
        <div className="mt-6 grid grid-cols-3 gap-3">
          {doc.stats.map((stat, i) => (
            <div key={i} className="rounded-lg border border-border p-4 text-center">
              <p className="font-heading text-2xl font-black">{stat.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      {doc.decisionSteps && doc.decisionSteps.length > 0 ? (
        <div className="mt-6">
          <h2 className="font-heading text-xl font-bold">What to do</h2>
          <div className="mt-3 flex flex-col gap-3">
            {doc.decisionSteps.map((step, i) => (
              <div key={i} className="rounded-lg border border-border p-4">
                <p className="text-sm font-semibold">{step.question}</p>
                <p className="mt-2 text-sm">
                  <span className="font-medium">Yes:</span> {step.yesOutcome}
                </p>
                <p className="mt-1 text-sm">
                  <span className="font-medium">No:</span> {step.noOutcome}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : doc.decisionTree ? (
        <article className="prose prose-neutral mt-6 max-w-none">
          <h2>What to do</h2>
          <BlocksRenderer
            content={doc.decisionTree as unknown as Parameters<typeof BlocksRenderer>[0]["content"]}
          />
        </article>
      ) : null}

      {doc.checklist && doc.checklist.length > 0 && (
        <div className="mt-6">
          <h2 className="font-heading text-xl font-bold">Checklist</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {doc.checklist.map((item, i) => (
              <li key={i} className="text-sm">
                ☐ {item.text}
              </li>
            ))}
          </ul>
        </div>
      )}

      {doc.whenToGetHelpBody ? (
        <div className="mt-6 rounded-lg border border-border p-5">
          <h2 className="font-heading text-base font-bold">When to get more help</h2>
          <article className="prose prose-neutral prose-sm mt-2 max-w-none">
            <BlocksRenderer
              content={
                doc.whenToGetHelpBody as unknown as Parameters<typeof BlocksRenderer>[0]["content"]
              }
            />
          </article>
        </div>
      ) : null}

      <p className="print-guide-footer">
        peerparentsupport.org/parent-guides/quick/{slug} &middot; generated{" "}
        {new Date().toLocaleDateString("en-US")}
      </p>
    </main>
  );
}
