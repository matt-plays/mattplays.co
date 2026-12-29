import type { Metadata } from "next";
import { DEFAULT_OG_IMAGE } from "@/lib/ogImage";
import { notFound } from "next/navigation";
import BlogPostHero from "@/components/BlogPostHero";
import PostCard from "@/components/PostCard";
import PostBody, { postHeadings } from "@/components/blog/PostBody";
import PostRails from "@/components/blog/PostRails";
import { formatPostDate } from "@/components/blog/postDate";
import { readTimeFromWords } from "@/components/blog/readTime";
import { isPublished, PREVIEW_UNPUBLISHED, PUBLISHED_SLUGS } from "@/lib/publishedPosts";
import { sanityFetch } from "@/sanity/lib/fetch";
import { urlFor } from "@/sanity/lib/image";
import { blogPostBySlugQuery, publishedBlogPostsQuery } from "@/sanity/lib/queries";
import type { BlogPostCard, BlogPostDetail } from "@/sanity/lib/types";

const SITE = "https://mattplays.co";

/* Only the published posts are built. */
export function generateStaticParams() {
  return PUBLISHED_SLUGS.map((slug) => ({ slug }));
}

/**
 * A post that is not published is not found -- except on a development
 * server, where any post can be opened so it can be read before it is
 * chosen (/blog/review links here).
 */
async function getPost(slug: string) {
  if (!isPublished(slug) && !PREVIEW_UNPUBLISHED) return null;
  const post = await sanityFetch<BlogPostDetail | null>({
    query: blogPostBySlugQuery,
    params: { slug },
    tags: ["blogPost"],
  });
  return post ?? (PREVIEW_UNPUBLISHED ? importFile(slug) : null);
}

/**
 * On a development server, a post that is not in Sanity yet but has an import
 * file waiting (scripts/migrate/data/<slug>.ndjson) is read from the file, so
 * it can be looked at before it is imported. Its images have no assets until
 * then, and are left out.
 */
async function importFile(slug: string): Promise<BlogPostDetail | null> {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) return null;
  try {
    const { readFile } = await import("node:fs/promises");
    const path = await import("node:path");
    const file = path.join(process.cwd(), "scripts", "migrate", "data", `${slug}.ndjson`);
    const doc = JSON.parse((await readFile(file, "utf8")).split("\n")[0]);
    return { ...doc, slug: doc.slug?.current ?? slug };
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};

  const image = post.mainImage ?? post.thumbnail;
  return {
    title: post.title,
    description: post.summary ?? undefined,
    /* Some of this writing first appeared elsewhere. Pointing the canonical
       at the original is the difference between republishing and duplicating. */
    alternates: post.canonicalUrl ? { canonical: post.canonicalUrl } : undefined,
    /* A post being previewed before it is chosen is not for search engines. */
    robots: isPublished(slug) ? undefined : { index: false, follow: false },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary ?? undefined,
      publishedTime: post.date ?? undefined,
      images: image
        ? [{ url: urlFor(image).width(1200).height(630).auto("format").url() }]
        : [DEFAULT_OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: post.title },
  };
}

/**
 * A blog post, from the 2026 design (2796:7933).
 *
 * The hero, then the body on the 24-column grid with a rail either side of
 * it, then up to three more posts.
 */
export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, published] = await Promise.all([
    getPost(slug),
    PUBLISHED_SLUGS.length
      ? sanityFetch<BlogPostCard[]>({
          query: publishedBlogPostsQuery,
          params: { slugs: PUBLISHED_SLUGS },
          tags: ["blogPost"],
        })
      : Promise.resolve([]),
  ]);
  if (!post) notFound();

  const { headings, ids } = postHeadings(post.body);

  /* How long it takes to read, counted from the post's own text
     (components/blog/readTime, which the index uses too). */
  const words = (post.body ?? [])
    .flatMap((block) => ("children" in block && Array.isArray(block.children) ? block.children : []))
    .map((child) => ("text" in child && typeof child.text === "string" ? child.text : ""))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  const readTime = readTimeFromWords(words);

  /* Up to three other published posts, the nearest in date first, so an old
     post points at its contemporaries rather than always at the newest. */
  const when = (date?: string | null) => (date ? Date.parse(date) : 0);
  const more = published
    .filter((other) => other.slug !== slug)
    .sort(
      (a, b) =>
        Math.abs(when(a.date) - when(post.date)) - Math.abs(when(b.date) - when(post.date)),
    )
    .slice(0, 3);

  return (
    <main className="post">
      <BlogPostHero post={post} dateLabel={formatPostDate(post.date)} readTime={readTime} />

      <div className="post__article">
        <PostRails headings={headings} title={post.title} url={`${SITE}/blog/${slug}`} />
        <div className="container-width w-container">
          <div className="post__body">
            {post.body?.length ? (
              <PostBody value={post.body} ids={ids} />
            ) : (
              <p className="site-body-sm post__p">This post has no body yet.</p>
            )}
          </div>
        </div>
      </div>

      {more.length ? (
        <section className="post__more">
          <div className="container-width w-container">
            <h2 className="site-label-caps post__more-title">More writing</h2>
            <div className="post-grid__rows">
              {more.map((other) => (
                <PostCard key={other._id} post={other} size="grid" />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
