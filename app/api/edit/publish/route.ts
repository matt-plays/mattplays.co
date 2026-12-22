import { revalidateTag } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { EDITABLE_TYPES, publishedId, type EditableDoc } from "@/lib/edit/fields";
import { refusal } from "@/lib/edit/session";
import { writer } from "@/sanity/lib/editClient";

export const dynamic = "force-dynamic";

/**
 * Publish: the draft becomes the document, and the site is told.
 *
 *   POST { id }
 *
 * What the Studio's Publish button does: the draft is written over the
 * published document under its own id and the draft is removed, in one
 * transaction so there is never a moment with both or neither. For a project
 * that has only ever been a draft this is the moment it appears on the site
 * -- in the work list, the menu and at its own address -- which is why the
 * page asks before it calls this.
 *
 * It publishes the whole draft, not only what this session changed: a draft
 * is one thing, and whatever else was waiting in it goes out too.
 *
 * Then everything read from that kind of document is thrown away, the same
 * call the Sanity webhook makes (app/api/revalidate).
 *
 * Thrown away, not marked stale. `revalidateTag(tag, "max")` is
 * stale-while-revalidate: the next visitor is served the old read while a
 * new one is fetched behind them, and a page drawn again in that moment is
 * drawn from the old read and then kept, with nothing left to say it is
 * wrong. `{ expire: 0 }` is what Next gives a route handler for "this is
 * out of date as of now": the next read waits for Sanity.
 */
export async function POST(request: NextRequest) {
  const no = refusal(request);
  if (no) return NextResponse.json({ error: no.message }, { status: no.status });
  if (!writer) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let payload: { id?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const id = publishedId(payload.id);
  if (!id) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const draftId = `drafts.${id}`;
  const draft = await writer.getDocument<EditableDoc & { _rev?: string; _updatedAt?: string }>(draftId);
  if (!draft) return NextResponse.json({ error: "There is no draft to publish." }, { status: 409 });
  if (!EDITABLE_TYPES.has(draft._type)) {
    return NextResponse.json({ error: "That document cannot be published from the page." }, { status: 404 });
  }

  try {
    const { _rev, _updatedAt, ...rest } = draft;
    void _updatedAt;
    await writer
      .transaction()
      .createOrReplace({ ...rest, _id: id })
      .delete(draftId)
      .commit();
    void _rev;
  } catch (error) {
    console.error("[edit] publish failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Sanity refused the publish." }, { status: 502 });
  }

  revalidateTag(draft._type, { expire: 0 });
  return NextResponse.json({ ok: true, published: id });
}
