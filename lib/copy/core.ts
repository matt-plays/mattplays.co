import { keepTogether } from "@/lib/keepTogether";
import { createElement, type ReactNode } from "react";
import { editRich, editText, type EditTarget } from "@/components/edit/editable";
import { FIELDS, LISTS, SITE_COPY_ID, type FieldKey, type ListKey, type Rich } from "./registry";
import { fromBlocks, richToEditHtml } from "./rich";

/**
 * Reading the site's copy, the same way on the server and in the browser.
 *
 * `makeCopy` is given what the Site copy document holds -- all of it on the
 * server, the handful of fields a client component reads in the browser --
 * and whether the page is being edited, and answers by name:
 *
 *   t("home_hero_headline")        the words, or the default if there are none
 *   rich("about_bio")              paragraphs, likewise
 *   rows("about_experience")       a list's rows, likewise
 *   e("home_hero_headline")        what makes that element editable in edit
 *                                  mode; an empty object otherwise
 *   span("home_ring_button")       the words as something to put inside an
 *                                  element that is not theirs to mark -- a
 *                                  button, a heading drawn by a component:
 *                                  the bare string, or in edit mode a span
 *                                  that can be typed into
 *   eRich("about_bio")             the same for paragraphs; null otherwise
 *                                  (`inline` where the region sits inside a
 *                                  paragraph and may not hold one itself)
 *   eRow("about_values", row, "title")   the same for one cell of a list
 *
 * A field that is empty in Sanity is the default, not a blank: clearing a
 * field is how to get the built-in line back, and a page never loses a
 * heading because a field was emptied by mistake.
 *
 * No server imports: lib/copy/server.ts and components/copy/CopyProvider
 * are the two ways in.
 */

export type CopyValues = Record<string, unknown>;
export type Row<K extends ListKey> = (typeof LISTS)[K]["rows"][number] & { _key?: string } & Record<string, unknown>;

const TARGET: EditTarget = { id: SITE_COPY_ID };

export interface Copy {
  editing: boolean;
  t(key: FieldKey): string;
  rich(key: FieldKey): Rich;
  rows<K extends ListKey>(key: K): Row<K>[];
  e(key: FieldKey, options?: { placeholder?: string }): Record<string, unknown>;
  span(key: FieldKey): ReactNode;
  eRich(key: FieldKey, options?: { inline?: boolean }): Record<string, unknown> | null;
  eRow(list: ListKey, row: { _key?: string }, field: string): Record<string, unknown>;
}

export function makeCopy(values: CopyValues | null | undefined, editing: boolean): Copy {
  const held = values ?? {};
  /* Two-word names are held on one line when read for the page, and left as
     they are stored when read for editing (lib/keepTogether.ts). */
  const keep = <T,>(value: T): T => (editing ? value : keepTogether(value));

  const t = (key: FieldKey): string => {
    const value = held[key];
    if (typeof value === "string" && value.trim()) return keep(value);
    const fallback = FIELDS[key].value;
    return typeof fallback === "string" ? keep(fallback) : "";
  };

  const rich = (key: FieldKey): Rich => {
    const fallback = FIELDS[key].value;
    return keep(
      fromBlocks(held[key]) ?? (typeof fallback === "string" ? [[{ text: fallback }]] : (fallback as Rich)),
    );
  };

  const rows = <K extends ListKey>(key: K): Row<K>[] => {
    const value = held[key];
    if (Array.isArray(value) && value.length) return keep(value as Row<K>[]);
    return keep(LISTS[key].rows as unknown as Row<K>[]);
  };

  const e: Copy["e"] = (key, options) =>
    editing
      ? editText(TARGET, [key], { lines: FIELDS[key].kind === "lines", placeholder: options?.placeholder })
      : {};

  return {
    editing,
    t,
    rich,
    rows,
    e,
    span: (key) => (editing ? createElement("span", e(key), t(key)) : t(key)),
    eRich: (key, options) =>
      editing ? editRich(TARGET, [key], richToEditHtml(rich(key), options?.inline)) : null,
    eRow: (list, row, field) => {
      if (!editing || !row._key) return {};
      const kind = LISTS[list].fields.find((candidate) => candidate.name === field)?.kind;
      if (kind !== "line" && kind !== "lines") return {};
      return editText(TARGET, [list, row._key, field], { lines: kind === "lines" });
    },
  };
}

/** The fields a client component reads: all the browser is ever sent. */
export const CLIENT_KEYS = (Object.keys(FIELDS) as FieldKey[]).filter(
  (key) => "client" in FIELDS[key] && FIELDS[key].client,
);
