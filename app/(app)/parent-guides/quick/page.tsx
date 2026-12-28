import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { getAllShortGuides } from "@/lib/short-guides-reader";

export const metadata: Metadata = {
  title: "Quick Guides | Peer Parent Support",
  description: "Fast, practical reference guides — the quick-answer companion to the Parent Guides.",
  alternates: { canonical: "/parent-guides/quick" },
};

const PILLAR_ORDER = ["stabilize", "connect", "structure", "adapt"] as const;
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

export default async function QuickGuidesIndexPage() {
  const guides = await getAllShortGuides();
  const grouped: Record<string, typeof guides> = {};
  for (const guide of guides) {
    if (!grouped[guide.pillar]) grouped[guide.pillar] = [];
    grouped[guide.pillar].push(guide);
  }

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-border">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 text-[13px] text-muted-foreground sm:px-8">
            <Link href="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-foreground">Quick Guides</span>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 lg:py-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Quick Guides
          </p>
          <h1 className="mt-3 font-heading text-3xl font-medium tracking-tight sm:text-4xl">
            One page, for the moment you&apos;re in.
          </h1>
          <p className="mt-3 max-w-xl font-subtitle text-base leading-relaxed text-muted-foreground">
            Stats, a decision tree, and a checklist, free to read, no account needed. Every Quick
            Guide links back to its full Parent Guide for the deeper breakdown.
          </p>

          <div className="mt-12 flex flex-col gap-12">
            {PILLAR_ORDER.map((pillar) => {
              const topics = grouped[pillar] ?? [];
              if (topics.length === 0) return null;
              return (
                <section key={pillar}>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${PILLAR_PILL_CLASSES[pillar]}`}
                  >
                    {PILLAR_LABELS[pillar]}
                  </span>
                  <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {topics.map((topic) => (
                      <Link
                        key={topic.slug}
                        href={`/parent-guides/quick/${topic.slug}`}
                        className="group rounded-lg border border-border p-4.5 hover:border-primary hover:bg-primary/5 transition-colors"
                      >
                        <p className="font-heading text-[15px] font-bold leading-snug group-hover:text-primary transition-colors">
                          {topic.title}
                        </p>
                      </Link>
                    ))}
                  </div>
                </section>
              );
            })}
            {guides.length === 0 && (
              <p className="text-sm text-muted-foreground">No quick guides available yet.</p>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
