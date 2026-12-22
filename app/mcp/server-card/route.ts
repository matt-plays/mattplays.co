import { document, MCP } from "@/lib/agents/discovery";
import { SITE } from "@/lib/markdown/pages";

/*
 * The MCP server's card (SEP-2127): what the server at /mcp is and where to
 * reach it, for a client deciding whether to connect. It names the server
 * and its address and nothing else; the tools are learned by connecting.
 * Clients find this through /.well-known/ai-catalog.json.
 */

export const dynamic = "force-static";

export function GET() {
  return document(
    {
      $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
      name: MCP.name,
      version: MCP.version,
      title: MCP.title,
      description: MCP.description,
      websiteUrl: SITE.url,
      remotes: [{ type: "streamable-http", url: MCP.url }],
    },
    "application/mcp-server-card+json",
  );
}
