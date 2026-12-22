import { document, MCP, WELL_KNOWN } from "@/lib/agents/discovery";
import { SITE } from "@/lib/markdown/pages";

/*
 * The API catalog (RFC 9727): the APIs this site has, as a linkset.
 *
 * There are two, and both read the site: the markdown edition, which is
 * plain HTTP and described in OpenAPI, and the MCP server. Each entry says
 * where its machine-readable description is, where the words about it are,
 * and what to fetch to see that it is up.
 */

export const dynamic = "force-static";

const SELF = `${SITE.url}${WELL_KNOWN.apiCatalog}`;
const TYPE = 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"';
const LINK = { Link: `<${SELF}>; rel="api-catalog"` };

export function GET() {
  return document(
    {
      linkset: [
        {
          anchor: SITE.url,
          "service-desc": [
            { href: `${SITE.url}${WELL_KNOWN.openapi}`, type: "application/vnd.oai.openapi+json;version=3.1" },
          ],
          "service-doc": [{ href: `${SITE.url}/llms.txt`, type: "text/plain" }],
          status: [{ href: `${SITE.url}/index.md`, type: "text/markdown" }],
        },
        {
          anchor: MCP.url,
          "service-desc": [{ href: MCP.card, type: "application/mcp-server-card+json" }],
          "service-doc": [
            { href: `${SITE.url}/.well-known/agent-skills/read-mattplays/SKILL.md`, type: "text/markdown" },
          ],
        },
      ],
    },
    TYPE,
    LINK,
  );
}

/** HEAD carries the pointer and no body, which is what the RFC asks of it. */
export function HEAD() {
  return new Response(null, {
    headers: { "Content-Type": TYPE, "Access-Control-Allow-Origin": "*", ...LINK },
  });
}
