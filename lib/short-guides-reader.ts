import { getStrapiClient, logStrapiError } from "@/lib/strapi-client";

export interface ShortGuideStat {
  value: string;
  label: string;
}

export interface ShortGuideChecklistItem {
  text: string;
}

export interface ShortGuideWhenToGetHelpLink {
  href: string;
  label: string;
}

export interface ShortGuideDecisionStep {
  question: string;
  yesOutcome: string;
  noOutcome: string;
}

export interface ShortGuideEntry {
  id: string;
  slug: string;
  title: string;
  pillar: "stabilize" | "connect" | "structure" | "adapt";
  longGuide?: { slug: string; title: string } | null;
  stats?: ShortGuideStat[] | null;
  decisionTree?: unknown;
  decisionSteps?: ShortGuideDecisionStep[] | null;
  checklist?: ShortGuideChecklistItem[] | null;
  whenToGetHelpBody?: unknown;
  whenToGetHelpLink?: ShortGuideWhenToGetHelpLink | null;
  noindex?: boolean;
}

export async function getShortGuide(slug: string): Promise<ShortGuideEntry | null> {
  try {
    const docs = await getStrapiClient().find<ShortGuideEntry>("short-guides", {
      status: "published",
      filters: { slug: { $eq: slug } },
      populate: {
        longGuide: { fields: ["slug", "title"] },
        stats: true,
        checklist: true,
        whenToGetHelpLink: true,
        decisionSteps: true,
      },
      pagination: { pageSize: 1 },
    });
    if (docs.length > 0) return docs[0];
    return null;
  } catch (error) {
    logStrapiError(`getShortGuide(${slug})`, error);
    return null;
  }
}

// The Quick Guide that pairs with a given Long Guide, if one exists - for
// the Long Guide page's "Quick Guide available" related-link card.
export async function getShortGuideByLongGuideSlug(
  longGuideSlug: string,
): Promise<Pick<ShortGuideEntry, "slug" | "title"> | null> {
  try {
    const docs = await getStrapiClient().find<Pick<ShortGuideEntry, "slug" | "title">>(
      "short-guides",
      {
        status: "published",
        fields: ["slug", "title"],
        filters: { longGuide: { slug: { $eq: longGuideSlug } } },
        pagination: { pageSize: 1 },
      },
    );
    return docs[0] ?? null;
  } catch (error) {
    logStrapiError(`getShortGuideByLongGuideSlug(${longGuideSlug})`, error);
    return null;
  }
}

export async function getAllShortGuideSlugs(): Promise<string[]> {
  try {
    const docs = await getStrapiClient().find<ShortGuideEntry>("short-guides", {
      status: "published",
      fields: ["slug"],
      sort: "createdAt:desc",
      pagination: { pageSize: 200 },
    });
    return docs.map((d) => d.slug);
  } catch (error) {
    logStrapiError("getAllShortGuideSlugs", error);
    return [];
  }
}

export async function getAllShortGuides(): Promise<Pick<ShortGuideEntry, "slug" | "title" | "pillar">[]> {
  try {
    return await getStrapiClient().find<Pick<ShortGuideEntry, "slug" | "title" | "pillar">>(
      "short-guides",
      {
        status: "published",
        fields: ["slug", "title", "pillar"],
        sort: "createdAt:desc",
        pagination: { pageSize: 200 },
      },
    );
  } catch (error) {
    logStrapiError("getAllShortGuides", error);
    return [];
  }
}

// Slug + which Long Guide each Quick Guide pairs with, for the Member
// Library's "Long Guide · Quick Guide" pairing on each catalog card.
export async function getAllShortGuidesWithLongGuide(): Promise<
  Pick<ShortGuideEntry, "slug" | "longGuide">[]
> {
  try {
    return await getStrapiClient().find<Pick<ShortGuideEntry, "slug" | "longGuide">>(
      "short-guides",
      {
        status: "published",
        fields: ["slug"],
        populate: { longGuide: { fields: ["slug"] } },
        sort: "createdAt:desc",
        pagination: { pageSize: 200 },
      },
    );
  } catch (error) {
    logStrapiError("getAllShortGuidesWithLongGuide", error);
    return [];
  }
}
