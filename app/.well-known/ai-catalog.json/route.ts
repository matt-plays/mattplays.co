import { document, MCP, WELL_KNOWN } from "@/lib/agents/discovery";
import { SITE } from "@/lib/markdown/pages";

/*
 * The AI catalog (Agentic Resource Discovery): the one list an agent or a
 * registry reads to learn what this site offers a machine. Each entry points
 * at a document that describes the thing in its own format.
 */

export const dynamic = "force-static";

const HOST = new URL(SITE.url).host;

export function GET() {
  return document(
    {
      specVersion: "0.9",
      host: { displayName: SITE.name, identifier: `did:web:${HOST}` },
      entries: [
        {
          identifier: `urn:air:${HOST}:site:mcp`,
          type: "application/mcp-server-card+json",
          url: MCP.card,
          displayName: `${SITE.name} MCP server`,
          description: MCP.description,
          representativeQueries: [
            "Who is Matt Plays and what does he do?",
            "Show me Matt Plays's brand design work",
            "What has Matt Plays written on his blog?",
            "How do I get in touch with Matt Plays?",
          ],
        },
        {
          identifier: `urn:air:${HOST}:markdown:api`,
          type: "application/linkset+json",
          url: `${SITE.url}${WELL_KNOWN.apiCatalog}`,
          displayName: `${SITE.name} markdown edition`,
          description: "Every page of the site as markdown, over plain HTTP.",
          representativeQueries: [
            "Fetch a page of mattplays.co as markdown",
            "List every page on mattplays.co",
          ],
        },
      ],
    },
    "application/ai-catalog+json",
  );
}
