import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import PostCard from "@/components/PostCard";
import PreFooter from "@/components/PreFooter";
import { PUBLISHED_SLUGS } from "@/lib/publishedPosts";
import { sanityFetch } from "@/sanity/lib/fetch";
import { publishedBlogPostsQuery } from "@/sanity/lib/queries";
import type { BlogPostCard } from "@/sanity/lib/types";

export const metadata: Metadata = {
  title: "Blog",
  description: "Writing on brand design, design systems, and working in the open.",
  openGraph: { title: "Blog" },
  twitter: { title: "Blog" },
};

/**
 * The blog index, from the 2026 design (2796:8931).
 *
 * A page header, then ContentGrid / Editorial: the lead post on sixteen of
 * the twenty-four columns with two more stacked on the other eight, and under
 * that the rest, three to a row.
 *
 * Only published posts are here -- the slugs in content/published-posts.json
 * (lib/publishedPosts.ts). The list is meant to be short, so the layout
 * holds for any length of it: one post is the lead alone, two or three fill
 * the stack beside it, and the rows start with the fourth. It closes with
 * the ring.
 */
export default async function BlogIndexPage() {
  const posts = PUBLISHED_SLUGS.length
    ? await sanityFetch<BlogPostCard[]>({
        query: publishedBlogPostsQuery,
        params: { slugs: PUBLISHED_SLUGS },
        tags: ["blogPost"],
      })
    : [];

  /* An editor's pick leads; otherwise the newest post does. `posts` arrives
     newest first. */
  const leadIndex = Math.max(
    0,
    posts.findIndex((post) => post.featured),
  );
  const lead = posts[leadIndex];
  const remaining = posts.filter((_, i) => i !== leadIndex);
  const side = remaining.slice(0, 2);
  const rest = remaining.slice(2);

  return (
    <main className="blog-index">
      <PageHeader title="Blog" />

      <section className="post-grid">
        <div className="container-width w-container post-grid__container">
          {lead ? (
            <div className="post-grid__lead">
              <PostCard post={lead} size="lead" />
              {side.length ? (
                <div className="post-grid__stack">
                  {side.map((post) => (
                    <PostCard key={post._id} post={post} size="side" />
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <p className="site-body-md">Nothing published yet.</p>
          )}

          {rest.length ? (
            <div className="post-grid__rows">
              {rest.map((post) => (
                <PostCard key={post._id} post={post} size="grid" />
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <PreFooter />
    </main>
  );
}
