import { NextResponse, type NextRequest } from "next/server";

/*
 * Two editions of every page, one URL each way.
 *
 * An agent can ask for the markdown edition in either of the two ways the
 * convention allows, and this is what makes both work:
 *
 *   curl https://mattplays.co/about -H "Accept: text/markdown"
 *   curl https://mattplays.co/about.md
 *
 * Both are rewritten to /md/<path>, which `app/md/[[...slug]]/route.ts`
 * answers. A browser is never caught by this: it asks for text/html and a
 * wildcard, never for text/markdown by name, and the q-value comparison
 * below means a client that does name markdown but ranks HTML higher still
 * gets HTML.
 *
 * Every HTML response leaves here carrying `Vary: Accept`, so no cache ever
 * serves one edition to a request that wanted the other, and a set of Link
 * headers (RFC 8288) pointing at the markdown twin, the llms.txt index and
 * the sitemap, and the two catalogs of what else the site offers a machine
 * (lib/agents/discovery.ts), so an agent can find all of it from any page.
 */

/** The highest q-value `accept` gives to `type`, or null if it is absent. */
function quality(accept: string, type: string): number | null {
  let best: number | null = null;
  for (const part of accept.split(",")) {
    const [media, ...params] = part.trim().split(";");
    if (media.trim().toLowerCase() !== type) continue;
    const q = params
      .map((p) => p.trim())
      .find((p) => p.startsWith("q="));
    const value = q ? Number.parseFloat(q.slice(2)) : 1;
    const safe = Number.isFinite(value) ? value : 1;
    if (best === null || safe > best) best = safe;
  }
  return best;
}

function prefersMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  const lower = accept.toLowerCase();
  const markdown = quality(lower, "text/markdown");
  if (markdown === null || markdown === 0) return false;
  const html = quality(lower, "text/html");
  // Named markdown and did not rank HTML above it.
  return html === null || markdown >= html;
}

/**
 * Paths that have no markdown edition and should never be rewritten. The
 * last two are what the site says to agents about itself (lib/agents): the
 * MCP server, and the documents under /.well-known, one of which is a
 * SKILL.md that must be served as the file it is.
 */
const SKIP = /^\/(api|studio|_next|_vercel|md|mcp|\.well-known)(\/|$)/;
const FILE = /\.[a-z0-9]+$/i;

function toMarkdown(request: NextRequest, path: string) {
  const url = request.nextUrl.clone();
  url.pathname = `/md${path === "/" ? "" : path}`;
  const response = NextResponse.rewrite(url);
  response.headers.set("Vary", "Accept");
  return response;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (SKIP.test(pathname)) return NextResponse.next();

  /*
   * `?edit=<key>` on any page is the way into edit mode, and `?edit=off` the
   * way out. Neither can be done from here -- draft mode is switched by a
   * route handler -- so the request is handed to /api/edit with the page it
   * came from, and comes back to that page with the key gone from the
   * address. Nothing is checked here; the route does the checking
   * (lib/edit/session.ts).
   */
  if (request.nextUrl.searchParams.has("edit")) {
    const value = request.nextUrl.searchParams.get("edit") ?? "";
    const url = request.nextUrl.clone();
    url.pathname = "/api/edit";
    url.search = "";
    if (value === "off" || value === "exit") url.searchParams.set("exit", "1");
    else url.searchParams.set("key", value);
    url.searchParams.set("to", pathname);
    return NextResponse.redirect(url);
  }

  // /about.md, /work/rock-dove.md, and /index.md for the home page.
  if (pathname.endsWith(".md")) {
    const path = pathname === "/index.md" ? "/" : pathname.slice(0, -3);
    return toMarkdown(request, path);
  }

  // A real file (favicon, image, sitemap.xml) is served as it is.
  if (FILE.test(pathname)) return NextResponse.next();

  if (prefersMarkdown(request.headers.get("accept"))) {
    return toMarkdown(request, pathname);
  }

  const response = NextResponse.next();
  /* Append rather than set: Next writes its own Vary for the router, and a
     cache combines repeated Vary headers, so both survive. Losing `Accept`
     here would let a CDN hand an agent the HTML it cached for a browser. */
  response.headers.append("Vary", "Accept");
  const md = pathname === "/" ? "/index.md" : `${pathname.replace(/\/+$/, "")}.md`;
  response.headers.set(
    "Link",
    [
      `<${md}>; rel="alternate"; type="text/markdown"`,
      `</llms.txt>; rel="describedby"; type="text/plain"`,
      `</sitemap.xml>; rel="sitemap"; type="application/xml"`,
      `</.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/ai-catalog+json"`,
      `</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"`,
    ].join(", "),
  );
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
