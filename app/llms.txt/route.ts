import { NextResponse } from "next/server";
import type { ProjectCard } from "@/components/blocks/types";
import type { BlogPostCard } from "@/sanity/lib/types";
import { PUBLISHED_SLUGS } from "@/lib/publishedPosts";
import { SITE } from "@/lib/markdown/pages";
import { sanityFetch } from "@/sanity/lib/fetch";
import { allProjectsQuery, publishedBlogPostsQuery } from "@/sanity/lib/queries";

/*
 * llms.txt — the front door for anything reading rather than looking.
 *
 * It says what the site is, how to get the markdown edition of any page,
 * and lists every page that has one. An agent that reads this needs nothing
 * else to crawl the whole site in markdown.
 */

export const revalidate = 3600;

export async function GET() {
  const [projects, posts] = await Promise.all([
    sanityFetch<ProjectCard[]>({ query: allProjectsQuery, tags: ["project"] }).catch(() => []),
    sanityFetch<BlogPostCard[]>({
      query: publishedBlogPostsQuery,
      params: { slugs: PUBLISHED_SLUGS },
      tags: ["blogPost"],
    }).catch(() => [] as BlogPostCard[]),
  ]);

  const u = (path: string) => `${SITE.url}${path === "/" ? "" : path}`;

  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.tagline}. Brand and product design for world-class tech and lifestyle brands.`,
    "",
    SITE.description,
    "",
    "Every page on this site is available as markdown. Request any page with the",
    "`Accept: text/markdown` header, or add `.md` to its path (`/about` becomes",
    "`/about.md`, and the home page is `/index.md`):",
    "",
    "```",
    `curl ${SITE.url}/about -H "Accept: text/markdown"`,
    `curl ${SITE.url}/about.md`,
    "```",
    "",
    "Images carry their alt text in the markdown. Where an image has none, it is",
    "named from its file and marked `(no alt text)` rather than described from",
    "guesswork.",
    "",
    "## Pages",
    "",
    `- [Home](${u("/")}): selected work and what this studio is`,
    `- [Work](${u("/work")}): every project`,
    `- [About](${u("/about")}): who Matt is, experience, press and mentions`,
    `- [Blog](${u("/blog")}): writing`,
    `- [Changelog](${u("/changelog")}): what changed on this site`,
    `- [Contact](${u("/contact")}): how to get in touch`,
    "",
    "## Work",
    "",
  ];

  for (const p of projects) {
    if (!p.slug) continue;
    const about = p.description ?? p.roles ?? "";
    lines.push(`- [${p.title ?? p.slug}](${u(`/work/${p.slug}`)})${about ? `: ${about}` : ""}`);
  }

  if (posts.length) {
    lines.push("", "## Writing", "");
    for (const post of posts) {
      lines.push(`- [${post.title}](${u(`/blog/${post.slug}`)})${post.excerpt ? `: ${post.excerpt}` : ""}`);
    }
  }

  lines.push("", "## Also", "", `- [Sitemap](${u("/sitemap.xml")})`, `- [robots.txt](${u("/robots.txt")})`, "");

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
