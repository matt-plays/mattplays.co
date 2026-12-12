import type {
  CreditGridBlock,
  MediaGridBlock,
  MediaGridItem,
  ProjectBodyBlock,
  QuoteBlock,
  SiteCompSectionBlock,
  TextSectionBlock,
  VideoEmbedValue,
  VideoLoopValue,
} from "@/components/blocks/types";
import { withCapitalFirstLetter } from "@/lib/headline";
import { describeImage, imageToMarkdown } from "./image";
import { portableTextToMarkdown } from "./portable-text";

/*
 * A case study's body, as markdown.
 *
 * The page is mostly pictures: grids of them, full-bleed ones, loops with no
 * sound. None of that survives the trip, so what this writes down is what
 * each one is of, and where the words were the point it keeps the words
 * exactly. A reader that cannot see the work should still come away knowing
 * what the work was.
 *
 * Headings use the same capital-first rule the page does (lib/headline), so
 * the two editions read the same way.
 */

function videoLine(v: VideoLoopValue | VideoEmbedValue): string[] {
  const url =
    (v as VideoLoopValue).videoUrl ??
    (v as VideoLoopValue).videoFile ??
    (v as VideoEmbedValue).url ??
    null;
  if (!url) return [];
  const poster = describeImage(
    { asset: (v as VideoLoopValue).posterUrl, alt: null } as never,
  );
  const of = poster?.described ? `, showing ${poster.alt}` : "";
  return [`Video${of}: [${url}](${url})`];
}

function mediaItem(item: MediaGridItem): string[] {
  if (item._type === "image") return imageToMarkdown(describeImage(item));
  return videoLine(item);
}

function mediaGrid(block: MediaGridBlock): string[] {
  const items = block.items ?? [];
  if (!items.length) return [];
  const out: string[] = [];
  for (const item of items) {
    const lines = mediaItem(item);
    if (lines.length) out.push(...lines, "");
  }
  return out;
}

function textSection(block: TextSectionBlock): string[] {
  const out: string[] = [];
  if (block.overline) out.push(`## ${withCapitalFirstLetter(block.overline)}`, "");
  const body = portableTextToMarkdown(block.body);
  if (body) out.push(body, "");
  return out;
}

function creditGrid(block: CreditGridBlock): string[] {
  const out: string[] = [];
  if (block.overline) out.push(`## ${withCapitalFirstLetter(block.overline)}`, "");
  const intro = portableTextToMarkdown(block.intro);
  if (intro) out.push(intro, "");

  for (const credit of block.credits ?? []) {
    if (!credit.label && !credit.value) continue;
    // Each credit is one line per person, as the grid has it.
    const names = (credit.value ?? "").split("\n").map((n) => n.trim()).filter(Boolean);
    const joined = credit.url ? `[${names.join(", ")}](${credit.url})` : names.join(", ");
    out.push(`- **${credit.label ?? "Credit"}:** ${joined}`);
  }
  if (block.credits?.length) out.push("");
  return out;
}

function quote(block: QuoteBlock): string[] {
  if (!block.text) return [];
  const who = [block.attribution, block.role].filter(Boolean).join(", ");
  const out = [`> ${block.text.replace(/\n+/g, " ")}`];
  if (who) out.push(">", `> — ${who}`);
  out.push("");
  return out;
}

function siteComp(block: SiteCompSectionBlock): string[] {
  const media = block.media ?? [];
  if (!media.length) return [];
  const out: string[] = [];
  for (const image of media) {
    const lines = imageToMarkdown(describeImage(image));
    if (lines.length) out.push(...lines, "");
  }
  return out;
}

export function projectBodyToMarkdown(blocks?: ProjectBodyBlock[] | null): string {
  if (!blocks?.length) return "";
  const out: string[] = [];

  for (const block of blocks) {
    switch (block._type) {
      case "textSection":
        out.push(...textSection(block));
        break;
      case "mediaGrid":
        out.push(...mediaGrid(block));
        break;
      case "siteCompSection":
        out.push(...siteComp(block));
        break;
      case "creditGrid":
        out.push(...creditGrid(block));
        break;
      case "quote":
        out.push(...quote(block));
        break;
      case "videoEmbed":
      case "videoLoop":
        out.push(...videoLine(block), "");
        break;
    }
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
