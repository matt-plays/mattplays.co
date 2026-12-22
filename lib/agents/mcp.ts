import { siteIndexText } from "@/lib/markdown/llms";
import { pageMarkdown, SITE } from "@/lib/markdown/pages";
import { MCP } from "./discovery";

/*
 * The site as an MCP server.
 *
 * It does what the markdown edition does, for a client that speaks MCP
 * rather than HTTP: one tool lists the pages, one reads a page. Nothing here
 * writes anything, and nothing needs a sign-in.
 *
 * It is written by hand rather than with the SDK because there is so little
 * of it. The server keeps no session: every request is answered from what it
 * carries, which is all the Streamable HTTP transport asks of a server that
 * never has anything to say unprompted. app/mcp/route.ts is the transport;
 * this is the protocol.
 */

/** Newest first. A client that asks for one of these gets it back. */
const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

export const TOOLS = [
  {
    name: "list_pages",
    title: "List pages",
    description:
      "List every page on mattplays.co that can be read: the main pages, each project under Work, and each blog post, with a line on what each is. Call this first to find a path for read_page.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { title: "List pages", ...readOnly },
  },
  {
    name: "read_page",
    title: "Read a page",
    description:
      "Read one page of mattplays.co as markdown, with its title and canonical URL in the front matter. Takes the page's path, such as / or /about or /work/<slug>.",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "The page's path, e.g. /about. A full mattplays.co URL works too.",
        },
      },
      required: ["path"],
      additionalProperties: false,
    },
    annotations: { title: "Read a page", ...readOnly },
  },
];

/** `/about`, `/about.md`, `about/` and the full URL all mean the same page. */
export function toPath(input: string): string {
  let path = input.trim();
  try {
    if (/^https?:\/\//i.test(path)) path = new URL(path).pathname;
  } catch {
    /* not a URL after all; read it as a path */
  }
  path = `/${path}`.replace(/\/+/g, "/").replace(/[?#].*$/, "");
  if (path.endsWith(".md")) path = path.slice(0, -3);
  if (path === "/index") path = "/";
  return path.replace(/\/+$/, "") || "/";
}

const text = (body: string, isError = false) => ({
  content: [{ type: "text", text: body }],
  ...(isError ? { isError: true } : {}),
});

async function callTool(name: unknown, args: Record<string, unknown>) {
  if (name === "list_pages") return text(await siteIndexText());
  if (name === "read_page") {
    if (typeof args.path !== "string" || !args.path.trim()) {
      return text("read_page needs a `path`, such as /about.", true);
    }
    const path = toPath(args.path);
    const body = await pageMarkdown(path);
    if (!body) {
      return text(`There is no page at ${path}. Call list_pages to see every page that can be read.`, true);
    }
    return text(body);
  }
  return null;
}

type Id = string | number | null;
interface Rpc {
  jsonrpc?: unknown;
  id?: Id;
  method?: unknown;
  params?: Record<string, unknown>;
}

const result = (id: Id, value: unknown) => ({ jsonrpc: "2.0", id, result: value });
export const rpcError = (id: Id, code: number, message: string) => ({
  jsonrpc: "2.0",
  id,
  error: { code, message },
});

/** Answer one JSON-RPC message. A notification has no answer, and gets null. */
export async function answer(message: unknown): Promise<object | null> {
  if (!message || typeof message !== "object" || Array.isArray(message)) {
    return rpcError(null, -32600, "Invalid request");
  }
  const { jsonrpc, id, method, params = {} } = message as Rpc;
  const isNotification = id === undefined;
  if (jsonrpc !== "2.0" || typeof method !== "string") {
    // A response sent our way (no method) is not something to answer.
    return isNotification || method === undefined ? null : rpcError(id ?? null, -32600, "Invalid request");
  }
  if (isNotification) return null;
  const rid = id ?? null;

  switch (method) {
    case "initialize": {
      const asked = params.protocolVersion;
      return result(rid, {
        protocolVersion: typeof asked === "string" && PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: MCP.name, title: MCP.title, version: MCP.version, websiteUrl: SITE.url },
        instructions:
          "The portfolio of designer Matt Plays, read-only. Call list_pages to see what there is, then read_page with a path. Cite the url in a page's front matter.",
      });
    }
    case "ping":
      return result(rid, {});
    case "tools/list":
      return result(rid, { tools: TOOLS });
    case "tools/call": {
      const args = params.arguments;
      try {
        const out = await callTool(
          params.name,
          args && typeof args === "object" ? (args as Record<string, unknown>) : {},
        );
        return out ? result(rid, out) : rpcError(rid, -32602, `Unknown tool: ${String(params.name)}`);
      } catch (err) {
        console.error(err);
        return result(rid, text("The page could not be read just now. Try again in a moment.", true));
      }
    }
    default:
      return rpcError(rid, -32601, `Method not found: ${method}`);
  }
}
