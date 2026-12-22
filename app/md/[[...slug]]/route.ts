import { NextResponse } from "next/server";
import { pageMarkdown, SITE } from "@/lib/markdown/pages";

/*
 * The markdown edition of a page.
 *
 * Nothing links here directly. `middleware.ts` sends two kinds of request
 * this way: one that asked for `text/markdown` in its Accept header, and one
 * for a path ending in `.md`. Both arrive as /md/<path>, and both get the
 * same body.
 *
 * The headers matter as much as the body. `Vary: Accept` keeps a cache from
 * handing an agent's markdown to a browser, `Content-Location` names the
 * stable URL this body also lives at, and the canonical `Link` points back
 * at the HTML page so the two editions are one page to anything counting.
 */

export const revalidate = 3600;

function markdownResponse(body: string, path: string, status = 200) {
  const canonical = `${SITE.url}${path === "/" ? "" : path}`;
  return new NextResponse(body, {
    status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Location": path === "/" ? "/index.md" : `${path}.md`,
      Link: `<${canonical}>; rel="canonical"`,
      "Access-Control-Allow-Origin": "*",
      Vary: "Accept",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug?: string[] }> },
) {
  const { slug } = await params;
  const path = `/${(slug ?? []).join("/")}`.replace(/\/+$/, "") || "/";

  const body = await pageMarkdown(path);
  if (!body) {
    return markdownResponse(
      [
        `# Not found`,
        "",
        `There is no page at \`${path}\`.`,
        "",
        `Every page with a markdown edition is listed at ${SITE.url}/llms.txt.`,
        "",
      ].join("\n"),
      path,
      404,
    );
  }

  return markdownResponse(body, path);
}
