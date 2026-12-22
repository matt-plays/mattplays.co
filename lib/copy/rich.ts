import type { Rich, RichSpan } from "./registry";

/**
 * Paragraphs, between the three shapes they take.
 *
 * In Sanity they are Portable Text. Everywhere on the site they are `Rich`
 * (lib/copy/registry.ts): paragraphs of runs, each run knowing whether it is
 * bold, italic or a link. In edit mode they are HTML, because that is what
 * an editing region is.
 *
 * This file reads Portable Text into `Rich` and writes `Rich` out as the
 * editor's HTML. Going the other way -- the browser's HTML back to
 * `Rich`, and `Rich` to Portable Text -- is components/edit/EditBar and
 * lib/edit/portable.ts. Nothing here needs the server, so a client
 * component may use it.
 */

type Span = { _type?: string; text?: string; marks?: string[] };
type MarkDef = { _key: string; _type: string; href?: string; blank?: boolean };
type Block = { _type?: string; children?: Span[]; markDefs?: MarkDef[] };

export function fromBlocks(value: unknown): Rich | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const paragraphs: Rich = [];
  for (const block of value as Block[]) {
    if (block?._type !== "block") continue;
    const defs = new Map((block.markDefs ?? []).map((def) => [def._key, def]));
    const runs: RichSpan[] = [];
    for (const span of block.children ?? []) {
      if (!span?.text) continue;
      const marks = span.marks ?? [];
      const run: RichSpan = { text: span.text };
      if (marks.includes("strong")) run.strong = true;
      if (marks.includes("em")) run.em = true;
      const link = marks.map((mark) => defs.get(mark)).find(Boolean);
      if (link?.href) {
        run.href = link.href;
        if (link.blank) run.blank = true;
      }
      runs.push(run);
    }
    if (runs.length) paragraphs.push(runs);
  }
  return paragraphs.length ? paragraphs : null;
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * `Rich` as the HTML an editing region starts from.
 *
 * A paragraph is a <p>, unless the region is itself inside one -- the status
 * line is -- where a <p> would end the paragraph it was put in and the page
 * the browser built would not be the page the server sent. `inline` writes
 * each paragraph as a span the editor knows to treat as one
 * (`data-edit-para`), which may go anywhere a word may.
 */
export function richToEditHtml(value: Rich, inline = false): string {
  return value
    .map((paragraph) => {
      const inner = paragraph
        .map((run) => {
          let html = escape(run.text).replace(/\n/g, "<br>");
          if (run.em) html = `<em>${html}</em>`;
          if (run.strong) html = `<strong>${html}</strong>`;
          if (run.href) {
            html = `<a href="${escape(run.href)}" data-kept${run.blank ? " data-blank" : ""}>${html}</a>`;
          }
          return html;
        })
        .join("");
      return inline ? `<span data-edit-para>${inner}</span>` : `<p>${inner}</p>`;
    })
    .join("");
}

/** The words alone, for somewhere only words will do (a label, a title). */
export function richToText(value: Rich): string {
  return value.map((paragraph) => paragraph.map((run) => run.text).join("")).join(" ");
}
