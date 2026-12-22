import type { CSSProperties } from "react";
import SlotFilm from "@/components/home/SlotFilm";
import { urlFor } from "@/sanity/lib/image";
import type { SanityImageValue, SiteCompSectionBlock } from "./types";
import { ClosingSpacer } from "./ClosingSpacer";

/**
 * SiteCompSection (2509:9276) -- screens of a site, set on the project's
 * colour.
 *
 * The file has two layouts, and a case study's section is a run of them in
 * one band of colour:
 *
 *   Desktop           one screen on sixteen columns
 *   Tablet + Mobile   a pair side by side, 696 to 314, as tall as each other
 *
 * Every screen sits in a SLOT. The slot is the shape -- its width, its
 * rounded corners, and, when the file's Comp Fade is on, a fade to nothing
 * over its last 208 (.SiteCompFade) -- and whatever is put in it is cut to
 * that shape. So the picture never has to be drawn with the corners or the
 * fade in it: a comp is a plain screenshot, and the slot does the rest.
 *
 * A Desktop slot is as tall as its picture, since those are whole pages of
 * different lengths. The two slots of a pair are one height, the tablet's
 * own, and the phone beside it is cut to match from its top.
 *
 * Which layouts a project's section is made of, and which slots fade, is the
 * list below, by the section's `variant` in Sanity; its pictures are taken
 * from `media` in order. A variant that is not listed gets one Desktop slot
 * per picture with no fade.
 *
 * This used to be the Webflow export's own markup, positioned by its w-node
 * ids, with the fade as a class on each image. The compositions are the
 * same ones; they are just said in the file's terms now.
 *
 * A LIVE SITE
 * A section can also show the site itself rather than a picture of it
 * (`liveUrl`): the page as it is today, laid out 1920 wide and scaled down
 * into a Desktop slot, top to bottom. It is a print of the page, not a way
 * into it -- see LiveSlot. It comes first, and any pictures follow it.
 */

/** Which end of a slot fades out, if either. */
type Fade = "bottom" | "top" | null;

type Layout =
  | { layout: "desktop"; fade?: Fade }
  | { layout: "tablet-mobile"; fade?: [Fade, Fade] };

const desktop = (fade: Fade = null): Layout => ({ layout: "desktop", fade });
const pair = (tablet: Fade = null, mobile: Fade = null): Layout => ({
  layout: "tablet-mobile",
  fade: [tablet, mobile],
});

const VARIANTS: Record<string, Layout[]> = {
  rockdove: [desktop("bottom"), desktop()],
  delightlabs: [desktop("bottom")],
  hsbe: [desktop("bottom"), pair(null, "bottom"), desktop("top")],
  hswd: [desktop("bottom"), pair("bottom", "bottom")],
  bwd: [desktop("bottom")],
  epic: [desktop("bottom"), desktop("bottom"), desktop()],
  atg: [desktop("bottom")],
  csa: [desktop("bottom")],
  hsp: [desktop("bottom"), pair("bottom", "bottom")],
  icon: [desktop("bottom")],
  itw: [desktop("bottom"), desktop(), pair(null, "bottom"), desktop("bottom"), desktop()],
  iomw: [desktop()],
  wedding: [desktop("bottom"), pair(), desktop()],
  watershed: [desktop("bottom")],
};

/* The widths the file draws the three slots at; pictures are asked for at
   twice that. */
const WIDTH = { desktop: 1058, tablet: 696, mobile: 314 };

/*
==========================
ASKING FOR THE RIGHT WIDTH
==========================
`sizes` is the slot's width told to the browser before any layout has
happened, so that it can choose from srcSet while the HTML is still arriving.
It is the one number in a responsive image that nothing downstream checks: the
browser believes it, picks a file, and there is no second chance once the
wrong one is on the wire.

A Desktop slot used to say 46vw, which was never true of this layout. The
stack is sixteen of twenty-four columns, so it is nearer two thirds of the
CONTAINER than half of the WINDOW -- at a 1613 window the slot measures 1006
and 46vw asked for 742, a third short. Nothing looked soft, because each
srcSet here holds only its two candidates and both clear the slot at every
density; it was a false statement rather than a visible fault. But it was one
candidate away from becoming a visible fault, so the widths below are derived
from the tokens the layout is built out of (styles/tokens.css) instead of
being read off a screen:

  gridMargin  clamp(32, 24 + 1.6667vw, 48)   -- 32 to 480, then 48 from 1440
  container   min(100vw - 2 * gridMargin, 1600)
  col         (container + gutter) / columns, gutter 16
  columns     24, 12 under 1024, 6 under 768

.site-comp__stack is sixteen columns of twenty-four and eight of twelve under
1024 -- the same fraction, so the step at 1024 changes nothing and one
expression covers both:

  stack = 2/3 * (container + 16) - 16

What that leaves is three bands above 768, because the container has three:

  from 1696   container capped at 1600, so the stack is a flat 1061
  1440-1695   container = 100vw - 96      ->  66.67vw - 69
  768-1439    gridMargin is still growing, container = 96.67vw - 48,
              so the stack is 64.44vw - 37 -- wider than the band above it
              would predict, which is why it gets its own clause rather than
              being folded into that one

Under 768 the grid is six columns and eight of them overflow it, so `min(100%)`
wins and the stack is just the container: 80 to 90vw depending on the margin.
100vw stays the answer there, the one band where asking too much costs nothing,
since the small candidate is what a phone takes either way.

A pair divides the stack between its two slots by flex-grow, 696 to 314 of
1010, after the gap between them comes out (space-m, space-s under 768). Each
is therefore a fixed share of `stack - gap`, and the tablet and mobile rows
are that share carried through the same bands.

Check these by measuring the rendered boxes, never by re-reading this comment.
What they came out at, slot / tablet / phone, asked against measured:

  1760   1061 1061    698 698    315 315
  1613   1006 1006    660 660    298 298
  1280    788  788    512 511    231 231
  1024    623  623    401 401    181 181
   768    458  458    290 290    131 131
   390    390  326    213 210     96  95

all of it to the pixel bar the rounding in the last two rows, and bar the
phone's Desktop slot, which is the 100vw above.
*/
const SIZES = {
  desktop:
    "(max-width: 767px) 100vw," +
    " (max-width: 1439px) calc(64.44vw - 37px)," +
    " (max-width: 1695px) calc(66.67vw - 69px)," +
    " 1061px",
  tablet:
    "(max-width: 767px) calc(65.83vw - 44px)," +
    " (max-width: 1439px) calc(43.26vw - 42px)," +
    " (max-width: 1695px) calc(45.94vw - 81px)," +
    " 698px",
  mobile:
    "(max-width: 767px) calc(29.7vw - 20px)," +
    " (max-width: 1439px) calc(19.52vw - 19px)," +
    " (max-width: 1695px) calc(20.73vw - 36px)," +
    " 315px",
};

/*
================
FILM OVER A COMP
================
A comp is a still of a page, and some of those pages move. Where there is a
recording of the very screen the still shows, it is laid over the still in
the place that screen occupies, so the comp plays rather than sitting there.

The placement is a share of the slot, never a number of pixels: the slot is
as wide as the column allows and as tall as its picture's own ratio makes
it, so a rect written in percent holds at every width without a second set
of numbers for the phone.

Where the numbers come from, for the Help Scout homepage (4828:55046):

  the comp           1058 x 2074, which is the Visual frame in the file
  the hero film      3352 x 2160, and it is the whole hero, edge to edge --
                     so it is the slot's full width and 1058 / (3352/2160)
                     = 682 tall, which is 32.883% of 2074
  the inbox film     2880 x 1920 of the inbox panel. That panel is drawn in
                     the comp from x 103 to 954 and from y 929, so 852 wide
                     -- 9.735% in, 80.529% across -- and at 3:2 that is 568
                     tall, 44.793% down and 27.386% of the way

Measured off the file's own render rather than taken from a layer, because
the comp is one flat bitmap: the hero's edges are the picture's edges, and
the panel is found by reading for its navy top bar. The panel's own edges
are read twenty rows into that bar, past the corner radius, which is a
pixel wider than reading the first row of it.

Keyed by variant and then by which picture of the section it belongs to, in
the order Sanity holds them -- the homepage comp is the first.

Every rect is true of one comp and no other, so each set says which comp it
was measured on and the slot checks its picture against it. Put a different
screenshot in that place -- a longer page, a crop -- and the films stay away
rather than landing in the wrong part of it; put the one they were measured
on back and they return on their own.
*/
interface Film {
  src: string;
  /** Its place on the picture, in percent of the slot. */
  rect: { left: number; top: number; width: number; height: number };
  /** What it shows, where that is worth saying out loud. */
  label?: string;
}

interface Reel {
  /** The comp these were measured on, as the file draws it. */
  comp: { width: number; height: number };
  films: Film[];
}

const FILM: Record<string, Record<number, Reel>> = {
  hsbe: {
    0: {
      comp: { width: 1058, height: 2074 },
      films: [
        {
          src: "/videos/help-scout-brand-evolution--homepage-hero.mp4",
          rect: { left: 0, top: 0, width: 100, height: 32.883 },
          label: "The homepage hero, its gradient drifting behind the headline",
        },
        /* The inbox film is switched off: the panel is the comp's own still.
           Its place is kept here, measured as above, for the day it returns.
        {
          src: "/videos/help-scout-brand-evolution--inbox-personal.mp4",
          rect: { left: 9.735, top: 44.793, width: 80.529, height: 27.386 },
          label: "The inbox making a reply personal, the saved reply dropped in and edited",
        },
        */
      ],
    },
  },
};

/* The picture in the slot is the one the rects were measured on when it is
   the same shape -- the export can be any size, so it is the ratio that is
   compared, within a pixel or so of the comp's own. */
function fits(size: { width: number; height: number } | null, comp: Reel["comp"]) {
  if (!size?.height) return false;
  const want = comp.width / comp.height;
  return Math.abs(size.width / size.height - want) < 0.005;
}

/** A Sanity asset's own size, which is written in its reference
    (image-<id>-<width>x<height>-<format>). */
function sizeOf(image: SanityImageValue) {
  const asset = image.asset as { _ref?: string; _id?: string } | string | null | undefined;
  const ref = typeof asset === "string" ? asset : (asset?._ref ?? asset?._id ?? "");
  const match = /-(\d+)x(\d+)-[a-z0-9]+$/i.exec(ref);
  return match ? { width: Number(match[1]), height: Number(match[2]) } : null;
}

function Slot({
  image,
  width,
  fade,
  sizes,
  film,
}: {
  image?: SanityImageValue;
  width: number;
  fade?: Fade;
  sizes: string;
  /** Recordings laid over the picture; see FILM OVER A COMP. */
  film?: Reel;
}) {
  if (!image?.asset) return null;
  const size = sizeOf(image);
  const films = film && fits(size, film.comp) ? film.films : undefined;
  return (
    <div className="site-comp__slot" data-fade={fade ?? undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        loading="lazy"
        decoding="async"
        width={size?.width ?? width}
        height={size?.height}
        sizes={sizes}
        alt={image.alt ?? ""}
        src={urlFor(image.asset).width(width * 2).auto("format").url()}
        srcSet={`${urlFor(image.asset).width(width).auto("format").url()} ${width}w, ${urlFor(image.asset)
          .width(width * 2)
          .auto("format")
          .url()} ${width * 2}w`}
      />
      {films?.map((one) => (
        <div
          key={one.src}
          className="film-over"
          style={
            {
              "--film-left": `${one.rect.left}%`,
              "--film-top": `${one.rect.top}%`,
              "--film-width": `${one.rect.width}%`,
              "--film-height": `${one.rect.height}%`,
            } as CSSProperties
          }
        >
          <SlotFilm src={one.src} label={one.label} />
        </div>
      ))}
    </div>
  );
}

/* The width a live site is laid out at. Its slot is 1058 in the file, so it
   is drawn at a little over half size on a wide screen and smaller below. */
const LIVE_WIDTH = 1920;
/* A page of a common length, for a section that names a site and no height. */
const LIVE_HEIGHT = 4800;

/** A site that can be framed: https, and nothing else. */
function liveSource(url?: string | null) {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The site itself, in a slot.
 *
 * The frame is the whole page -- 1920 wide and as tall as the page is at that
 * width -- so nothing in it scrolls, and it is scaled to the slot's width in
 * the stylesheet (styles/sections.css, A live site). What moves on its own in
 * the page still moves; that is the point of it being live.
 *
 * Nothing in it can be reached. The pointer passes through it, it is inert
 * and out of the tab order, and to a screen reader the slot is one image with
 * a description. The sandbox lets the page run and load its own things, and
 * leaves out everything that would let it act on this one: no navigating the
 * window, no popups, no forms. It is asked for only when the reader is near.
 *
 * A page in another site's frame cannot say how tall it is, which is why the
 * height is a number kept beside the address.
 */
function LiveSlot({ src, height, label }: { src: URL; height: number; label: string }) {
  return (
    <div
      className="site-comp__slot site-comp__live"
      role="img"
      aria-label={label}
      style={{ "--live-width": LIVE_WIDTH, "--live-height": height } as CSSProperties}
    >
      <iframe
        src={src.href}
        title={label}
        width={LIVE_WIDTH}
        height={height}
        loading="lazy"
        scrolling="no"
        sandbox="allow-scripts allow-same-origin"
        referrerPolicy="no-referrer"
        tabIndex={-1}
        aria-hidden="true"
        inert
      />
    </div>
  );
}

/** Only allow safe CSS colour values into the inline custom property. */
function sanitizeColor(color?: string | null) {
  if (!color) return undefined;
  const trimmed = color.trim();
  return /^[#a-zA-Z0-9(),.%\s-]+$/.test(trimmed) ? trimmed : undefined;
}

export default function SiteCompSection({ block }: { block: SiteCompSectionBlock }) {
  const media = block.media ?? [];
  const live = liveSource(block.liveUrl);
  if (!media.length && !live) return null;
  const variant = block.variant ?? "";
  const layouts: Layout[] = VARIANTS[variant] ?? [];

  let cursor = 0;
  const rows = layouts.map((row, i) => {
    if (row.layout === "tablet-mobile") {
      const tablet = media[cursor++];
      const mobile = media[cursor++];
      if (!tablet?.asset && !mobile?.asset) return null;
      return (
        <div key={i} className="site-comp__pair">
          <Slot image={tablet} width={WIDTH.tablet} fade={row.fade?.[0]} sizes={SIZES.tablet} />
          <Slot image={mobile} width={WIDTH.mobile} fade={row.fade?.[1]} sizes={SIZES.mobile} />
        </div>
      );
    }
    const at = cursor++;
    return (
      <Slot
        key={i}
        image={media[at]}
        width={WIDTH.desktop}
        fade={row.fade}
        sizes={SIZES.desktop}
        film={FILM[variant]?.[at]}
      />
    );
  });
  // Any pictures the list did not account for: a plain Desktop slot each.
  while (cursor < media.length) {
    rows.push(
      <Slot
        key={`extra-${cursor}`}
        image={media[cursor++]}
        width={WIDTH.desktop}
        sizes={SIZES.desktop}
      />,
    );
  }

  /*
   * The section paints itself in its project's colour. The variant's class
   * carries that colour as --comp-surface, and the ink that reads on it
   * (styles/sections.css, styles/theme.css); a colour set in Sanity replaces
   * it the same way. data-comp-surface is what paints, and it is on every
   * comp section, including one with no variant, which simply has no colour.
   */
  const override = sanitizeColor(block.background);

  return (
    <>
      <section
        className={
          `site-comp ${variant ? `sitecompsection-${variant}` : "sitecompsection-grid-section"}` +
          /* The section closes on its own margin, not a spacer div, so an
             explicit Space after has to take that margin away or the two
             would add up. */
          (block.spaceAfter ? " site-comp--spaced" : "")
        }
        data-comp-surface=""
        style={override ? ({ "--comp-surface": override } as CSSProperties) : undefined}
      >
        <div className="container-width w-container">
          <div className="site-comp__stack">
            {live ? (
              <LiveSlot
                src={live}
                height={Math.round(block.liveHeight ?? LIVE_HEIGHT)}
                label={block.liveLabel ?? `The site at ${live.hostname}, shown in full`}
              />
            ) : null}
            {rows}
          </div>
        </div>
      </section>
      {/*
       * Outside the section, because the section is painted. The band's own
       * padding is its inset -- colour under the screens, which is the point
       * of a band -- but the gap to whatever comes next belongs to the page,
       * and a spacer inside is painted too: the colour ran on for the whole
       * of it and the band stood there with a long empty foot.
       */}
      {block.spaceAfter ? <ClosingSpacer space={block.spaceAfter} /> : null}
    </>
  );
}
