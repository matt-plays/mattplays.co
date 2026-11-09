/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import { duotoneRamp } from "@/lib/duotone";

/**
 * Case study hero, from the 2026 design (2836:12738).
 *
 * A single screen of the project's brand colour: an overline and the
 * discipline tags across the top, the title and summary across the bottom,
 * and three images in a row through the middle of it -- the primary thumbnail
 * at fourteen of the twenty-four columns, flanked by two at ten columns each.
 * The row is wider than the page, so the flanking pair runs off both edges and
 * the section clips them; that crop is the composition, not an accident.
 *
 * Then it opens. As you scroll, only the middle image grows, until it fills
 * the viewport, and the two beside it are pushed out to the left and right by
 * exactly as much as it gains -- they never change size and never lose the gap
 * between them and it. Only once it fills the screen does the page move on to
 * the sections below; the pattern afternow.co uses. There is no arithmetic
 * behind that: the row is a centred flex row, so growing the middle child is
 * all it takes, and the gap is the flex gap. It is driven by a scroll-driven
 * animation in sections.css rather than from here, so it costs no JavaScript
 * and this stays a server component; without support for it, or for a visitor
 * who asked for less motion, the hero is the still composition above.
 *
 * The flanking pair is duotoned into the project's own colours (lib/duotone),
 * which is what keeps the middle image the only one in full colour.
 *
 * The tags are the project's own `roles` ("Art Direction, Design"), split on
 * the comma. The file also draws a year tag ahead of the rule, which has no
 * field behind it yet -- see the note at the markup.
 */

export interface HeroShot {
  src: string;
  alt?: string;
}

export interface CaseStudyHeroProps {
  title: string;
  summary?: string | null;
  /** Comma-separated, as Sanity stores it: "Art Direction, Design". */
  roles?: string | null;
  /** The project's brand colour. Already sanitised by the page. */
  color?: string;
  /** Ink chosen for that colour's luminance (lib/brandSurface), as a token. */
  ink: string;
  /** The same ink as a literal, which is what the duotone can compute with. */
  inkValue: string;
  /** Keys the duotone filter to this project. */
  slug: string;
  /** The one that opens. */
  image?: HeroShot;
  /** The pair beside it, duotoned. Either may be missing. */
  flankingImages?: [HeroShot | undefined, HeroShot | undefined];
}

const CHANNELS = ["R", "G", "B"] as const;

export default function CaseStudyHero({
  title,
  summary,
  roles,
  color,
  ink,
  inkValue,
  slug,
  image,
  flankingImages,
}: CaseStudyHeroProps) {
  const tags = (roles ?? "")
    .split(",")
    .map((role) => role.trim())
    .filter(Boolean);

  const [left, right] = flankingImages ?? [];

  /*
   * Built from the project's own two colours, so it is this project's duotone
   * rather than one the whole site shares. If neither colour is readable the
   * pair simply renders untreated -- see lib/duotone.
   */
  const duotone = duotoneRamp(color, inkValue);
  const filterId = `cs-hero-duotone-${slug}`;
  const sideStyle = duotone
    ? ({ filter: `url(#${filterId})` } as CSSProperties)
    : undefined;

  return (
    <section
      className="cs-hero"
      data-brand-surface={color ? "" : undefined}
      style={
        color
          ? ({ backgroundColor: color, "--ink-on-brand": ink } as CSSProperties)
          : undefined
      }
    >
      {duotone ? (
        <svg className="cs-hero__filter" aria-hidden="true" focusable="false">
          {/*
            No color-interpolation-filters here on purpose: the default is
            linearRGB, which is the space the Figma shader works in, so the
            curve and the mix land on the same numbers. It is also why the two
            colours arrive linear-light already.
          */}
          <filter id={filterId}>
            {/* Luminance, written into all three channels. */}
            <feColorMatrix
              type="matrix"
              values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0"
            />
            {/* Shift by the midpoint, then bend by the contrast. */}
            <feComponentTransfer>
              {CHANNELS.map((channel) => {
                const Func = `feFunc${channel}` as "feFuncR";
                return (
                  <Func
                    key={channel}
                    type="linear"
                    slope={1}
                    intercept={duotone.intercept}
                  />
                );
              })}
            </feComponentTransfer>
            <feComponentTransfer>
              {CHANNELS.map((channel) => {
                const Func = `feFunc${channel}` as "feFuncR";
                return (
                  <Func
                    key={channel}
                    type="gamma"
                    amplitude={1}
                    exponent={duotone.exponent}
                    offset={0}
                  />
                );
              })}
            </feComponentTransfer>
            {/*
              A two-entry table is a linear ramp between its ends, which is
              exactly the shader's mix(shadow, highlight, curve).
            */}
            <feComponentTransfer>
              {CHANNELS.map((channel, i) => {
                const Func = `feFunc${channel}` as "feFuncR";
                return (
                  <Func
                    key={channel}
                    type="table"
                    tableValues={`${duotone.shadow[i]} ${duotone.highlight[i]}`}
                  />
                );
              })}
            </feComponentTransfer>
          </filter>
        </svg>
      ) : null}

      {/*
        The stage is what the scroll animation is measured against: it is
        taller than the screen, and the pin below sticks to the top of it for
        exactly the distance the middle image takes to open. sections.css gives
        it that extra height only when it can actually animate, so the still
        version is one screen tall with nothing to scroll past.
      */}
      <div className="cs-hero__stage">
        <div className="cs-hero__pin">
          {/*
            container-width only -- deliberately NOT Webflow's .w-container.
            That class carries a clearfix ::before/::after, and in a flex
            column they count as flex items, so space-between spreads the
            pseudo-elements and leaves the two real rows bunched in the
            middle.
          */}
          <div className="container-width cs-hero__frame">
            <div className="cs-hero__meta">
              <p className="overline size-sm">Case Study</p>
              <div className="cs-hero__tagrow">
                {/*
                  The file puts a year tag here, ahead of the rule. There is
                  no year on the project schema, so the rule simply starts the
                  row until one exists -- adding it is a Studio change plus a
                  line here, not a rework of this block.
                */}
                <span className="cs-hero__rule" aria-hidden="true" />
                {tags.length ? (
                  <ul className="cs-hero__tags">
                    {tags.map((tag) => (
                      <li key={tag} className="mono size-sm cs-hero__tag">
                        {tag}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>

            {/*
              Out of flow and centred on the pin, not laid out between the two
              rows, because the middle image has to be able to grow to the full
              screen without the text around it moving -- being absolutely
              positioned, where the row sits in the markup costs the rows
              nothing. It sits between them anyway so that the one case that
              cannot be choreographed, a landscape phone, can drop it back into
              the flow in the right place with nothing but CSS.
            */}
            {image ? (
              <div className="cs-hero__row">
                {left ? (
                  <figure className="cs-hero__shot cs-hero__shot--side">
                    <img
                      src={left.src}
                      alt={left.alt ?? ""}
                      style={sideStyle}
                      loading="eager"
                      decoding="async"
                    />
                  </figure>
                ) : null}

                {/*
                  Eager and high priority: it is the largest thing above the
                  fold and the whole hero is built around it.
                */}
                <figure className="cs-hero__shot cs-hero__shot--main">
                  <img
                    src={image.src}
                    alt={image.alt ?? ""}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                  />
                </figure>

                {right ? (
                  <figure className="cs-hero__shot cs-hero__shot--side">
                    <img
                      src={right.src}
                      alt={right.alt ?? ""}
                      style={sideStyle}
                      loading="eager"
                      decoding="async"
                    />
                  </figure>
                ) : null}
              </div>
            ) : null}

            <div className="cs-hero__lede">
              <h1 className="headline size-12xl leading-display cs-hero__title">{title}</h1>
              {summary ? (
                <p className="headline size-3xl cs-hero__summary">{summary}</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
