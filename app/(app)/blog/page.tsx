import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import BlogPostList from "@/components/marketing/blog/blog-post-list";
import { getAllBlogPosts } from "@/lib/blog-posts-reader";
import { SUBSTACK_URL } from "@/lib/links";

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
        {/* Breadcrumb */}
        <div className="border-b border-border">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 text-[13px] text-muted-foreground sm:px-8">
            <Link href="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-foreground">Blog</span>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-8 lg:pb-20 lg:pt-14">
          <h1 className="font-heading text-3xl font-medium tracking-tight sm:text-4xl">
            Notes from the practice
          </h1>
          <p className="mt-3 max-w-xl font-subtitle text-base leading-relaxed text-muted-foreground">
            Shorter, voice-forward pieces. The full research-backed guides live in the Parent
            Guides library, this is the day-to-day.
          </p>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[2fr_1fr] lg:gap-12">
            <BlogPostList posts={posts} />

            <aside className="flex flex-col gap-5">
              <div className="rounded-lg bg-primary p-6 text-primary-foreground">
                <p className="font-heading text-base font-bold">Get it in your inbox</p>
                <p className="mt-2 text-sm leading-relaxed text-primary-foreground/85">
                  Subscribe on Substack for the short version, free. Full guides stay here.
                </p>
                <a
                  href={SUBSTACK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex w-full items-center justify-center rounded px-4 py-2.5 text-sm font-bold bg-background text-primary"
                >
                  Subscribe on Substack
                </a>
              </div>
              <div className="rounded-lg bg-muted/40 p-6">
                <p className="font-heading text-sm font-bold">Want the full library?</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Every Long Guide and Quick Guide is free to read, no account needed.
                </p>
                <Link
                  href="/parent-guides/long"
                  className="mt-4 flex w-full items-center justify-center rounded px-4 py-2.5 text-sm font-bold bg-primary text-primary-foreground"
                >
                  Browse the guides
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
