import type { MetadataRoute } from "next";
import { getAllHelpEntries } from "@/lib/pain-points-reader";
import { getAllLongGuideSlugs } from "@/lib/long-guides-reader";
import { getAllShortGuideSlugs } from "@/lib/short-guides-reader";
import { getAllBlogPostSlugs } from "@/lib/blog-posts-reader";

const SITE_URL = "https://peerparentsupport.org";

const STATIC_ROUTES = [
  "/",
  "/about-bobby",
  "/services",
  "/services/organizations",
  "/common-pain-points",
  "/tech-safety",
  "/parent-guides/long",
  "/parent-guides/quick",
  "/blog",
  "/disclaimer",
  "/legal",
  "/faq",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const longGuideSlugs = await getAllLongGuideSlugs();
  const shortGuideSlugs = await getAllShortGuideSlugs();
  const blogPostSlugs = await getAllBlogPostSlugs();
  const helpEntries = await getAllHelpEntries();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
  }));

  const longGuideEntries: MetadataRoute.Sitemap = longGuideSlugs.map((slug) => ({
    url: `${SITE_URL}/parent-guides/long/${slug}`,
  }));

  const shortGuideEntries: MetadataRoute.Sitemap = shortGuideSlugs.map((slug) => ({
    url: `${SITE_URL}/parent-guides/quick/${slug}`,
  }));

  const blogPostEntries: MetadataRoute.Sitemap = blogPostSlugs.map((slug) => ({
    url: `${SITE_URL}/blog/${slug}`,
  }));

  const helpEntriesSitemap: MetadataRoute.Sitemap = helpEntries.map((entry) => ({
    url: `${SITE_URL}/common-pain-points/${entry.slug}`,
  }));

  return [
    ...staticEntries,
    ...longGuideEntries,
    ...shortGuideEntries,
    ...blogPostEntries,
    ...helpEntriesSitemap,
  ];
}
