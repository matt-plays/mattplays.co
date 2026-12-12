import type { CSSProperties } from "react";
import Link from "next/link";
import FeatureFrame from "@/components/FeatureFrame";
import HoverTag from "@/components/HoverTag";
import WipeGroup from "@/components/WipeGroup";

/**
 * FeatureRow (3021:6997) -- one or two pieces of work, each a two-tone line
 * over an image.
 *
 * The line is the whole pitch: a lead-in in the primary ink ("Accelerating
 * the climate economy") that runs straight on into a quieter statement ("by
 * bringing Watershed to life online, at events, and out-of-home"). The file
 * builds it from three text layers to get the two colours; here it is one
 * heading, so it wraps and balances as a sentence.
 *
 * Three layouts, each set on the 24-column grid:
 *
 *   large-right   a 3:2 over 9 columns, centred against a 4:5 over the last 12
 *   large-left    a 4:5 over the first 11, with a 3:2 over the last 10 centred
 *   20-col        one 16:9 over twenty columns, from the third

 * The last was called `full` until the file was corrected: it never did run
 * the full width, and the name hid the fact that the code had it a column
 * wide and a column late.
 *
 * The shape of each image comes from its place in the layout, not from the
 * item, so the same item can be dropped into any of the three.
 *
 * The pictures arrive by a wipe in the colour of the project they open
 * (components/WipeGroup): the larger of a pair first, then the smaller.
 * Each piece then turns through the rest of the project's pictures on a
 * timer while it is on screen (components/FeatureFrame).
 *
 * This name used to belong to an earlier row (2650:1745: a heading, four
 * staggered tiles and a details band). The file turned that into Carousel,
 * which is components/home/WorkCarousel and WorkZigzag.
 */

export type FeatureRowLayout = "large-right" | "large-left" | "20-col";

export interface FeatureItem {
  /** The opening words, in the primary ink. */
  leadIn: string;
  /** What follows them, in the muted ink. */
  statement: string;
  href?: string;
  /** Omitted, the image is drawn empty -- the file's Image Placeholder.
      `more` is the rest of the project's pictures, turned through on a
      timer. `video` is for a slot that is a video in the file: it plays in
      place of the picture, which becomes its poster. */
  image?: { src: string; video?: string; alt?: string; more?: string[] };
  /** The project's colour, for the wipe its picture arrives by. */
  color?: string;
}

export interface FeatureRowProps {
  layout: FeatureRowLayout;
  /** Two for the two-up layouts, one for full; extras are ignored. */
  items: FeatureItem[];
  /** The row's place in the page. It staggers the turning
      (components/FeatureFrame) so the rows do not turn together. */
  index?: number;
}

/** How far apart the pieces start turning: a row, and the two of a row. */
const ROW_STAGGER = 2000;
const PAIR_STAGGER = 1000;

function Item({
  item,
  slot,
  order,
  row,
}: {
  item: FeatureItem;
  /** Which place in the row this is, counted from one: the layouts set their
      columns by it (styles/sections.css). A piece with no project of its own
      is wrapped, so its place cannot be counted off the grid. */
  slot: number;
  order: number;
  row: number;
}) {
  const wipe = { "--wipe-order": order, "--wipe-color": item.color } as CSSProperties;
  const content = (
    <>
      <h2 className="site-title-sm feature-item__headline">
        <span className="feature-item__lead-in">{item.leadIn}</span> {item.statement}
      </h2>
      <FeatureFrame
        src={item.image?.src}
        video={item.image?.video}
        alt={item.image?.alt}
        more={item.image?.more}
        stagger={row * ROW_STAGGER + order * PAIR_STAGGER}
      />
    </>
  );
  if (item.href) {
    return (
      <Link href={item.href} className="feature-item" data-slot={slot} style={wipe}>
        {content}
      </Link>
    );
  }

  /* No project to open yet -- see the stand-in list on the home page. The
     piece is still the whole pitch and the whole picture; it just says so at
     the pointer, and takes the no-entry pointer with it. */
  return (
    <HoverTag>
      <div className="feature-item" data-slot={slot} style={wipe}>
        {content}
      </div>
    </HoverTag>
  );
}

export default function FeatureRow({ layout, items, index = 0 }: FeatureRowProps) {
  const shown = items.slice(0, layout === "20-col" ? 1 : 2);
  return (
    <section className={`feature-row feature-row--${layout}`}>
      <div className="container-width w-container">
        <WipeGroup className="feature-row__grid">
          {shown.map((item, i) => (
            /* The larger picture goes first: it is the second of the pair
               when it is on the right. */
            <Item
              key={item.leadIn}
              item={item}
              slot={i + 1}
              order={layout === "large-right" ? 1 - i : i}
              row={index}
            />
          ))}
        </WipeGroup>
      </div>
    </section>
  );
}
