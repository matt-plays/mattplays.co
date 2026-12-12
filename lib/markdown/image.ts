import type { SanityImageSource } from "@sanity/image-url";
import { urlFor } from "@/sanity/lib/image";

/*
 * How a picture reads when there is no picture.
 *
 * The markdown edition of the site is read by things that cannot see, so an
 * image is only worth as much as the words attached to it. Sanity has an
 * `alt` field on the images inside rich text and on the ones in a case
 * study's body; where it is filled in, that is the description and nothing
 * here improves on it.
 *
 * Where it is empty we do not invent one. A made-up description is worse
 * than an honest gap: it reads as fact and it is not. Instead the image is
 * named by what we do know -- the file it came from, tidied into words --
 * and marked so that a reader, human or otherwise, can tell the difference
 * between a description someone wrote and a filename we fell back on.
 */

export interface DescribedImage {
  /** The words that stand in for the picture. */
  alt: string;
  /** Whether those words were written for this image or derived from its file. */
  described: boolean;
  url: string | null;
  caption?: string | null;
}

/** `Rock-Dove_Brand-Sheet@2x.webp` -> `Rock Dove Brand Sheet`. */
export function wordsFromFilename(source: unknown): string | null {
  const ref =
    typeof source === "string"
      ? source
      : ((source as { asset?: { _ref?: string; url?: string } } | null)?.asset?._ref ??
        (source as { asset?: { url?: string } } | null)?.asset?.url ??
        null);
  if (!ref) return null;

  // image-<id>-<dimensions>-<ext>, or a plain URL ending in a filename.
  const tail = ref.split("/").pop() ?? ref;
  const stem = tail
    .replace(/^image-/, "")
    .replace(/-\d+x\d+/, "")
    // Sanity refs end in `-jpg`, URLs in `.jpg`; both are the extension.
    .replace(/[.-](webp|png|jpe?g|gif|svg|avif)$/i, "")
    .replace(/@\d+x$/i, "")
    .replace(/\?.*$/, "");

  const words = stem
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  /* A bare asset hash tells a reader nothing, so it is worth less than
     admitting there is no description. Sanity names uploads by content
     hash, which is most of this library. */
  const hashish = /^[0-9a-f]{16,}$/i.test(words.replace(/\s+/g, ""));
  if (!words || words.length < 3 || hashish) return null;
  return words.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function describeImage(
  value: { asset?: unknown; alt?: string | null; caption?: string | null } | SanityImageSource | null | undefined,
  fallback?: string,
): DescribedImage | null {
  if (!value) return null;
  const v = value as { asset?: unknown; alt?: string | null; caption?: string | null };

  let url: string | null = null;
  try {
    url = urlFor(value as SanityImageSource).width(1600).auto("format").url();
  } catch {
    url = null;
  }
  if (!url && !v.alt) return null;

  const written = v.alt?.trim();
  if (written) return { alt: written, described: true, url, caption: v.caption ?? null };

  const derived = wordsFromFilename(value) ?? fallback ?? null;
  return {
    alt: derived ? `${derived} (no alt text)` : "Image (no alt text)",
    described: false,
    url,
    caption: v.caption ?? null,
  };
}

/** An image as a markdown line, with its caption under it where there is one. */
export function imageToMarkdown(image: DescribedImage | null): string[] {
  if (!image) return [];
  const line = image.url ? `![${image.alt}](${image.url})` : `![${image.alt}]()`;
  return image.caption ? [line, "", `*${image.caption}*`] : [line];
}
