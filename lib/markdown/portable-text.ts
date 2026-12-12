import type { PortableTextBlock } from "@portabletext/types";
import { describeImage, imageToMarkdown } from "./image";

/*
 * Portable Text as markdown.
 *
 * Sanity stores prose as an array of blocks, each a run of spans carrying
 * marks. components/RichText turns that into the markup the ported Webflow
 * stylesheet expects; this turns the same blocks into markdown for the
 * agent edition of the site.
 *
 * It handles what the content actually uses -- headings, paragraphs,
 * quotes, both kinds of list, bold, italic, code and links, plus the images
 * and video embeds that sit inline. Anything else is passed through as its
 * own text rather than dropped, on the principle that an unstyled sentence
 * beats a missing one.
 */

type Span = { _type: "span"; _key?: string; text?: string; marks?: string[] };
type MarkDef = { _key: string; _type: string; href?: string };

const HEADING: Record<string, string> = {
  h1: "#",
  h2: "##",
  h3: "###",
  h4: "####",
  h5: "#####",
  h6: "######",
};

/** Markdown's control characters, so prose cannot accidentally become syntax. */
function escape(text: string): string {
  return text.replace(/([\\`*_[\]])/g, "\\$1");
}

function spansToMarkdown(block: PortableTextBlock): string {
  const defs = (block.markDefs ?? []) as MarkDef[];
  const children = (block.children ?? []) as Span[];

  return children
    .map((span) => {
      let text = escape(span.text ?? "");
      if (!text) return "";

      const marks = span.marks ?? [];
      // Decorators first, innermost out, then links wrap the result.
      if (marks.includes("code")) text = `\`${span.text ?? ""}\``;
      if (marks.includes("strong")) text = `**${text}**`;
      if (marks.includes("em")) text = `*${text}*`;

      for (const mark of marks) {
        const def = defs.find((d) => d._key === mark);
        if (def?._type === "link" && def.href) text = `[${text}](${def.href})`;
      }
      return text;
    })
    .join("");
}

export function portableTextToMarkdown(
  blocks?: PortableTextBlock[] | null,
): string {
  if (!blocks?.length) return "";
  const out: string[] = [];
  // Numbered lists restart at each run, the way they read on the page.
  let counter = 0;

  for (const block of blocks) {
    if (block._type === "image") {
      counter = 0;
      out.push(...imageToMarkdown(describeImage(block as never)), "");
      continue;
    }

    if (block._type === "videoEmbed") {
      counter = 0;
      const url = (block as { url?: string }).url;
      if (url) out.push(`Video: [${url}](${url})`, "");
      continue;
    }

    if (block._type !== "block") {
      counter = 0;
      const text = (block as { text?: string }).text;
      if (text) out.push(text, "");
      continue;
    }

    const text = spansToMarkdown(block);
    if (!text.trim()) continue;

    if (block.listItem === "bullet") {
      counter = 0;
      out.push(`${"  ".repeat(Math.max(0, (block.level ?? 1) - 1))}- ${text}`);
      continue;
    }
    if (block.listItem === "number") {
      counter += 1;
      out.push(`${"  ".repeat(Math.max(0, (block.level ?? 1) - 1))}${counter}. ${text}`);
      continue;
    }

    counter = 0;
    const style = block.style ?? "normal";
    if (HEADING[style]) out.push(`${HEADING[style]} ${text}`, "");
    else if (style === "blockquote") out.push(`> ${text}`, "");
    else out.push(text, "");
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** The same blocks with every mark stripped: for descriptions and summaries. */
export function portableTextToPlain(blocks?: PortableTextBlock[] | null): string {
  if (!blocks?.length) return "";
  return blocks
    .filter((b) => b._type === "block")
    .map((b) => ((b.children ?? []) as Span[]).map((s) => s.text ?? "").join(""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
