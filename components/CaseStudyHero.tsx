/* eslint-disable @next/next/no-img-element */
import LineReveal from "@/components/LineReveal";
import type { CSSProperties } from "react";

/**
 * Case study hero, from the 2026 design (2923:7073).
 *
 * A band of the project's brand colour that reads top to bottom: the title
 * with the summary beside it on six columns, then three images on one centre
 * line -- the primary thumbnail at eighteen of the twenty-four columns,
 * flanked by two at ten columns each, the left one 16:9 and the right one
 * 4:3, each centred top to bottom against the middle one. The row is
 * wider than the page, so the flanking pair runs off both edges and the
 * section clips them; that crop is the composition, not an accident.
 *
 * The band is as tall as what is in it, not a screen. On the 2560 x 1440
 * artboard the file is drawn at the two happen to be the same, but on a
 * laptop the text and its spacing take more than half the screen, and a hero
 * held to one screen would leave the images a strip. So it runs on past the
 * fold there and the page scrolls through it.
 *
 * Then it opens, and it starts to as soon as the page moves. The middle
 * image grows from the first scroll, on its way up the screen, and fills
 * the viewport as its centre reaches the middle of it; the row is never
 * held, and goes on up with the page. The title and
 * summary do not go up with the page: they sink a little where they stand,
 * draw back and fade, and the images, a layer above, come up over them. The two beside the middle one are pushed out to the left and right
 * by exactly as much as it gains -- they never change size, never lose the
 * gap between them and it, and stay on its centre line as it grows. Nothing
 * rests or changes speed: full screen, the image goes on up with the page.
 * It is a scroll-driven animation of transforms alone, in sections.css, so it
 * costs no JavaScript and this stays a server component; without support for
 * it, or for a visitor who asked for less motion, the hero is the still
 * composition above.
 *
 * On a project's colour the flanking pair is drained of colour, pushed in
 * contrast and screened onto it (styles/sections.css), so the middle image is
 * the only one in full colour. The file draws all three in full colour.
 *
 * Below the band the page's own surface shows for a full section's padding
 * before the first block (styles/sections.css).
 *
 * An earlier draft of this variant opened with a "Case Study" overline and a
 * row of tags (a year, a rule, the project's roles). The file dropped them,
 * so they are gone here too; the roles are still on the project in Sanity.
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
  /** The middle of the three. */
  image?: HeroShot;
  /** The pair beside it: left is drawn 16:9, right 4:3. Either may be missing. */
  flankingImages?: [HeroShot | undefined, HeroShot | undefined];
}

export default function CaseStudyHero({
  title,
  summary,
  color,
  ink,
  image,
  flankingImages,
}: CaseStudyHeroProps) {
  const [left, right] = flankingImages ?? [];

  return (
    <section
      className="cs-hero"
      data-hero=""
      data-brand-surface={color ? "" : undefined}
      style={
        color
          ? ({
              backgroundColor: color,
              "--cs-hero-surface": color,
              "--ink-on-brand": ink,
            } as CSSProperties)
          : undefined
      }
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
        The stage is the row's own height and a layer above the text, which
        the row comes up over as it opens.
      */}
      {image ? (
        <div className="cs-hero__stage">
          <div className="cs-hero__row">
            {left ? (
              <figure className="cs-hero__shot cs-hero__shot--side">
                <img src={left.src} alt={left.alt ?? ""} loading="eager" decoding="async" />
              </figure>
            ) : null}

            {/*
              Eager and high priority: it is the largest thing above the fold
              and the whole hero is built around it.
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
              <figure className="cs-hero__shot cs-hero__shot--side cs-hero__shot--tall">
                <img src={right.src} alt={right.alt ?? ""} loading="eager" decoding="async" />
              </figure>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
