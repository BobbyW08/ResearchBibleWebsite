"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import PlaceholderPhoto from "@/components/marketing/placeholder-photo";

export type BlogPostSummary = {
  slug: string;
  title: string;
  synopsis: string;
  category?: string | null;
  alsoOnSubstack?: boolean;
  createdAt?: string;
};

function formatDate(iso?: string) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return null;
  }
}

// Client-side category filter, per BlogIndex.dc.html's pill row. Categories
// are derived from whatever's actually on the fetched posts (Bobby's
// "category" field is a free-text string, not a fixed enum) rather than a
// hardcoded list, so a pill is never shown for a category with zero posts.
function BlogPostList({ posts }: { posts: BlogPostSummary[] }) {
  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const post of posts) {
      if (post.category) set.add(post.category);
    }
    return Array.from(set);
  }, [posts]);

  const [active, setActive] = useState<string | null>(null);
  const filtered = active ? posts.filter((p) => p.category === active) : posts;

  return (
    <div>
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActive(null)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              active === null
                ? "border-brand-black bg-brand-black text-white"
                : "border-border text-muted-foreground hover:border-foreground"
            }`}
          >
            All
          </button>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActive(category)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active === category
                  ? "border-brand-black bg-brand-black text-white"
                  : "border-border text-muted-foreground hover:border-foreground"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      )}

      <div className="mt-7 flex flex-col">
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No posts in this category yet.</p>
        ) : (
          filtered.map((post, index) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className={`group flex gap-5 py-7 ${
                index < filtered.length - 1 ? "border-b border-border" : ""
              }`}
            >
              <PlaceholderPhoto
                alt=""
                className="hidden h-[110px] w-[160px] shrink-0 rounded-lg sm:flex"
              />
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center gap-2">
                  {post.alsoOnSubstack && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                      ● Also on Substack
                    </span>
                  )}
                  {post.category && (
                    <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                      {post.category}
                    </span>
                  )}
                  {formatDate(post.createdAt) && (
                    <span className="text-xs text-muted-foreground">
                      {formatDate(post.createdAt)}
                    </span>
                  )}
                </div>
                <h2 className="font-heading text-lg font-bold leading-snug group-hover:text-primary transition-colors">
                  {post.title}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{post.synopsis}</p>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

export default BlogPostList;
