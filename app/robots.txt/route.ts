import { NextResponse } from "next/server";
import { SITE } from "@/lib/markdown/pages";

/*
 * robots.txt, written by hand rather than by Next's metadata route, because
 * it carries two things that route cannot express: a Content-Signal line and
 * a pointer to llms.txt.
 *
 * Content-Signal (contentsignals.org) says what may be done with what is
 * read here. The stance below lets agents read the site and answer questions
 * with it, and asks that it not be used as training data:
 *
 *   search=yes     may be indexed and linked
 *   ai-input=yes   may be read to answer someone's question, with citation
 *   ai-train=no    may not be used to train a model
 *
 * That is a preference, not a fence; it is a statement of terms for the
 * crawlers that honour it.
 */

export const dynamic = "force-static";

export function GET() {
  const body = [
    "# What may be done with what is read here.",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "",
    "User-agent: *",
    "Allow: /",
    "Disallow: /studio",
    "Disallow: /api",
    "",
    "# The markdown edition of every page is indexed here.",
    `# ${SITE.url}/llms.txt`,
    "",
    "# What else the site offers an agent: an MCP server and a skill.",
    `Agentmap: ${SITE.url}/.well-known/ai-catalog.json`,
    "",
    `Sitemap: ${SITE.url}/sitemap.xml`,
    "",
  ].join("\n");

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
