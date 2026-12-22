import { type NextRequest, NextResponse } from "next/server";
import { SITE_COPY_ID, SITE_COPY_TYPE } from "@/lib/copy/registry";
import { publishedId } from "@/lib/edit/fields";
import { refusal } from "@/lib/edit/session";
import { writer } from "@/sanity/lib/editClient";

export const dynamic = "force-dynamic";

/**
 * Where the page's documents stand: is there a draft, and is anything
 * published?
 *
 *   GET ?ids=<id>,<id>   ->   [{ id, title, type, draft, published }]
 *
 * A page can draw from more than one: a case study is its project and, in
 * the footer under it, the Site copy. The bar asks about all of them so it
 * can say what is waiting to be published and name it before publishing.
 */
export async function GET(request: NextRequest) {
  const no = refusal(request);
  if (no) return NextResponse.json({ error: no.message }, { status: no.status });
  if (!writer) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const ids = (request.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map((id) => publishedId(id))
    .filter((id): id is string => Boolean(id))
    .slice(0, 8);
  if (!ids.length) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const found = await writer.fetch<{ _id: string; _type: string; title?: string }[]>(
    `*[_id in $all]{ _id, _type, title }`,
    { all: ids.flatMap((id) => [id, `drafts.${id}`]) },
  );
  return NextResponse.json(
    ids.map((id) => {
      const draft = found.find((doc) => doc._id === `drafts.${id}`);
      const published = found.find((doc) => doc._id === id);
      const type = (draft ?? published)?._type ?? (id === SITE_COPY_ID ? SITE_COPY_TYPE : null);
      return {
        id,
        type,
        title: type === SITE_COPY_TYPE ? "Site copy" : ((draft ?? published)?.title ?? id),
        draft: Boolean(draft),
        published: Boolean(published),
      };
    }),
  );
}
