import { getStrapiClient, logStrapiError } from "@/lib/strapi-client";

export interface DeepDiveEntry {
  id: string;
  slug: string;
  title: string;
  pillar: "stabilize" | "connect" | "structure" | "adapt";
  description?: string | null;
  body: unknown;
  noindex?: boolean;
}

export async function getDeepDive(slug: string): Promise<DeepDiveEntry | null> {
  try {
    const docs = await getStrapiClient().find<DeepDiveEntry>("deep-dives", {
      status: "published",
      filters: { slug: { $eq: slug } },
      pagination: { pageSize: 1 },
    });
    if (docs.length > 0) return docs[0];
    return null;
  } catch (error) {
    logStrapiError(`getDeepDive(${slug})`, error);
    return null;
  }
}

export async function getAllDeepDiveSlugs(): Promise<string[]> {
  try {
    const docs = await getStrapiClient().find<DeepDiveEntry>("deep-dives", {
      status: "published",
      fields: ["slug"],
      sort: "createdAt:desc",
      pagination: { pageSize: 200 },
    });
    return docs.map((d) => d.slug);
  } catch (error) {
    logStrapiError("getAllDeepDiveSlugs", error);
    return [];
  }
}

// The guides with these slugs, for the Member Library's list of guides a
// visitor has opened.
export async function getDeepDivesBySlug(
  slugs: string[],
): Promise<Pick<DeepDiveEntry, "slug" | "title" | "description">[]> {
  if (slugs.length === 0) return [];
  try {
    return await getStrapiClient().find<Pick<DeepDiveEntry, "slug" | "title" | "description">>(
      "deep-dives",
      {
        status: "published",
        fields: ["slug", "title", "description"],
        filters: { slug: { $in: slugs } },
        sort: "createdAt:desc",
        pagination: { pageSize: slugs.length },
      },
    );
  } catch (error) {
    logStrapiError("getDeepDivesBySlug", error);
    return [];
  }
}

export async function getRelatedDeepDives(
  pillar: DeepDiveEntry["pillar"],
  excludeSlug: string,
  limit = 8,
): Promise<{ slug: string; title: string }[]> {
  try {
    const docs = await getStrapiClient().find<DeepDiveEntry>("deep-dives", {
      status: "published",
      fields: ["slug", "title"],
      filters: { pillar: { $eq: pillar }, slug: { $ne: excludeSlug } },
      sort: "createdAt:desc",
      pagination: { pageSize: limit },
    });
    return docs.map((d) => ({ slug: d.slug, title: d.title }));
  } catch (error) {
    logStrapiError(`getRelatedDeepDives(${pillar})`, error);
    return [];
  }
}
