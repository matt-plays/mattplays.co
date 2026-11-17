/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import Link from "next/link";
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
 *   full          one 3:1 across all 24
 *
 * The shape of each image comes from its place in the layout, not from the
 * item, so the same item can be dropped into any of the three.
 *
 * The pictures arrive by a wipe in the colour of the project they open
 * (components/WipeGroup): the larger of a pair first, then the smaller.
 * Pointing at one shows a second picture of the project, easing closer --
 * the Work page's hover, to the letter (styles/sections.css).
 *
 * This name used to belong to an earlier row (2650:1745: a heading, four
 * staggered tiles and a details band). The file turned that into Carousel,
 * which is components/home/WorkCarousel and WorkZigzag.
 */

export type FeatureRowLayout = "large-right" | "large-left" | "full";

export interface FeatureItem {
  /** The opening words, in the primary ink. */
  leadIn: string;
  /** What follows them, in the muted ink. */
  statement: string;
  href?: string;
  /** Omitted, the image is drawn empty -- the file's Image Placeholder.
      `more` is a second picture of the same project, shown on hover. */
  image?: { src: string; alt?: string; more?: string };
  /** The project's colour, for the wipe its picture arrives by. */
  color?: string;
}

export interface FeatureRowProps {
  layout: FeatureRowLayout;
  /** Two for the two-up layouts, one for full; extras are ignored. */
  items: FeatureItem[];
}

function Item({ item, order }: { item: FeatureItem; order: number }) {
  const wipe = { "--wipe-order": order, "--wipe-color": item.color } as CSSProperties;
  const content = (
    <>
      <h2 className="site-title-sm feature-item__headline">
        <span className="feature-item__lead-in">{item.leadIn}</span> {item.statement}
      </h2>
      <div className="feature-item__image">
        {item.image ? (
          <img src={item.image.src} alt={item.image.alt ?? ""} loading="lazy" decoding="async" />
        ) : null}
        {item.image?.more ? (
          <img className="feature-item__more" src={item.image.more} alt="" loading="lazy" decoding="async" />
        ) : null}
        <span className="feature-item__wipe" aria-hidden="true" />
      </div>
    </>
  );
  return item.href ? (
    <Link href={item.href} className="feature-item" style={wipe}>
      {content}
    </Link>
  ) : (
    <div className="feature-item" style={wipe}>
      {content}
    </div>
  );
}

export default function FeatureRow({ layout, items }: FeatureRowProps) {
  const shown = items.slice(0, layout === "full" ? 1 : 2);
  return (
    <section className={`feature-row feature-row--${layout}`}>
      <div className="container-width w-container">
        <WipeGroup className="feature-row__grid">
          {shown.map((item, i) => (
            /* The larger picture goes first: it is the second of the pair
               when it is on the right. */
            <Item key={item.leadIn} item={item} order={layout === "large-right" ? 1 - i : i} />
          ))}
        </WipeGroup>
      </div>
    </section>
  );
}
