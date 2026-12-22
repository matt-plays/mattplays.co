import { randomBytes } from "node:crypto";
import { toBlocks } from "@/lib/edit/portable";
import { writer } from "@/sanity/lib/editClient";
import { FIELDS, LISTS, SITE_COPY_ID, SITE_COPY_TYPE, type Rich } from "./registry";

/**
 * The Site copy document, filled in with what the site already says.
 *
 * The site does not need the document: every line has its default
 * (lib/copy/registry.ts). But a Studio full of empty fields is a poor place
 * to change one word of a sentence, and a list's rows can only be edited on
 * the page once they have keys to be addressed by. So the first time anyone
 * enters edit mode the document is made, as a DRAFT, holding every default
 * as it stands -- and after that the Studio shows the real copy, and the
 * page can edit all of it.
 *
 * A draft changes nothing on the site, and this one says exactly what the
 * site says anyway, so publishing it changes nothing either. It is the copy
 * moving house, not the copy changing.
 *
 * If the document is already there, only what it lacks is added -- a field
 * that was named after it was first made -- and only to the draft. A
 * published document with no draft is left alone: opening edit mode should
 * not, by itself, leave "unpublished changes" behind.
 *
 * Server only.
 */

const key = () => randomBytes(6).toString("hex");

function defaults(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [name, field] of Object.entries(FIELDS)) {
    out[name] = field.kind === "rich" ? toBlocks(field.value as Rich) : field.value;
  }
  for (const [name, list] of Object.entries(LISTS)) {
    out[name] = list.rows.map((row) => ({ _key: key(), _type: `${name}_row`, ...row }));
  }
  return out;
}

export function seedDocument(id: string): { _id: string; _type: string } & Record<string, unknown> {
  return { _id: id, _type: SITE_COPY_TYPE, ...defaults() };
}

export async function ensureSiteCopy(): Promise<void> {
  if (!writer) return;
  const draftId = `drafts.${SITE_COPY_ID}`;
  try {
    const [draft, published] = await Promise.all([
      writer.getDocument<Record<string, unknown>>(draftId),
      writer.getDocument<Record<string, unknown>>(SITE_COPY_ID),
    ]);
    if (!draft && !published) {
      await writer.createIfNotExists(seedDocument(draftId));
      return;
    }
    if (!draft) return;
    const missing = Object.fromEntries(Object.entries(defaults()).filter(([name]) => draft[name] === undefined));
    if (Object.keys(missing).length) await writer.patch(draftId).setIfMissing(missing).commit();
  } catch (error) {
    // Edit mode still works without it; the lists just are not editable yet.
    console.error("[edit] could not prepare the site copy", error instanceof Error ? error.message : error);
  }
}
