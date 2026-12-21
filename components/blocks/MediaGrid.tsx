import { urlFor } from "@/sanity/lib/image";
import { EmbedFrame } from "./VideoEmbed";
import { ClosingSpacer } from "./ClosingSpacer";
import { BackgroundVideo } from "./VideoLoop";
import type { MediaGridBlock, MediaGridItem, SanityImageValue } from "./types";

/**
 * Webflow parity for the exported image sections:
 *   layout "fullViewport" → .image-fullviewport > .image-fullviewport-container
 *   layout "grid"/"twoUp" → .image-grid-3x3 > .section-padding > .container-width
 *     - full-width item          → .image-wrapper.img-border-radius
 *     - consecutive half items   → paired inside .image-grid-2-upgrid
 *     - 4 full images            → .grid-2x2 (cells use .projectgrid-image-33)
 *     - 6+ full images           → .grid-3x3 (cells use .projectgrid-image-33)
 * Trailing spacers follow the export rhythm: grids end with .spacer-m, plus
 * .spacer-l when the next block is not another grid (nextIsGrid); the cell
 * grids and full-viewport sections end with .spacer-xl. Each of those is now
 * the fallback rather than the rule -- a block with "Space after" set in
 * Sanity closes on that instead, nextIsGrid included. See ClosingSpacer.
 *
 * Two things here are the 2026 file's and not the export's:
 *   layout "asymm" → ImageSection's 2-up Asymm (2509:9248): one picture on
 *     fourteen columns beside a column of two. It is the About page's collage
 *     (components/ImageSection, styles/sections.css) fed from Sanity, and it
 *     is the shapes that are fixed there, so a picture of any proportion is
 *     cut to its place.
 *   An image with no picture yet is drawn as its empty place, the way the
 *     file draws a slot nobody has filled: the page keeps its rhythm while
 *     it is being put together, and what is missing can be seen.
 */

/** Build a 2-step srcset (half width for small screens, full for desktop). */
function gridSrcSet(asset: NonNullable<SanityImageValue["asset"]>, width: number) {
  const half = Math.round(width / 2);
  return [half, width]
    .map((w) => `${urlFor(asset).width(w).auto("format").url()} ${w}w`)
    .join(", ");
}

function GridImage({
  item,
  cellClass,
  width = 2000,
  sizes = "(max-width: 767px) 100vw, 1280px",
  shape = "full",
}: {
  item: SanityImageValue;
  cellClass?: string;
  width?: number;
  sizes?: string;
  /** The place it stands in, which is the shape it is drawn as while empty. */
  shape?: "full" | "half" | "cell";
}) {
  const rounded = item.rounded !== false;
  const cls = [
    "image-wrapper",
    rounded ? "img-border-radius" : null,
    item.bordered ? "image-wrapper--bordered" : null,
    cellClass,
  ]
    .filter(Boolean)
    .join(" ");
  if (!item.asset) return <div className={cls} data-empty={shape} aria-hidden="true" />;
  return (
    <div className={cls}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urlFor(item.asset).width(width).auto("format").url()}
        srcSet={gridSrcSet(item.asset, width)}
        sizes={sizes}
        loading="lazy"
        decoding="async"
        alt={item.alt ?? ""}
      />
    </div>
  );
}

/** One place in the 2-up Asymm. The place has the shape; the picture fills it. */
function AsymmImage({
  item,
  sizes,
  width,
}: {
  item: SanityImageValue;
  sizes: string;
  width: number;
}) {
  if (!item.asset) return <div className="image-section__item" data-empty="" aria-hidden="true" />;
  return (
    <div className="image-section__item">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urlFor(item.asset).width(width).auto("format").url()}
        srcSet={gridSrcSet(item.asset, width)}
        sizes={sizes}
        loading="lazy"
        decoding="async"
        alt={item.alt ?? ""}
      />
    </div>
  );
}

function GridCell({ item, half = false }: { item: MediaGridItem; half?: boolean }) {
  if (item._type === "image")
    return (
      <GridImage
        item={item}
        width={half ? 1400 : 2000}
        sizes={half ? "(max-width: 767px) 100vw, 50vw" : undefined}
        shape={half ? "half" : "full"}
      />
    );
  if (item._type === "videoLoop") {
    return (
      <div
        className={
          "image-wrapper img-border-radius" +
          (item.bordered ? " image-wrapper--bordered" : "")
        }
      >
        <BackgroundVideo loop={item} inGrid />
      </div>
    );
  }
  return (
    <div className="image-wrapper img-border-radius">
      <EmbedFrame embed={item} />
    </div>
  );
}

/** Group items: consecutive "half" items pair up into 2-up rows. */
function rows(items: MediaGridItem[], twoUp: boolean) {
  const isHalf = (i: MediaGridItem) =>
    twoUp || ("width" in i && i.width === "half") || i._type === "videoEmbed";
  const out: { pair: boolean; items: MediaGridItem[] }[] = [];
  let buffer: MediaGridItem[] = [];
  const flush = () => {
    if (!buffer.length) return;
    out.push({ pair: buffer.length > 1, items: buffer });
    buffer = [];
  };
  for (const item of items) {
    if (isHalf(item)) {
      buffer.push(item);
      if (buffer.length === 2) flush();
    } else {
      flush();
      out.push({ pair: false, items: [item] });
    }
  }
  flush();
  return out;
}

export default function MediaGrid({
  block,
  nextIsGrid = false,
}: {
  block: MediaGridBlock;
  nextIsGrid?: boolean;
}) {
  const items = block.items ?? [];
  if (!items.length) return null;

  if (block.layout === "fullViewport") {
    return (
      <div className="image-fullviewport">
        {items.map((item) =>
          item._type === "image" && !item.asset ? (
            <div
              key={item._key}
              className="image-fullviewport-container"
              data-empty="bleed"
              aria-hidden="true"
            />
          ) : item._type === "image" && item.asset ? (
            <div
              key={item._key}
              className={
                "image-fullviewport-container" +
                (item.bordered ? " image-fullviewport-container--bordered" : "")
              }
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={urlFor(item.asset).width(2560).auto("format").url()}
                srcSet={[800, 1600, 2560]
                  .map((w) => `${urlFor(item.asset!).width(w).auto("format").url()} ${w}w`)
                  .join(", ")}
                sizes="100vw"
                loading="lazy"
                decoding="async"
                alt={item.alt ?? ""}
                className="image-fullviewport-image"
              />
            </div>
          ) : null
        )}
        <ClosingSpacer space={block.spaceAfter} />
      </div>
    );
  }

  if (block.layout === "asymm") {
    const pictures = items.filter((i): i is SanityImageValue => i._type === "image");
    const [lead, ...stack] = pictures.slice(0, 3);
    if (!lead) return null;
    return (
      <section
        className={
          "image-section image-section--collage" +
          /* The 2-up Asymm closes on its own padding, not a spacer div, so an
             explicit Space after has to take that padding away or the two
             would add up. */
          (block.spaceAfter ? "" : " image-section--study")
        }
      >
        <div className="container-width w-container">
          <div className="image-section__stage">
            <AsymmImage item={lead} sizes="(max-width: 767px) 100vw, 60vw" width={1900} />
            {stack.length ? (
              <div className="image-section__stack">
                {stack.map((item) => (
                  <AsymmImage
                    key={item._key}
                    item={item}
                    sizes="(max-width: 767px) 100vw, 40vw"
                    width={1400}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
        {block.spaceAfter ? <ClosingSpacer space={block.spaceAfter} /> : null}
      </section>
    );
  }

  // Cell grids: 4 → .grid-2x2, 6+ → .grid-3x3 (all-full image walls)
  const allFullImages =
    items.length >= 4 &&
    items.every((i) => i._type === "image" && i.width !== "half");
  if (allFullImages) {
    const gridClass = items.length <= 4 ? "grid-2x2" : "grid-3x3";
    return (
      <div className="image-grid-3x3">
        <div className="section-padding">
          <div className="container-width w-container">
            <div className={gridClass}>
              {items.map((item) =>
                item._type === "image" ? (
                  <GridImage
                    key={item._key}
                    item={item}
                    cellClass="projectgrid-image-33"
                    width={1200}
                    sizes="(max-width: 767px) 100vw, 50vw"
                    shape="cell"
                  />
                ) : null
              )}
            </div>
          </div>
        </div>
        <ClosingSpacer space={block.spaceAfter} />
      </div>
    );
  }

  const grouped = rows(items, block.layout === "twoUp");
  return (
    <div className="image-grid-3x3">
      <div className="section-padding">
        <div className="container-width w-container">
          {grouped.map((row) =>
            row.pair ? (
              <div key={row.items[0]._key} className="image-grid-2-upgrid">
                {row.items.map((item) => (
                  <GridCell key={item._key} item={item} half />
                ))}
              </div>
            ) : (
              <GridCell key={row.items[0]._key} item={row.items[0]} />
            )
          )}
        </div>
      </div>
      {/*
       * The grid's own rhythm is m, and l again unless another grid follows
       * -- 48 + 80, which is 128, which is exactly xl. So an explicit Space
       * after replaces the pair rather than stacking on the m: otherwise
       * asking for xl would render 176, and asking for the step the block
       * already had would make it bigger.
       */}
      {block.spaceAfter ? (
        <ClosingSpacer space={block.spaceAfter} />
      ) : (
        <>
          <div className="spacer-m"></div>
          {nextIsGrid ? null : <ClosingSpacer fallback="l" />}
        </>
      )}
    </div>
  );
}
