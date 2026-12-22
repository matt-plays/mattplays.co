import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

/**
 * Reads and writes content/published-posts.json: the list of blog posts that
 * are published (lib/publishedPosts.ts). It is what /blog/review saves to.
 *
 * It exists on a development server only. Anywhere else there is no working
 * copy of the code to write to, and no one who should be writing to it, so
 * every method answers 404. On a development server it takes a write only
 * from a page of the same server, and the only thing it can be made to write
 * is a sorted list of slugs.
 */

export const dynamic = "force-dynamic";

const FILE = path.join(process.cwd(), "content", "published-posts.json");
const DEV = process.env.NODE_ENV === "development";
const SLUG = /^[a-z0-9][a-z0-9-]{0,95}$/;

const gone = () => new NextResponse(null, { status: 404 });

async function read(): Promise<string[]> {
  try {
    const list: unknown = JSON.parse(await fs.readFile(FILE, "utf8"));
    return Array.isArray(list) ? list.filter((slug): slug is string => typeof slug === "string") : [];
  } catch {
    return [];
  }
}

export async function GET() {
  if (!DEV) return gone();
  return NextResponse.json({ slugs: await read() });
}

export async function POST(request: Request) {
  if (!DEV) return gone();

  /* Only from this server's own pages. */
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) {
    return NextResponse.json({ error: "Not from this site." }, { status: 403 });
  }

  let body: { slug?: unknown; published?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Not JSON." }, { status: 400 });
  }
  const { slug, published } = body;
  if (typeof slug !== "string" || !SLUG.test(slug) || typeof published !== "boolean") {
    return NextResponse.json({ error: "Expected { slug, published }." }, { status: 400 });
  }

  const slugs = new Set(await read());
  if (published) slugs.add(slug);
  else slugs.delete(slug);
  const list = [...slugs].sort();

  await fs.writeFile(FILE, `${JSON.stringify(list, null, 2)}\n`);
  return NextResponse.json({ slugs: list });
}
