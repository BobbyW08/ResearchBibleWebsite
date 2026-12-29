import type { Metadata } from "next";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import PainPointCard from "@/components/marketing/pain-point-card";
import { getAllAwarenessModules, getAllPainPoints } from "@/lib/pain-points-reader";

export const metadata: Metadata = {
  title: "Parent Pain Points",
  description:
    "Common parenting pain points, from meltdowns to screen battles to teen conflict — find the situation that feels closest to what's happening at home, and start there.",
  alternates: { canonical: "/common-pain-points" },
};

export default async function HelpIndexPage() {
  const [painPoints, awarenessModules] = await Promise.all([
    getAllPainPoints(),
    getAllAwarenessModules(),
  ]);

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 lg:py-16">
          <div className="flex flex-col items-center gap-4 text-center">
            <p className="font-subtitle text-sm font-semibold uppercase tracking-widest text-primary">
              Common Pain Points
            </p>
            <h1 className="font-title text-3xl font-bold tracking-tight sm:text-4xl">
              Where can you use support today?
            </h1>
            <p className="max-w-xl font-subtitle text-base leading-relaxed text-muted-foreground">
              Choose what&apos;s happening in your home right now. We&apos;ll
              take you straight to what&apos;s most useful.
            </p>
          </div>

          {/*
            The Parent Situation Router plan inserts
            <SituationRouterWidget variant="fallback" /> here, between the
            intro above and the grid below (its own "Don't see it here?"
            box). That insertion is owned by that plan, not this one.
          */}

          <p className="mt-12 mb-4 text-xs font-semibold uppercase tracking-wide text-primary">
            Common situations
          </p>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
            {painPoints.map((topic) => (
              <PainPointCard key={topic.slug} entry={topic} />
            ))}
          </div>

          {awarenessModules.length > 0 && (
            <>
              <p className="mt-12 mb-4 text-xs font-semibold uppercase tracking-wide text-primary">
                Big picture
              </p>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {awarenessModules.map((module) => (
                  <PainPointCard key={module.slug} entry={module} />
                ))}
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
