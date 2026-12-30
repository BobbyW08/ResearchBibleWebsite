import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import PainPointSidebarLayout from "@/components/marketing/pain-point-sidebar-layout";
import AwarenessModuleDetail from "@/components/marketing/awareness-module-detail";
import { getAllHelpEntries, getHelpEntry } from "@/lib/pain-points-reader";
import { getShortGuideByLongGuideSlug } from "@/lib/short-guides-reader";
import type { PainPointTopic } from "@/lib/pain-points";
import type { SidebarLayoutTopic } from "@/components/marketing/pain-point-sidebar-layout";

// Pain Points have no Quick Guide cross-reference field of their own - the
// existing deepDive link (a Long Guide) is reused to find the paired Quick
// Guide via the Short Guide <-> Long Guide relation that already exists,
// rather than adding a new field just for this.
function longGuideSlugFromHref(href: string | undefined): string | null {
  const match = href?.match(/^\/parent-guides\/long\/([^/]+)$/);
  return match?.[1] ?? null;
}

// `icon` (a LucideIcon function) can't cross the server→client boundary
// into the "use client" PainPointSidebarLayout — strip it before passing down.
function toSidebarTopic(topic: PainPointTopic): SidebarLayoutTopic {
  const { icon: _icon, ...rest } = topic;
  return rest;
}

type HelpPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const entries = await getAllHelpEntries();
  // `teen` is owned by the static app/common-pain-points/teen/page.tsx route
  // (the newspaper-grid rebuild) — exclude it here so this dynamic route
  // doesn't also try to prerender a now-superseded version of that path.
  return entries.filter((entry) => entry.slug !== "teen").map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({
  params,
}: HelpPageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getHelpEntry(slug);
  if (!entry) return {};

  return {
    title: entry.title,
    description: entry.cardTeaser,
    alternates: { canonical: `/common-pain-points/${slug}` },
  };
}

export default async function HelpPage({ params }: HelpPageProps) {
  const { slug } = await params;
  const entry = await getHelpEntry(slug);

  if (!entry) notFound();

  const longGuideSlug =
    entry.kind === "pain-point" ? longGuideSlugFromHref(entry.deepDive?.href) : null;
  const quickGuide = longGuideSlug ? await getShortGuideByLongGuideSlug(longGuideSlug) : null;

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        {entry.kind === "pain-point" ? (
          <PainPointSidebarLayout topic={toSidebarTopic(entry)} quickGuideSlug={quickGuide?.slug ?? null} />
        ) : (
          <AwarenessModuleDetail module={entry} />
        )}
      </main>
      <Footer />
    </div>
  );
}
