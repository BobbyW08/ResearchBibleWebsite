import { getStrapiClient, logStrapiError } from "@/lib/strapi-client";

export interface LongGuideEntry {
  id: string;
  slug: string;
  title: string;
  pillar: "stabilize" | "connect" | "structure" | "adapt";
  description?: string | null;
  body: unknown;
  noindex?: boolean;
}

export async function getLongGuide(slug: string): Promise<LongGuideEntry | null> {
  try {
    const docs = await getStrapiClient().find<LongGuideEntry>("long-guides", {
      status: "published",
      filters: { slug: { $eq: slug } },
      pagination: { pageSize: 1 },
    });
    if (docs.length > 0) return docs[0];
    return null;
  } catch (error) {
    logStrapiError(`getLongGuide(${slug})`, error);
    return null;
  }
}

// The full catalog, for the Member Library's "every guide" grid.
export async function getAllLongGuides(): Promise<
  Pick<LongGuideEntry, "slug" | "title" | "pillar" | "description">[]
> {
  try {
    return await getStrapiClient().find<
      Pick<LongGuideEntry, "slug" | "title" | "pillar" | "description">
    >("long-guides", {
      status: "published",
      fields: ["slug", "title", "pillar", "description"],
      sort: "createdAt:desc",
      pagination: { pageSize: 200 },
    });
  } catch (error) {
    logStrapiError("getAllLongGuides", error);
    return [];
  }
}

// Live total for the homepage's "Get every Guide" CTA headline.
export async function getLongGuideCount(): Promise<number> {
  try {
    return await getStrapiClient().count("long-guides", { status: "published" });
  } catch (error) {
    logStrapiError("getLongGuideCount", error);
    return 0;
  }
}

export async function getAllLongGuideSlugs(): Promise<string[]> {
  try {
    const docs = await getStrapiClient().find<LongGuideEntry>("long-guides", {
      status: "published",
      fields: ["slug"],
      sort: "createdAt:desc",
      pagination: { pageSize: 200 },
    });
    return docs.map((d) => d.slug);
  } catch (error) {
    logStrapiError("getAllLongGuideSlugs", error);
    return [];
  }
}

// The guides with these slugs, for the Member Library's list of guides a
// visitor has opened.
export async function getLongGuidesBySlug(
  slugs: string[],
): Promise<Pick<LongGuideEntry, "slug" | "title" | "description">[]> {
  if (slugs.length === 0) return [];
  try {
    return await getStrapiClient().find<Pick<LongGuideEntry, "slug" | "title" | "description">>(
      "long-guides",
      {
        status: "published",
        fields: ["slug", "title", "description"],
        filters: { slug: { $in: slugs } },
        sort: "createdAt:desc",
        pagination: { pageSize: slugs.length },
      },
    );
  } catch (error) {
    logStrapiError("getLongGuidesBySlug", error);
    return [];
  }
}

export async function getRelatedLongGuides(
  pillar: LongGuideEntry["pillar"],
  excludeSlug: string,
  limit = 8,
): Promise<{ slug: string; title: string }[]> {
  try {
    const docs = await getStrapiClient().find<LongGuideEntry>("long-guides", {
      status: "published",
      fields: ["slug", "title"],
      filters: { pillar: { $eq: pillar }, slug: { $ne: excludeSlug } },
      sort: "createdAt:desc",
      pagination: { pageSize: limit },
    });
    return docs.map((d) => ({ slug: d.slug, title: d.title }));
  } catch (error) {
    logStrapiError(`getRelatedLongGuides(${pillar})`, error);
    return [];
  }
}
