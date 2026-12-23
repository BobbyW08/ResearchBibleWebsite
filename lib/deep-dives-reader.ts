import { getStrapiClient } from "@/lib/strapi-client";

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
  } catch {
    return null;
  }
}

export async function getAllDeepDiveSlugs(): Promise<string[]> {
  try {
    const docs = await getStrapiClient().find<DeepDiveEntry>("deep-dives", {
      status: "published",
      pagination: { pageSize: 200 },
    });
    return docs.map((d) => d.slug);
  } catch {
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
      filters: { pillar: { $eq: pillar }, slug: { $ne: excludeSlug } },
      pagination: { pageSize: limit },
    });
    return docs.map((d) => ({ slug: d.slug, title: d.title }));
  } catch {
    return [];
  }
}
