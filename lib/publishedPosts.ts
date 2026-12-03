import published from "@/content/published-posts.json";

/**
 * Which blog posts are published.
 *
 * Sanity holds an archive of sixty posts imported from the old sites; only a
 * handful are meant to be read now. Which handful is the list of slugs in
 * content/published-posts.json, and that file is the whole of it: a post is
 * published when its slug is there.
 *
 * It is a file and not a field in Sanity so that choosing needs no login and
 * no write token: /blog/review (on a development server only) lists every
 * post with a switch beside it and writes this file as the switches are
 * thrown. Committing the file is what publishes.
 */
export const PUBLISHED_SLUGS: string[] = published;

export const isPublished = (slug: string) => PUBLISHED_SLUGS.includes(slug);

/** On a development server every post can be opened, so it can be read
    before it is chosen. Lists still show only the published ones. */
export const PREVIEW_UNPUBLISHED = process.env.NODE_ENV === "development";
