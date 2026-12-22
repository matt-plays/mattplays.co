import { randomBytes } from "node:crypto";
import type { PortableTextBlock } from "@portabletext/types";

/**
 * Rich text, to the page's editor and back.
 *
 * A text section's body is Portable Text, which can hold far more than the
 * page editor has any business writing: headings, lists, pictures, embeds.
 * A case study's copy uses none of that. It is paragraphs, with the odd word
 * in bold or italic and the odd link, and that is all this understands.
 *
 * So there is one test, `isSimple`, asked in two places. The page asks it
 * before offering a body for editing; the save route asks it of what is
 * stored before replacing it. A body that is more than paragraphs is left to
 * the Studio by both, which is how nothing the editor cannot draw is ever
 * overwritten by it.
 *
 * The editor works on HTML -- <p>, <strong>, <em>, <a>, <br> -- because that
 * is what a contentEditable region is. `toEditHtml` writes it; the browser
 * reads it back as the plain structure below (components/edit/EditBar), and
 * `toBlocks` turns that into Portable Text again. Text is escaped on the way
 * out and links are vetted on the way in.
 */

export type EditSpan = { text: string; strong?: boolean; em?: boolean; href?: string; blank?: boolean };
export type EditParagraph = EditSpan[];

type Span = { _type?: string; _key?: string; text?: string; marks?: string[] };
type MarkDef = { _key: string; _type: string; href?: string; blank?: boolean };
type Block = { _type?: string; style?: string; listItem?: string; children?: Span[]; markDefs?: MarkDef[] };

const DECORATORS = new Set(["strong", "em"]);

export function isSimple(value: PortableTextBlock[] | null | undefined): boolean {
  if (!value) return true;
  return (value as Block[]).every((block) => {
    if (block._type !== "block" || block.listItem) return false;
    if (block.style && block.style !== "normal") return false;
    const links = new Set((block.markDefs ?? []).filter((def) => def._type === "link").map((def) => def._key));
    if ((block.markDefs ?? []).length !== links.size) return false;
    return (block.children ?? []).every(
      (span) =>
        span._type === "span" && (span.marks ?? []).every((mark) => DECORATORS.has(mark) || links.has(mark)),
    );
  });
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A string field as the editor's HTML: escaped, its line breaks as <br>. */
export function textToEditHtml(text: string | null | undefined): string {
  return escape(text ?? "").replace(/\n/g, "<br>");
}

export function toEditHtml(value: PortableTextBlock[] | null | undefined): string {
  return ((value ?? []) as Block[])
    .map((block) => {
      const defs = new Map((block.markDefs ?? []).map((def) => [def._key, def]));
      const inner = (block.children ?? [])
        .map((span) => {
          let html = textToEditHtml(span.text);
          const marks = span.marks ?? [];
          if (marks.includes("em")) html = `<em>${html}</em>`;
          if (marks.includes("strong")) html = `<strong>${html}</strong>`;
          const link = marks.map((mark) => defs.get(mark)).find(Boolean);
          if (link?.href) {
            /* data-kept marks a link the document already had, so reading it
               back does not second-guess whether it opens a new tab. */
            html = `<a href="${escape(link.href)}" data-kept${link.blank ? " data-blank" : ""}>${html}</a>`;
          }
          return html;
        })
        .join("");
      return `<p>${inner}</p>`;
    })
    .join("");
}

const key = () => randomBytes(6).toString("hex");

/* Where a link may go: this site, another site, an address. Nothing that
   runs. */
const SAFE_HREF = /^(https?:\/\/|mailto:|\/(?!\/)|#)/i;

export function toBlocks(paragraphs: EditParagraph[]): PortableTextBlock[] {
  return paragraphs
    .map((paragraph) => paragraph.filter((span) => span.text.length > 0))
    .filter((paragraph) => paragraph.length > 0)
    .map((paragraph) => {
      const markDefs: MarkDef[] = [];
      const children = paragraph.map((span) => {
        const marks: string[] = [];
        if (span.strong) marks.push("strong");
        if (span.em) marks.push("em");
        const href = span.href?.trim();
        if (href && SAFE_HREF.test(href)) {
          let def = markDefs.find((d) => d.href === href && Boolean(d.blank) === Boolean(span.blank));
          if (!def) {
            def = { _key: key(), _type: "link", href, blank: Boolean(span.blank) };
            markDefs.push(def);
          }
          marks.push(def._key);
        }
        return { _key: key(), _type: "span", marks, text: span.text };
      });
      return { _key: key(), _type: "block", style: "normal", markDefs, children };
    }) as unknown as PortableTextBlock[];
}

/** Is this what the browser may send for a rich field? */
export function isParagraphs(value: unknown): value is EditParagraph[] {
  return (
    Array.isArray(value) &&
    value.length <= 40 &&
    value.every(
      (paragraph) =>
        Array.isArray(paragraph) &&
        paragraph.length <= 200 &&
        paragraph.every(
          (span) =>
            span &&
            typeof span === "object" &&
            typeof (span as EditSpan).text === "string" &&
            (span as EditSpan).text.length <= 6000 &&
            ((span as EditSpan).href === undefined || typeof (span as EditSpan).href === "string"),
        ),
    )
  );
}
