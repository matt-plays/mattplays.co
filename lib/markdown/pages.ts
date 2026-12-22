import type { ProjectCard, ProjectDetail } from "@/components/blocks/types";
import type { BlogPostCard, BlogPostDetail, ChangelogEntry } from "@/sanity/lib/types";
import { isPublished, PUBLISHED_SLUGS } from "@/lib/publishedPosts";
import { sanityFetch } from "@/sanity/lib/fetch";
import {
  allChangelogQuery,
  allProjectsQuery,
  blogPostBySlugQuery,
  projectBySlugQuery,
  publishedBlogPostsQuery,
} from "@/sanity/lib/queries";
import { projectBodyToMarkdown } from "./blocks";
import { describeImage, imageToMarkdown } from "./image";
import { portableTextToMarkdown } from "./portable-text";

/*
 * The site, written down.
 *
 * Every page here is built from the same Sanity documents the HTML pages
 * read, not from the HTML itself. That is deliberate: the markup this site
 * inherited from Webflow is some two hundred divs to three headings, so a
 * page scraped and converted would arrive almost empty. Going back to the
 * source gives the agent edition the structure the markup never had.
 *
 * The three pages whose words live in JSX rather than in Sanity -- home,
 * about and contact -- are written out below. They mirror
 * `app/(site)/page.tsx`, `app/(site)/about/page.tsx` and
 * `app/(site)/contact/page.tsx`, and they are the one place in here that can
 * drift from what a visitor sees. Changing the copy on those pages means
 * changing it here too, until that copy is lifted into a module both can
 * read.
 */

export const SITE = {
  name: "Matt Plays",
  url: "https://mattplays.co",
  tagline: "Making brands that look the part",
  description:
    "Matt Plays is a creative director and designer in New England, currently at Watershed. Brand and product work for Burton, Help Scout, prAna, Watershed and HubSpot.",
};

const abs = (path: string) => `${SITE.url}${path === "/" ? "" : path}`;

function frontMatter(title: string, path: string, extra: Record<string, string> = {}) {
  const lines = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `url: ${abs(path)}`,
    `site: ${JSON.stringify(SITE.name)}`,
  ];
  for (const [k, v] of Object.entries(extra)) if (v) lines.push(`${k}: ${JSON.stringify(v)}`);
  lines.push("---", "");
  return lines;
}

/* ---------------------------------------------------------------- home -- */

function home(projects: ProjectCard[]): string {
  const out = [
    ...frontMatter(`${SITE.name} — ${SITE.tagline}`, "/", { description: SITE.description }),
    `# ${SITE.tagline}`,
    "",
    SITE.description,
    "",
    "System-minded work by Matt Plays, for world-class tech and lifestyle brands:",
    "Burton, Help Scout, prAna, Watershed, HubSpot.",
    "",
    "## Selected work",
    "",
  ];
  for (const p of projects) {
    if (!p.slug) continue;
    const roles = p.roles ? ` — ${p.roles}` : "";
    out.push(`- [${p.title ?? p.slug}](${abs(`/work/${p.slug}`)})${roles}`);
  }
  out.push("", "## Elsewhere on this site", "", ...siteIndex());
  return out.join("\n");
}

function siteIndex(): string[] {
  return [
    `- [Work](${abs("/work")}) — every project`,
    `- [About](${abs("/about")}) — who Matt is, experience, press`,
    `- [Blog](${abs("/blog")}) — writing`,
    `- [Changelog](${abs("/changelog")}) — what changed on this site`,
    `- [Contact](${abs("/contact")}) — how to get in touch`,
  ];
}

/* ---------------------------------------------------------------- work -- */

function workIndex(projects: ProjectCard[]): string {
  const out = [
    ...frontMatter("Work — Matt Plays", "/work", {
      description: "Brand and product work by Matt Plays.",
    }),
    "# Select work",
    "",
  ];
  for (const p of projects) {
    if (!p.slug) continue;
    out.push(`## [${p.title ?? p.slug}](${abs(`/work/${p.slug}`)})`, "");
    if (p.roles) out.push(`*${p.roles}*`, "");
    if (p.description) out.push(p.description, "");
  }
  return out.join("\n");
}

function caseStudy(project: ProjectDetail): string {
  const out = [
    ...frontMatter(`${project.title ?? "Work"} — Matt Plays`, `/work/${project.slug}`, {
      description: project.description ?? "",
      roles: project.roles ?? "",
    }),
    `# ${project.title ?? "Work"}`,
    "",
  ];
  if (project.description) out.push(project.description, "");
  if (project.roles) out.push(`**Role:** ${project.roles}`, "");

  /* The page draws its hero from primaryThumbnail when there is one
     (app/(site)/work/[slug]), so the markdown describes that same picture
     rather than a different one. */
  const heroSource = project.primaryThumbnail ?? project.heroVisual;
  const hero = describeImage(heroSource as never, project.title ?? undefined);
  if (hero) out.push(...imageToMarkdown(hero), "");

  const body = projectBodyToMarkdown(project.body);
  if (body) out.push(body, "");

  out.push("---", "", `[All work](${abs("/work")})`);
  return out.join("\n");
}

/* ---------------------------------------------------------------- blog -- */

function blogIndex(posts: BlogPostCard[]): string {
  const out = [
    ...frontMatter("Blog — Matt Plays", "/blog", { description: "Writing by Matt Plays." }),
    "# Blog",
    "",
  ];
  for (const post of posts) {
    out.push(`## [${post.title}](${abs(`/blog/${post.slug}`)})`, "");
    if (post.date) out.push(`*${post.date}*`, "");
    if (post.excerpt) out.push(post.excerpt, "");
  }
  return out.join("\n");
}

function blogPost(post: BlogPostDetail): string {
  const out = [
    ...frontMatter(`${post.title} — Matt Plays`, `/blog/${post.slug}`, {
      description: post.summary ?? "",
      date: post.date ?? "",
      canonical: post.canonicalUrl ?? "",
    }),
    `# ${post.title}`,
    "",
  ];
  if (post.date) out.push(`*${post.date}*`, "");
  if (post.summary) out.push(post.summary, "");
  if (post.canonicalUrl) {
    out.push(`Originally published at [${post.canonicalLabel ?? post.canonicalUrl}](${post.canonicalUrl}).`, "");
  }
  const lead = describeImage(post.mainImage as never, post.title);
  if (lead) out.push(...imageToMarkdown(lead), "");
  const body = portableTextToMarkdown(post.body);
  if (body) out.push(body, "");
  out.push("---", "", `[All writing](${abs("/blog")})`);
  return out.join("\n");
}

/* ----------------------------------------------------------- changelog -- */

function changelog(entries: ChangelogEntry[]): string {
  const out = [
    ...frontMatter("Changelog — Matt Plays", "/changelog", {
      description: "What changed on mattplays.co, newest first.",
    }),
    "# Changelog",
    "",
  ];
  for (const entry of entries) {
    out.push(`## ${entry.title ?? "Entry"}`, "");
    if (entry.date) out.push(`*${entry.date}*`, "");
    const image = describeImage(entry.image as never, entry.title ?? undefined);
    if (image) out.push(...imageToMarkdown(image), "");
    const body = portableTextToMarkdown(entry.body);
    if (body) out.push(body, "");
  }
  return out.join("\n");
}

/* ------------------------------------------------- about and contact -- */

/** Mirrors the bio in `app/(site)/about/page.tsx`. Change both together. */
function about(): string {
  return [
    ...frontMatter("About — Matt Plays", "/about", {
      description:
        "Matt Plays is a creative director and designer in New England, currently at Watershed.",
    }),
    "# About",
    "",
    "New England-based designer with a thing for skateboarding, rock climbing, and chicken parm’",
    "",
    "I’m Matt Plays, a creative director and designer, currently working at [Watershed](https://watershed.com).",
    "",
    "From dialing-in components to setting the tone with a new direction doc, my goal is to craft brands that look the part and live up to their missions. It helps that I’ve linked up with some good ones.",
    "",
    `I’ve been lucky to get in on [projects that stoke out the design community](${abs("/work/epicurrence")}), [ship products worldwide](${abs("/work/icon-snowskates")}), and [protect public lands](${abs("/work/acadia-type-hike")}).`,
    "",
    "Most days you can find me outside, tinkering on a project, or being comfy at home. Hopefully basking in the sun to good tunes. See you out there ☼",
    "",
    "---",
    "",
    `The About page also lists experience, press and mentions, and a colophon: ${abs("/about")}`,
  ].join("\n");
}

/** Mirrors `app/(site)/contact/page.tsx`. Change both together. */
function contact(): string {
  return [
    ...frontMatter("Contact — Matt Plays", "/contact", {
      description: "How to get in touch with Matt Plays.",
    }),
    "# Contact",
    "",
    "Get in touch about brand and product design work.",
    "",
    `- Email: [matt@mattplays.co](mailto:matt@mattplays.co)`,
    `- The contact form is on [${abs("/contact")}](${abs("/contact")}).`,
    "",
  ].join("\n");
}

/* ------------------------------------------------------------ routing -- */

/** Every path that has a markdown edition, for llms.txt and the sitemap. */
export async function markdownRoutes(): Promise<string[]> {
  const projects = await projects$();
  return [
    "/",
    "/work",
    ...projects.map((p) => `/work/${p.slug}`).filter((p) => !p.endsWith("undefined")),
    "/blog",
    ...PUBLISHED_SLUGS.map((slug) => `/blog/${slug}`),
    "/about",
    "/changelog",
    "/contact",
  ];
}

async function projects$(): Promise<ProjectCard[]> {
  try {
    return await sanityFetch<ProjectCard[]>({ query: allProjectsQuery, tags: ["project"] });
  } catch {
    return [];
  }
}

/**
 * The markdown for a path, or null when the path has no markdown edition.
 * Paths arrive without a trailing slash and without the `.md` suffix.
 */
export async function pageMarkdown(path: string): Promise<string | null> {
  const clean = path.replace(/\/+$/, "") || "/";

  if (clean === "/") return home(await projects$());
  if (clean === "/work") return workIndex(await projects$());
  if (clean === "/about") return about();
  if (clean === "/contact") return contact();

  if (clean === "/changelog") {
    try {
      const entries = await sanityFetch<ChangelogEntry[]>({
        query: allChangelogQuery,
        tags: ["changelogEntry"],
      });
      return changelog(entries);
    } catch {
      return null;
    }
  }

  if (clean === "/blog") {
    try {
      const posts = await sanityFetch<BlogPostCard[]>({
        query: publishedBlogPostsQuery,
        params: { slugs: PUBLISHED_SLUGS },
        tags: ["blogPost"],
      });
      return blogIndex(posts);
    } catch {
      return null;
    }
  }

  const work = clean.match(/^\/work\/([^/]+)$/);
  if (work) {
    try {
      const project = await sanityFetch<ProjectDetail | null>({
        query: projectBySlugQuery,
        params: { slug: work[1] },
        tags: ["project"],
      });
      return project ? caseStudy(project) : null;
    } catch {
      return null;
    }
  }

  const post = clean.match(/^\/blog\/([^/]+)$/);
  if (post) {
    if (!isPublished(post[1])) return null;
    try {
      const doc = await sanityFetch<BlogPostDetail | null>({
        query: blogPostBySlugQuery,
        params: { slug: post[1] },
        tags: ["blogPost"],
      });
      return doc ? blogPost(doc) : null;
    } catch {
      return null;
    }
  }

  return null;
}
