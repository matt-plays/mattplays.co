import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import PostReview, { type ReviewPost } from "@/components/blog/PostReview";
import { formatPostDate } from "@/components/blog/postDate";
import { PREVIEW_UNPUBLISHED, PUBLISHED_SLUGS } from "@/lib/publishedPosts";
import { sanityFetch } from "@/sanity/lib/fetch";
import { urlFor } from "@/sanity/lib/image";
import { reviewBlogPostsQuery } from "@/sanity/lib/queries";
import type { BlogPostReview } from "@/sanity/lib/types";

export const metadata: Metadata = {
  title: "Blog review",
  robots: { index: false, follow: false },
};

/* Read when asked for, so it is never built into the site. */
export const dynamic = "force-dynamic";

/**
 * Choosing which posts to publish.
 *
 * Every post in the archive, newest first, each with a switch. Throwing one
 * saves straight to content/published-posts.json (app/api/blog-published),
 * and committing that file is what publishes. Each post opens in a new tab to
 * be read first.
 *
 * This page is on a development server only: anywhere else it is not found.
 */
export default async function BlogReviewPage() {
  if (!PREVIEW_UNPUBLISHED) notFound();

  const posts = await sanityFetch<BlogPostReview[]>({
    query: reviewBlogPostsQuery,
    tags: ["blogPost"],
  });

  const rows: ReviewPost[] = posts.map((post) => ({
    slug: post.slug,
    title: post.title,
    date: formatPostDate(post.date),
    year: post.date?.slice(0, 4) ?? null,
    excerpt: post.excerpt ?? null,
    thumb: post.cover?.asset
      ? urlFor(post.cover).width(240).height(160).fit("crop").auto("format").url()
      : null,
    /* Near enough: six characters to a word, spaces included. */
    words: Math.round((post.characters ?? 0) / 6),
    images: post.images ?? 0,
    videos: post.videos ?? 0,
  }));

  return (
    <main className="post-review">
      <PageHeader title="Blog review" />
      <div className="container-width w-container">
        <PostReview posts={rows} initial={PUBLISHED_SLUGS} />
      </div>
    </main>
  );
}
