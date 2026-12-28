import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { getAllBlogPosts } from "@/lib/blog-posts-reader";

export const metadata: Metadata = {
  title: "Blog | Peer Parent Support",
  description: "New research, with a quick synopsis and Bobby's own take on what it means for parents.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndexPage() {
  const posts = await getAllBlogPosts();

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8 lg:py-16">
          <h1 className="font-heading text-3xl font-medium tracking-tight">Blog</h1>
          <p className="mt-3 text-base text-muted-foreground">
            New research as it comes out, with a quick synopsis and my own take.
          </p>

          <div className="mt-12 space-y-8">
            {posts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No posts yet — check back soon.</p>
            ) : (
              posts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="group block rounded-lg border border-border p-5 hover:border-primary hover:bg-primary/5 transition-colors"
                >
                  {post.category && (
                    <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                      {post.category}
                    </p>
                  )}
                  <h2 className="mt-1 font-heading text-lg font-medium group-hover:text-primary transition-colors">
                    {post.title}
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{post.synopsis}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
