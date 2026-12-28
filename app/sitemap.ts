import type { MetadataRoute } from "next";
import { getAllHelpEntries } from "@/lib/pain-points-reader";
import { getAllLongGuideSlugs } from "@/lib/long-guides-reader";

const SITE_URL = "https://peerparentsupport.org";

const STATIC_ROUTES = [
  "/",
  "/about-bobby",
  "/services",
  "/services/organizations",
  "/common-pain-points",
  "/tech-safety",
  "/parent-guides/long",
  "/legal",
  "/faq",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const longGuideSlugs = await getAllLongGuideSlugs();
  const helpEntries = await getAllHelpEntries();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
  }));

  const longGuideEntries: MetadataRoute.Sitemap = longGuideSlugs.map((slug) => ({
    url: `${SITE_URL}/parent-guides/long/${slug}`,
  }));

  const helpEntriesSitemap: MetadataRoute.Sitemap = helpEntries.map((entry) => ({
    url: `${SITE_URL}/common-pain-points/${entry.slug}`,
  }));

  return [...staticEntries, ...longGuideEntries, ...helpEntriesSitemap];
}
