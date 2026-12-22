import type { PortableTextBlock } from "@portabletext/types";
import { isParagraphs, isSimple, toBlocks } from "./portable";

/**
 * What the page editor may write, and nothing more.
 *
 * The browser does not send a patch. It sends an address -- a path into the
 * document, such as ["body", "5dd5c68a3675", "overline"] -- and a value, and
 * this decides whether that address is one of the handful of places copy
 * lives, whether the document really has such a place, and what the value
 * has to look like to go there. Anything else is refused by name. A session
 * that has been stolen or a request that has been bent can therefore change
 * a case study's words and not, say, its slug, its pictures or its order.
 *
 * Only projects, for now: a case study is the one kind of page whose copy
 * all lives in Sanity. The addresses:
 *
 *   title · description · year · roles                   the hero
 *   body/<block>/overline                                a text section or the credits
 *   body/<block>/body                                    a text section's paragraphs
 *   body/<block>/intro                                   the credits' paragraphs
 *   body/<block>/credits/<credit>/label|value            one credit
 *   body/<block>/text|attribution|role                   a quote
 *   body/<block>/stats/<stat>/value|label                one figure
 */

export const EDITABLE_TYPES = new Set(["project"]);

type Keyed = { _key?: string; _type?: string } & Record<string, unknown>;
export type EditableDoc = { _id: string; _type: string; body?: Keyed[] | null } & Record<string, unknown>;

export type Change = { path: string[]; value: unknown };
export type Resolved = { set?: Record<string, unknown>; unset?: string[] } | { error: string };

const KEY = /^[A-Za-z0-9_-]{1,64}$/;
const TOP = new Set(["title", "description", "year", "roles"]);
/* Long enough for any line of copy on the site, short enough that a mistake
   cannot fill a document. */
const LONGEST = 2000;

/* contentEditable leaves non-breaking spaces where two spaces met or a line
   ended on one. Those are the browser's, not the writer's, so they go back
   to being spaces; one standing alone between two words was typed on purpose
   and stays. */
function tidy(text: string, multiline: boolean): string {
  let out = text.replace(/\r\n?/g, "\n").replace(/ \u00a0|\u00a0 /g, "  ");
  out = multiline ? out.replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n") : out.replace(/\s*\n\s*/g, " ");
  return out.replace(/[ \t]{2,}/g, " ").replace(/^[\s\u00a0]+|[\s\u00a0]+$/g, "");
}

function string(target: string, value: unknown, multiline = false): Resolved {
  if (typeof value !== "string") return { error: "Expected text." };
  const text = tidy(value, multiline);
  if (text.length > LONGEST) return { error: "Too long." };
  return text ? { set: { [target]: text } } : { unset: [target] };
}

function rich(target: string, stored: unknown, value: unknown): Resolved {
  if (!isSimple(stored as PortableTextBlock[] | null)) {
    return { error: "This copy has formatting the page editor cannot write. Edit it in the Studio." };
  }
  if (!isParagraphs(value)) return { error: "Expected paragraphs." };
  const blocks = toBlocks(
    value.map((paragraph) =>
      paragraph.map((span) => ({ ...span, text: span.text.replace(/\u00a0 | \u00a0/g, "  ").replace(/ {2,}/g, " ") })),
    ),
  );
  return blocks.length ? { set: { [target]: blocks } } : { unset: [target] };
}

export function resolve(doc: EditableDoc, change: Change): Resolved {
  const path = change.path;
  if (!Array.isArray(path) || path.some((part) => typeof part !== "string")) return { error: "Bad address." };

  if (path.length === 1 && TOP.has(path[0])) {
    if (path[0] === "title" && !String(change.value ?? "").trim()) return { error: "A project needs a title." };
    return string(path[0], change.value);
  }

  if (path[0] !== "body" || path.length < 3 || !KEY.test(path[1])) return { error: "Not editable here." };
  const block = (doc.body ?? []).find((candidate) => candidate._key === path[1]);
  if (!block) return { error: "That section is no longer in the document. Reload the page." };
  const at = `body[_key=="${path[1]}"]`;
  const [, , field, itemKey, itemField] = path;

  if (path.length === 3) {
    if (field === "overline" && (block._type === "textSection" || block._type === "creditGrid")) {
      return string(`${at}.overline`, change.value);
    }
    if (field === "body" && block._type === "textSection") return rich(`${at}.body`, block.body, change.value);
    if (field === "intro" && block._type === "creditGrid") return rich(`${at}.intro`, block.intro, change.value);
    if (block._type === "quote" && (field === "text" || field === "attribution" || field === "role")) {
      return string(`${at}.${field}`, change.value, field === "text");
    }
  }

  if (path.length === 5 && KEY.test(itemKey)) {
    const list =
      block._type === "creditGrid" && field === "credits"
        ? { items: block.credits, fields: ["label", "value"], multiline: "value" }
        : block._type === "socialProof" && field === "stats"
          ? { items: block.stats, fields: ["value", "label"], multiline: "" }
          : null;
    if (list && list.fields.includes(itemField)) {
      const items = (list.items as Keyed[] | null | undefined) ?? [];
      if (!items.some((item) => item._key === itemKey)) {
        return { error: "That item is no longer in the document. Reload the page." };
      }
      return string(`${at}.${field}[_key=="${itemKey}"].${itemField}`, change.value, itemField === list.multiline);
    }
  }

  return { error: "Not editable here." };
}

/** A document id the editor may name: no drafts prefix, no path tricks. */
export function publishedId(id: unknown): string | null {
  return typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(id) ? id : null;
}
