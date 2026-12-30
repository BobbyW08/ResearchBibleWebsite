import { getStrapiClient, logStrapiError } from "@/lib/strapi-client";

export interface BlogPostEntry {
  id: string;
  slug: string;
  title: string;
  sourceTitle?: string | null;
  sourceUrl?: string | null;
  synopsis: string;
  take: unknown;
  category?: string | null;
  noindex?: boolean;
  alsoOnSubstack?: boolean;
  createdAt?: string;
}

export async function getBlogPost(slug: string): Promise<BlogPostEntry | null> {
  try {
    const docs = await getStrapiClient().find<BlogPostEntry>("blog-posts", {
      status: "published",
      filters: { slug: { $eq: slug } },
      pagination: { pageSize: 1 },
    });
    if (docs.length > 0) return docs[0];
    return null;
  } catch (error) {
    logStrapiError(`getBlogPost(${slug})`, error);
    return null;
  }
}

export async function getAllBlogPostSlugs(): Promise<string[]> {
  try {
    const docs = await getStrapiClient().find<BlogPostEntry>("blog-posts", {
      status: "published",
      fields: ["slug"],
      sort: "createdAt:desc",
      pagination: { pageSize: 200 },
    });
    return docs.map((d) => d.slug);
  } catch (error) {
    logStrapiError("getAllBlogPostSlugs", error);
    return [];
  }
}

export async function getAllBlogPosts(): Promise<
  Pick<BlogPostEntry, "slug" | "title" | "synopsis" | "category" | "alsoOnSubstack" | "createdAt">[]
> {
  try {
    return await getStrapiClient().find<
      Pick<BlogPostEntry, "slug" | "title" | "synopsis" | "category" | "alsoOnSubstack" | "createdAt">
    >("blog-posts", {
      status: "published",
      fields: ["slug", "title", "synopsis", "category", "alsoOnSubstack", "createdAt"],
      sort: "createdAt:desc",
      pagination: { pageSize: 200 },
    });
  } catch (error) {
    logStrapiError("getAllBlogPosts", error);
    return [];
  }
}
