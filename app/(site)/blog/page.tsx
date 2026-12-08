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
 * The blog index, from the 2026 design (2796:8931, ContentGrid / Editorial
 * at 2796:8936).
 *
 * A page header, then the lead row: one post, its picture across two thirds
 * of the container and a stack on the last third carrying the title, the
 * read time and the excerpt. Under it the rest, three to a row, each a
 * picture with its title and read time on one line.
 *
 * Only published posts are here -- the slugs in content/published-posts.json
 * (lib/publishedPosts.ts) -- and at most SHOWN of them: the lead and two full
 * rows. The index is a way in, not an archive, and a part-filled third row
 * reads as the page having run out rather than having chosen. The layout
 * holds for any length of that list under the cap too: one post is the lead
 * alone, and the rows start with the second. It closes with the ring.
 */

/** The lead and two rows of three. */
const SHOWN = 7;
export default async function BlogIndexPage() {
  const posts = PUBLISHED_SLUGS.length
    ? await sanityFetch<BlogPostCard[]>({
        query: publishedBlogPostsQuery,
        params: { slugs: PUBLISHED_SLUGS },
        tags: ["blogPost"],
      })
    : [];

  /* An editor's pick leads; otherwise the newest post does. `posts` arrives
     newest first. The lead is chosen from the whole list and the rows are
     filled from what is left, so a pick is never cut off by the cap. */
  const leadIndex = Math.max(
    0,
    posts.findIndex((post) => post.featured),
  );
  const lead = posts[leadIndex];
  const rest = posts.filter((_, i) => i !== leadIndex).slice(0, SHOWN - 1);

  return (
    <main className="blog-index">
      <PageHeader title="Blog" />

      <section className="post-grid">
        <div className="container-width w-container post-grid__container">
          {lead ? (
            <PostCard post={lead} size="lead" />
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
