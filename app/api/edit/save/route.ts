import { type NextRequest, NextResponse } from "next/server";
import { EDITABLE_TYPES, publishedId, resolve, type Change, type EditableDoc } from "@/lib/edit/fields";
import { SITE_COPY_ID } from "@/lib/copy/registry";
import { seedDocument } from "@/lib/copy/seed";
import { refusal } from "@/lib/edit/session";
import { writer } from "@/sanity/lib/editClient";

export const dynamic = "force-dynamic";

/**
 * Save: what was changed on the page, written to the document's DRAFT.
 *
 *   POST { id, changes: [{ path, value }] }
 *
 * Never the published document. A save is a private act -- the page in edit
 * mode is drawn from drafts, so the editor sees it straight away and nobody
 * else sees it at all -- and Publish is the separate, deliberate one
 * (../publish). If the document has no draft yet, one is made from the
 * published document first, exactly as the Studio does when a published
 * document is first touched. The Site copy document may not exist at all
 * yet; its draft is then made whole, with every line the site already says
 * (lib/copy/seed.ts), so the first save does not leave a document holding
 * one field.
 *
 * Every change is resolved against the stored document before anything is
 * written (lib/edit/fields.ts), and it is all or nothing: one address that
 * is not editable and the whole save is refused, so a page is never left
 * half saved.
 */
export async function POST(request: NextRequest) {
  const no = refusal(request);
  if (no) return NextResponse.json({ error: no.message }, { status: no.status });
  if (!writer) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let payload: { id?: unknown; changes?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const id = publishedId(payload.id);
  const changes = payload.changes as Change[] | undefined;
  if (!id || !Array.isArray(changes) || changes.length === 0 || changes.length > 200) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const draftId = `drafts.${id}`;
  const [draft, published] = await Promise.all([
    writer.getDocument<EditableDoc>(draftId),
    writer.getDocument<EditableDoc>(id),
  ]);
  const fresh = !draft && !published && id === SITE_COPY_ID ? (seedDocument(draftId) as EditableDoc) : null;
  const doc = draft ?? published ?? fresh;
  if (!doc || !EDITABLE_TYPES.has(doc._type)) {
    return NextResponse.json({ error: "That document cannot be edited from the page." }, { status: 404 });
  }

  const set: Record<string, unknown> = {};
  const unset: string[] = [];
  for (const change of changes) {
    const result = resolve(doc, change);
    if ("error" in result) {
      return NextResponse.json(
        { error: result.error, path: Array.isArray(change?.path) ? change.path : null },
        { status: 422 },
      );
    }
    Object.assign(set, result.set);
    unset.push(...(result.unset ?? []));
  }

  try {
    const tx = writer.transaction();
    if (!draft && published) {
      const { _rev, _updatedAt, ...rest } = published as EditableDoc & { _rev?: string; _updatedAt?: string };
      void _rev;
      void _updatedAt;
      tx.createIfNotExists({ ...rest, _id: draftId });
    } else if (fresh) {
      tx.createIfNotExists(fresh);
    }
    tx.patch(draftId, (patch) => {
      let next = patch;
      if (Object.keys(set).length) next = next.set(set);
      if (unset.length) next = next.unset(unset);
      return next;
    });
    await tx.commit();
  } catch (error) {
    console.error("[edit] save failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Sanity refused the save." }, { status: 502 });
  }

  return NextResponse.json({ ok: true, saved: changes.length });
}
