/**
 * What makes a piece of copy editable on the page.
 *
 * A component that draws copy out of Sanity is handed an `edit` target when
 * the page is in edit mode and nothing when it is not, and spreads
 * `editText(...)` onto the element that holds the words. Outside edit mode
 * that is an empty object: the markup a visitor gets has no trace of any of
 * this. In edit mode the element says which document it belongs to and
 * where in it the words live, and becomes a plain-text editing region; the
 * bar (components/edit/EditBar) finds them by those attributes.
 *
 * The address is a path into the document, written with slashes --
 * "body/5dd5c68a3675/overline" -- and is only a request. The server decides
 * what may actually be written there (lib/edit/fields.ts).
 *
 * Paragraphs with bold, italics and links are a different kind of region,
 * drawn from HTML rather than from React children; see `editRich`.
 *
 * No server-only imports here: the case study hero is a client component
 * and uses this too.
 */
export interface EditTarget {
  /** The document's published id. Saving writes its draft. */
  id: string;
}

type Maybe = EditTarget | null | undefined;

/** A line of plain text. `lines` lets Return make a line break. */
export function editText(edit: Maybe, path: string[], options: { lines?: boolean; placeholder?: string } = {}) {
  if (!edit) return {};
  return {
    "data-edit": edit.id,
    "data-edit-path": path.join("/"),
    "data-edit-kind": options.lines ? "lines" : "line",
    "data-edit-placeholder": options.placeholder,
    contentEditable: "plaintext-only" as const,
    suppressContentEditableWarning: true,
    spellCheck: true,
  };
}

/** Paragraphs. The element's children are the HTML from lib/edit/portable. */
export function editRich(edit: EditTarget, path: string[], html: string, placeholder?: string) {
  return {
    "data-edit": edit.id,
    "data-edit-path": path.join("/"),
    "data-edit-kind": "rich",
    "data-edit-placeholder": placeholder,
    contentEditable: true,
    suppressContentEditableWarning: true,
    spellCheck: true,
    dangerouslySetInnerHTML: { __html: html },
  };
}
