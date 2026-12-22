import { type NextRequest, NextResponse } from "next/server";
import { publishedId } from "@/lib/edit/fields";
import { refusal } from "@/lib/edit/session";
import { writer } from "@/sanity/lib/editClient";

export const dynamic = "force-dynamic";

/**
 * Where a document stands: is there a draft, and is anything published?
 *
 *   GET ?id=<document id>   ->   { draft, published }
 *
 * The bar on the page asks this so it can say whether Publish has anything
 * to do, and whether pressing it would put a page on the site for the first
 * time.
 */
export async function GET(request: NextRequest) {
  const no = refusal(request);
  if (no) return NextResponse.json({ error: no.message }, { status: no.status });
  if (!writer) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const id = publishedId(request.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const found = await writer.fetch<string[]>(`*[_id in [$id, $draft]]._id`, { id, draft: `drafts.${id}` });
  return NextResponse.json({ draft: found.includes(`drafts.${id}`), published: found.includes(id) });
}
