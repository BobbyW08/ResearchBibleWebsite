import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import NewsletterDialog from "@/components/marketing/newsletter-dialog";
import { buttonVariants } from "@/components/ui/button";
import { getStrapiClient, logStrapiError } from "@/lib/strapi-client";

export const metadata: Metadata = {
  title: "Parent Guides | Peer Parent Support",
  description:
    "Research-backed guides on parenting topics — organized across four pillars.",
  alternates: { canonical: "/parent-guides/long" },
};

const PILLAR_ORDER = ["stabilize", "connect", "structure", "adapt"] as const;
const PILLAR_LABELS: Record<string, string> = {
  stabilize: "Stabilize",
  connect: "Connect",
  structure: "Structure",
  adapt: "Adapt",
};
// Per-pillar tagline, matching GuidesIndex.dc.html's section subheads.
const PILLAR_TAGLINES: Record<string, string> = {
  stabilize: "Get through today",
  connect: "Build the relationship",
  structure: "Build the system",
  adapt: "Grow with it",
};
// Colored pillar-tag pill, matching the wireframe's background+text pairs
// per pillar (distinct from the plain text-color treatment used elsewhere,
// e.g. the Teen pain point sidebar's pillar labels).
const PILLAR_PILL_CLASSES: Record<string, string> = {
  stabilize: "bg-red-100 text-red-700",
  connect: "bg-green-100 text-green-800",
  structure: "bg-amber-100 text-amber-800",
  adapt: "bg-blue-100 text-blue-800",
};

type LongGuideDoc = {
  id: string;
  slug: string;
  title: string;
  pillar: string;
  description?: string | null;
};

type ShortGuideRef = {
  longGuide?: { slug: string } | null;
};

export default async function LongGuidesIndexPage() {
  const grouped: Record<string, LongGuideDoc[]> = {};
  // Slugs of Long Guides that also have a published Short Guide, so each
  // card's caption can say "Long Guide · Quick Guide" where that's true
  // instead of "Long Guide" for every card (the wireframe's own caption
  // text) — Short Guide already shipped this session at
  // /parent-guides/quick/[slug], so this is real, not aspirational.
  const slugsWithShortGuide = new Set<string>();

  try {
    const docs = await getStrapiClient().find("long-guides", {
      status: "published",
      fields: ["slug", "title", "pillar", "description"],
      sort: "createdAt:desc",
      pagination: { pageSize: 200 },
    });
    for (const doc of docs) {
      const d = doc as unknown as LongGuideDoc;
      if (!grouped[d.pillar]) grouped[d.pillar] = [];
      grouped[d.pillar].push(d);
    }
  } catch (error) {
    // Strapi not ready — show empty state
    logStrapiError("long guide index", error);
  }

  try {
    const shortGuides = await getStrapiClient().find<ShortGuideRef>("short-guides", {
      status: "published",
      fields: ["slug"],
      populate: { longGuide: { fields: ["slug"] } },
      pagination: { pageSize: 200 },
    });
    for (const sg of shortGuides) {
      if (sg.longGuide?.slug) slugsWithShortGuide.add(sg.longGuide.slug);
    }
  } catch (error) {
    logStrapiError("long guide index (short guide cross-reference)", error);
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
            <span className="font-semibold text-foreground">Parent Guides</span>
          </div>
        </div>

        {/* Intro */}
        <div className="mx-auto max-w-2xl px-4 pb-8 pt-14 sm:px-8 lg:pt-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Parent Guides
          </p>
          <h1 className="mt-3 font-heading text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
            The full research-backed library, free.
          </h1>
          <p className="mt-4 font-subtitle text-base leading-relaxed text-muted-foreground">
            Every topic has a Long Guide (the full breakdown) and, for most topics, a Quick
            Guide (a one-page summary). No sign-up required to read any of it.
          </p>
        </div>

        {/* Router fallback placeholder: the Situation Router plan's own task
            inserts <SituationRouterWidget variant="fallback" /> here, below
            the intro and above the pillar sections, matching
            GuidesIndex.dc.html's "Not sure which guide you need?" box. Not
            wired by this task — see docs/superpowers/plans/2026-12-23-
            parent-situation-router-plan.md. */}

        {/* Pillar sections */}
        <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-8 lg:pb-20">
          <div className="flex flex-col gap-12">
            {PILLAR_ORDER.map((pillar) => {
              const topics = grouped[pillar] ?? [];
              return (
                <section key={pillar}>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${PILLAR_PILL_CLASSES[pillar]}`}
                    >
                      {PILLAR_LABELS[pillar]}
                    </span>
                    <h2 className="font-heading text-xl font-medium tracking-tight sm:text-2xl">
                      {PILLAR_TAGLINES[pillar]}
                    </h2>
                  </div>
                  {topics.length === 0 ? (
                    <p className="mt-4 text-sm text-muted-foreground">
                      No topics available yet.
                    </p>
                  ) : (
                    <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {topics.map((topic) => (
                        <Link
                          key={topic.id}
                          href={`/parent-guides/long/${topic.slug}`}
                          className="group rounded-lg border border-border p-4.5 hover:border-primary hover:bg-primary/5 transition-colors"
                        >
                          <p className="font-heading text-[15px] font-bold leading-snug group-hover:text-primary transition-colors">
                            {topic.title}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {slugsWithShortGuide.has(topic.slug)
                              ? "Long Guide · Quick Guide"
                              : "Long Guide"}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>

        {/* CTA footer. The wireframe's own copy ("Create a free account to
            unlock the complete library") doesn't match reality — per
            CLAUDE.md, there's no paywall or auth gate on this content at
            launch, so every guide above is already free to read with no
            account. Reusing the existing newsletter signup here instead of
            inventing an account-creation flow or a new email-capture
            endpoint, per the plan's own fallback instruction for this case. */}
        <div className="bg-brand-gradient py-16 text-center text-white sm:py-20">
          <div className="mx-auto max-w-xl px-4 sm:px-8">
            <h2 className="font-heading text-2xl font-medium tracking-tight sm:text-3xl">
              Get new guides as they&apos;re published.
            </h2>
            <p className="mt-3 text-sm text-white/80">
              Join the newsletter for new Long Guides, Quick Guides, and parenting posts.
            </p>
            <div className="mt-7">
              <NewsletterDialog
                triggerClassName={buttonVariants({ size: "lg", variant: "secondary" })}
              >
                Join the newsletter →
              </NewsletterDialog>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
