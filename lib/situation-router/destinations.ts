import { getStrapiClient, logStrapiError } from "../strapi-client.ts";

export interface GuideDestination {
  longGuide: { slug: string; title: string } | null;
  shortGuide: { slug: string; title: string } | null;
}

// A Short Guide has its own slug, not necessarily the Long Guide's, so the
// pairing is resolved through the Short Guide schema's longGuide relation
// field rather than assumed from the slug alone.
export async function resolveGuideDestination(slug: string): Promise<GuideDestination> {
  try {
    const client = getStrapiClient();
    const [longGuides, shortGuides] = await Promise.all([
      client.find<{ slug: string; title: string }>("long-guides", {
        status: "published",
        fields: ["slug", "title"],
        filters: { slug: { $eq: slug } },
        pagination: { pageSize: 1 },
      }),
      client.find<{ slug: string; title: string }>("short-guides", {
        status: "published",
        fields: ["slug", "title"],
        filters: { longGuide: { slug: { $eq: slug } } },
        pagination: { pageSize: 1 },
      }),
    ]);
    return {
      longGuide: longGuides[0] ?? null,
      shortGuide: shortGuides[0] ?? null,
    };
  } catch (error) {
    logStrapiError(`resolveGuideDestination(${slug})`, error);
    return { longGuide: null, shortGuide: null };
  }
}
