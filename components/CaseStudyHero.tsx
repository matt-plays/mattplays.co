/* eslint-disable @next/next/no-img-element */
import LineReveal from "@/components/LineReveal";
import type { CSSProperties } from "react";

/**
 * Case study hero, from the 2026 design (3510:15407).
 *
 * The project's colour, and on it the title with the summary beside it on six
 * columns, then one image on all twenty-four -- 1600 by 899 in the file,
 * which is sixteen by nine of the container.
 *
 * The colour is not the band's: it is a sheet fixed over the whole window
 * (.cs-hero__wash), so there is no page under the hero to be seen at any
 * edge, above the image, below it, or past it once it has opened. The band
 * itself paints the colour only where that sheet cannot run -- a browser
 * without scroll-driven animations, or a visitor who asked for less motion --
 * because there the sheet would have nothing to take it away again.
 *
 * Scrolling does two things, both on the scroll and neither to a schedule:
 *
 *   the image opens from the container's width to the window's, eased, and
 *   is at the window's width by the time its centre is at the middle of the
 *   screen
 *
 *   then, as it leaves the fold, the sheet fades and the page's own surface
 *   comes up under it
 *
 * Both are CSS scroll-driven animations of transforms and opacity in
 * styles/sections.css, so they cost no JavaScript, no scroll handler and no
 * layout, and nothing is held or pinned: the page scrolls at the page's own
 * speed throughout.
 *
 * An earlier draft of this hero put three images in a row, the middle one
 * large and two flanking it off both edges. The file simplified it to one.
 */

export interface HeroShot {
  src: string;
  alt?: string;
}

export interface CaseStudyHeroProps {
  title: string;
  summary?: string | null;
  /** The project's brand colour. Already sanitised by the page. */
  color?: string;
  /** Ink chosen for that colour's luminance (lib/brandSurface), as a token. */
  ink: string;
  image?: HeroShot;
}

export default function CaseStudyHero({ title, summary, color, ink, image }: CaseStudyHeroProps) {
  const surface = color
    ? ({
        "--cs-hero-surface": color,
        "--ink-on-brand": ink,
      } as CSSProperties)
    : undefined;

  return (
    <>
      {/* The sheet of colour over the window. Behind everything in <main>,
          which is why the page's main carries .cs-page: it is what makes the
          sheet a layer of its own, under the page and over its surface. */}
      {color ? <div className="cs-hero__wash" style={surface} aria-hidden="true" /> : null}

      <section
        className="cs-hero"
        data-hero=""
        data-brand-surface={color ? "" : undefined}
        style={surface}
      >
        <div className="container-width">
          <div className="cs-hero__lede">
            <h1 className="headline size-10xl leading-display cs-hero__title">
              <LineReveal text={title} autoplay delay="var(--hero-headline-delay)" />
            </h1>
            {summary ? <p className="site-subhead cs-hero__summary">{summary}</p> : null}
          </div>
        </div>

        {/*
          The stage is the image's own height and a layer above the text,
          which the image comes up over as it opens.
        */}
        {image ? (
          <div className="cs-hero__stage">
            {/*
              Eager and high priority: it is the largest thing above the fold
              and the whole hero is built around it.
            */}
            <figure className="cs-hero__shot">
              <img
                src={image.src}
                alt={image.alt ?? ""}
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
            </figure>
          </div>
        ) : null}
      </section>
    </>
  );
}
