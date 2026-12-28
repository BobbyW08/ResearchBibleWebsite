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
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 lg:py-16">
          <h1 className="font-heading text-3xl font-medium tracking-tight">Quick Guides</h1>
          <p className="mt-3 text-base text-muted-foreground max-w-xl">
            Fast, practical reference — stats, a decision tree, and a checklist for the moment
            you&apos;re in.
          </p>

          <div className="mt-12 space-y-12">
            {PILLAR_ORDER.map((pillar) => {
              const topics = grouped[pillar] ?? [];
              if (topics.length === 0) return null;
              return (
                <section key={pillar}>
                  <h2 className="font-subtitle text-sm font-bold uppercase tracking-widest text-muted-foreground">
                    {PILLAR_LABELS[pillar]}
                  </h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {topics.map((topic) => (
                      <Link
                        key={topic.slug}
                        href={`/parent-guides/quick/${topic.slug}`}
                        className="group rounded-lg border border-border p-4 hover:border-primary hover:bg-primary/5 transition-colors"
                      >
                        <p className="font-heading text-sm font-medium leading-snug group-hover:text-primary transition-colors">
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
