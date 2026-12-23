import type { MetadataRoute } from "next";
import { getAllHelpEntries } from "@/lib/pain-points-reader";
import { getAllDeepDiveSlugs } from "@/lib/deep-dives-reader";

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
  const deepDiveSlugs = await getAllDeepDiveSlugs();
  const helpEntries = await getAllHelpEntries();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
  }));

  const docsEntries: MetadataRoute.Sitemap = deepDiveSlugs.map((slug) => ({
    url: `${SITE_URL}/docs/${slug}`,
  }));

  const helpEntriesSitemap: MetadataRoute.Sitemap = helpEntries.map((entry) => ({
    url: `${SITE_URL}/common-pain-points/${entry.slug}`,
  }));

  return [...staticEntries, ...docsEntries, ...helpEntriesSitemap];
}
