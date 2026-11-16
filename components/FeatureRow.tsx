/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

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
  /** Omitted, the image is drawn empty -- the file's Image Placeholder. */
  image?: { src: string; alt?: string };
}

export interface FeatureRowProps {
  layout: FeatureRowLayout;
  /** Two for the two-up layouts, one for full; extras are ignored. */
  items: FeatureItem[];
}

function Item({ item }: { item: FeatureItem }) {
  const content = (
    <>
      <h2 className="site-title-sm feature-item__headline">
        <span className="feature-item__lead-in">{item.leadIn}</span> {item.statement}
      </h2>
      <div className="feature-item__image">
        {item.image ? (
          <img src={item.image.src} alt={item.image.alt ?? ""} loading="lazy" decoding="async" />
        ) : null}
      </div>
    </>
  );
  return item.href ? (
    <Link href={item.href} className="feature-item">
      {content}
    </Link>
  ) : (
    <div className="feature-item">{content}</div>
  );
}

export default function FeatureRow({ layout, items }: FeatureRowProps) {
  const shown = items.slice(0, layout === "full" ? 1 : 2);
  return (
    <section className={`feature-row feature-row--${layout}`}>
      <div className="container-width w-container">
        <div className="feature-row__grid">
          {shown.map((item) => (
            <Item key={item.leadIn} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
