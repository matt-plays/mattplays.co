import { createHash } from "node:crypto";
import { SITE } from "@/lib/markdown/pages";

/*
 * What this site tells an agent about itself, in one place.
 *
 * Several small documents describe the same few things to different
 * readers: the MCP server card, the AI catalog, the API catalog, the OpenAPI
 * description, the skills index. Each has its own route under app/, and each
 * reads its facts from here, so none of them can describe a different site
 * from the others.
 *
 * Everything listed is something the site really does. There are two ways
 * to read it -- the markdown edition of every page (middleware.ts) and the
 * MCP server at /mcp (lib/agents/mcp.ts) -- and both are read-only.
 */

export const MCP = {
  /** Reverse-DNS, one slash: the form a server card's name has to take. */
  name: "co.mattplays/site",
  title: "Matt Plays",
  version: "1.0.0",
  /** A server card allows a hundred characters here. */
  description: "Read the portfolio of designer Matt Plays: work, writing and about, as markdown.",
  url: `${SITE.url}/mcp`,
  card: `${SITE.url}/mcp/server-card`,
};

export const WELL_KNOWN = {
  aiCatalog: "/.well-known/ai-catalog.json",
  apiCatalog: "/.well-known/api-catalog",
  openapi: "/.well-known/openapi.json",
  skills: "/.well-known/agent-skills/index.json",
};

/** Open to any origin, and kept for an hour: none of this changes often. */
const SHARED = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=3600",
};

export function document(body: unknown, type: string, extra: Record<string, string> = {}) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body, null, 2), {
    headers: { "Content-Type": type, ...SHARED, ...extra },
  });
}

/* -------------------------------------------------------------- skills -- */

export interface Skill {
  name: string;
  description: string;
  body: string;
}

const readDescription =
  "Read mattplays.co, the portfolio of designer Matt Plays, as markdown: find a page, fetch its markdown edition, and cite it. Use when asked about Matt Plays, his work, his writing or how to reach him.";

export const SKILLS: Skill[] = [
  {
    name: "read-mattplays",
    description: readDescription,
    body: [
      "---",
      "name: read-mattplays",
      `description: ${readDescription}`,
      "---",
      "",
      "# Read mattplays.co",
      "",
      `${SITE.description}`,
      "",
      "Every page on the site has a markdown edition, written from the same",
      "content the HTML page is built from. Read that, not the HTML.",
      "",
      "## Find a page",
      "",
      `Fetch ${SITE.url}/llms.txt. It lists every page with a markdown edition:`,
      "the main pages, each project under Work, and each post under Writing.",
      "",
      "## Read a page",
      "",
      "Either of these returns the markdown edition:",
      "",
      "```",
      `curl ${SITE.url}/about.md`,
      `curl ${SITE.url}/about -H "Accept: text/markdown"`,
      "```",
      "",
      "The home page is `/index.md`. A path with no page answers 404 with a",
      "short markdown note.",
      "",
      "## Or use the MCP server",
      "",
      `A read-only MCP server is at ${MCP.url} (Streamable HTTP, no sign-in).`,
      "It has two tools: `list_pages`, which returns the same index as",
      "llms.txt, and `read_page`, which takes a `path` such as `/work` and",
      "returns that page as markdown.",
      "",
      "## Using what you read",
      "",
      "- Cite the page's own URL (the `url` in its front matter), not the `.md` one.",
      "- Images carry their alt text. One marked `(no alt text)` is named from",
      "  its file; do not describe what it shows.",
      "- The site asks, in robots.txt, that it be read to answer questions and",
      "  not used to train models.",
      "- To get in touch with Matt, send people to the contact page:",
      `  ${SITE.url}/contact`,
      "",
    ].join("\n"),
  },
];

export const skillPath = (name: string) => `/.well-known/agent-skills/${name}/SKILL.md`;

/** sha256 of the file exactly as it is served, the form the index asks for. */
export const skillDigest = (skill: Skill) =>
  `sha256:${createHash("sha256").update(skill.body, "utf8").digest("hex")}`;
