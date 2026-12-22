import type { ProjectCard } from "@/components/blocks/types";
import type { BlogPostCard } from "@/sanity/lib/types";
import { PUBLISHED_SLUGS } from "@/lib/publishedPosts";
import { SITE } from "@/lib/markdown/pages";
import { sanityFetch } from "@/sanity/lib/fetch";
import { allProjectsQuery, publishedBlogPostsQuery } from "@/sanity/lib/queries";

/*
 * The index of the site: what it is, how to get the markdown edition of any
 * page, and every page that has one. It is the body of /llms.txt, and it is
 * what the MCP server's `list_pages` tool answers with (lib/agents/mcp.ts),
 * so the two can never list different sites.
 */
export async function siteIndexText(): Promise<string> {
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

  return lines.join("\n");
}
