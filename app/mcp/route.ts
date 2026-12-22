import { answer, rpcError } from "@/lib/agents/mcp";

/*
 * The MCP server's address: Streamable HTTP, without sessions or streams.
 *
 * A client POSTs JSON-RPC and gets JSON back. There is nothing the server
 * would ever send unprompted, so GET (which would open a stream for that)
 * is answered 405, as the transport allows. What the messages mean is in
 * lib/agents/mcp.ts; what the server is, for a client that has not
 * connected yet, is at /mcp/server-card.
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  "Access-Control-Max-Age": "86400",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS },
  });

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(rpcError(null, -32700, "Parse error"), 400);
  }

  if (Array.isArray(body)) {
    if (!body.length) return json(rpcError(null, -32600, "Invalid request"), 400);
    const answers = (await Promise.all(body.slice(0, 20).map(answer))).filter(Boolean);
    return answers.length ? json(answers) : new Response(null, { status: 202, headers: CORS });
  }

  const reply = await answer(body);
  // Notifications and responses are taken in and not answered.
  return reply ? json(reply) : new Response(null, { status: 202, headers: CORS });
}

const notAllowed = () =>
  new Response(JSON.stringify(rpcError(null, -32000, "This server answers POST only.")), {
    status: 405,
    headers: { Allow: "POST, OPTIONS", "Content-Type": "application/json", ...CORS },
  });

export const GET = notAllowed;
export const DELETE = notAllowed;

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
