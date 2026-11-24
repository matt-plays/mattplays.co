import { PortableText, type PortableTextComponents } from "@portabletext/react";
import type { PortableTextBlock } from "@portabletext/types";
import { urlFor } from "@/sanity/lib/image";

/**
 * The body of a blog post, set on the 24-column grid (2796:7933).
 *
 * Running copy keeps to the twelve columns in the middle. What is not copy
 * runs past it, by how much depending on what it is:
 *
 *   text      12 columns   paragraphs, headings, lists, video
 *   quote     16 columns   one column out either side
 *   wide      16 columns   an image that asks for it
 *   wider     18 columns   an image, unless it says otherwise
 *   widest    20 columns   an image that asks for it
 *
 * These are the file's Blog Image widths (Image, Wide, Wider, Widest). An
 * image says which it is with its `width` field in Sanity. None of the
 * imported posts has one, so their images are all eighteen columns. It
 * keeps its own shape at any width: the comp draws 16:9 placeholders, and the
 * pictures are whatever they are.
 *
 * Every element is a direct child of the grid; styles/editorial.css (Blog
 * post) gives each its columns and the space above it.
 */

type PostImage = {
  _type: "image";
  asset?: {
    _id?: string;
    _ref?: string;
    url?: string;
    metadata?: { dimensions?: { width?: number; height?: number } };
  };
  alt?: string;
  caption?: string;
  width?: "text" | "wide" | "wider" | "widest";
};

type PostVideo = {
  _type: "videoEmbed";
  url?: string;
  aspectRatio?: string;
};

type PostQuote = {
  _type: "quote";
  text?: string;
  attribution?: string;
  role?: string;
};

/* How many CSS pixels across each width is at its largest, doubled for dense
   screens: 14, 16, 18 and 20 columns of a 1600 container. */
const PIXELS = { text: 1860, wide: 2130, wider: 2400, widest: 2660 } as const;

/* A quote that opens with a quotation mark is hung: the mark goes in the
   margin (data-hang, styles/typography.css). */
const opensWithMark = (text: string) => /^[\u201C\u2018"'\u00AB]/.test(text.trimStart());

const blockText = (block: PortableTextBlock) =>
  (block.children ?? [])
    .map((child) => ("text" in child && typeof child.text === "string" ? child.text : ""))
    .join("");

const components = (ids: Record<string, string>): PortableTextComponents => ({
  block: {
    normal: ({ children }) => <p className="site-body-sm post__p">{children}</p>,
    /* A section heading carries an id, so the rail beside the post can point
       at it (PostRails). */
    h2: ({ children, value }) => (
      <h2 id={ids[value._key ?? ""]} className="site-title-md post__h2">
        {children}
      </h2>
    ),
    h3: ({ children }) => <h3 className="site-title-sm post__h3">{children}</h3>,
    h4: ({ children }) => <h4 className="site-subhead post__h4">{children}</h4>,
    blockquote: ({ children, value }) => (
      <figure className="post__quote">
        <blockquote
          className="site-quote-sm"
          data-hang={opensWithMark(blockText(value)) ? "" : undefined}
        >
          {children}
        </blockquote>
      </figure>
    ),
  },
  list: {
    bullet: ({ children }) => <ul className="site-body-sm post__list">{children}</ul>,
    number: ({ children }) => <ol className="site-body-sm post__list">{children}</ol>,
  },
  types: {
    image: ({ value }: { value: PostImage }) => {
      if (!value?.asset) return null;
      const width = value.width && value.width in PIXELS ? value.width : "wider";
      const size = value.asset.metadata?.dimensions;
      const across = Math.min(PIXELS[width], size?.width ?? PIXELS[width]);
      return (
        <figure className={`post__figure post__figure--${width}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={urlFor(value).width(across).auto("format").url()}
            srcSet={[800, 1200, across]
              .filter((w, i, all) => w <= across && all.indexOf(w) === i)
              .map((w) => `${urlFor(value).width(w).auto("format").url()} ${w}w`)
              .join(", ")}
            sizes="(max-width: 991px) 100vw, 75vw"
            width={size?.width}
            height={size?.height}
            alt={value.alt ?? ""}
            loading="lazy"
            decoding="async"
          />
          {value.caption ? (
            <figcaption className="site-label post__caption">{value.caption}</figcaption>
          ) : null}
        </figure>
      );
    },
    /* Blockquote: the words, then who said them and where they are from. */
    quote: ({ value }: { value: PostQuote }) => {
      if (!value?.text) return null;
      return (
        <figure className="post__quote">
          <blockquote className="site-quote-sm" data-hang={opensWithMark(value.text) ? "" : undefined}>
            {value.text}
          </blockquote>
          {value.attribution || value.role ? (
            <figcaption className="site-label post__quote-credit">
              {value.attribution ? <span>{value.attribution}</span> : null}
              {value.attribution && value.role ? <span aria-hidden="true">•</span> : null}
              {value.role ? <span>{value.role}</span> : null}
            </figcaption>
          ) : null}
        </figure>
      );
    },
    videoEmbed: ({ value }: { value: PostVideo }) => {
      if (!value?.url) return null;
      const ratio =
        value.aspectRatio === "4:3" ? "4 / 3" : value.aspectRatio === "1:1" ? "1 / 1" : "16 / 9";
      return (
        <figure className="post__figure post__figure--text">
          <iframe
            src={value.url}
            className="post__video"
            style={{ aspectRatio: ratio }}
            title="Video"
            loading="lazy"
            allowFullScreen
          />
        </figure>
      );
    },
  },
  marks: {
    link: ({ children, value }) => (
      <a
        href={value?.href}
        {...(value?.blank ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    ),
  },
});

/* The longest H2, in characters, that is taken for a section's name. */
const MAX_HEADING = 64;

export interface PostHeading {
  id: string;
  text: string;
}

/**
 * The post's section headings (its H2s), each with an id made from its words.
 * Returns them in order, and the same ids keyed by block for the renderer.
 */
export function postHeadings(body: PortableTextBlock[] | null | undefined) {
  const headings: PostHeading[] = [];
  const ids: Record<string, string> = {};
  const taken = new Set<string>();

  for (const block of body ?? []) {
    if (block._type !== "block" || block.style !== "h2") continue;
    const text = (block.children ?? [])
      .map((child) => ("text" in child && typeof child.text === "string" ? child.text : ""))
      .join("")
      .trim();
    /* Some of the imported posts set a pulled quote as an H2. A sentence is
       not a section's name, so it is not offered as one. */
    if (!text || text.length > MAX_HEADING) continue;
    const base =
      text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "section";
    let id = base;
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
    taken.add(id);
    headings.push({ id, text });
    if (block._key) ids[block._key] = id;
  }

  return { headings, ids };
}

export default function PostBody({
  value,
  ids,
}: {
  value: PortableTextBlock[];
  ids: Record<string, string>;
}) {
  return <PortableText value={value} components={components(ids)} />;
}
