import type { MetadataRoute } from "next";
import { getAllHelpEntries } from "@/lib/pain-points-reader";
import { getStrapiClient } from "@/lib/strapi-client";

const SITE_URL = "https://peerparentsupport.org";

const STATIC_ROUTES = [
  "/",
  "/about-bobby",
  "/services",
  "/services/organizations",
  "/common-pain-points",
  "/tech-safety",
  "/docs",
  "/legal",
  "/faq",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let deepDiveDocs: unknown[] = [];
  try {
    deepDiveDocs = await getStrapiClient().find("deep-dives", {
      status: "published",
      pagination: { pageSize: 200 },
    });
  } catch {
    // Strapi not ready — fall back to an empty list
  }

  const helpEntries = await getAllHelpEntries();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
  }));

  const docsEntries: MetadataRoute.Sitemap = (deepDiveDocs as { slug?: string }[])
    .filter((d) => d.slug)
    .map((d) => ({
      url: `${SITE_URL}/docs/${d.slug}`,
    }));

  const helpEntriesSitemap: MetadataRoute.Sitemap = helpEntries.map((entry) => ({
    url: `${SITE_URL}/common-pain-points/${entry.slug}`,
  }));

  return [...staticEntries, ...docsEntries, ...helpEntriesSitemap];
}
