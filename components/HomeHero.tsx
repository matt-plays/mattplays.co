/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import AnchorLink from "@/components/AnchorLink";
import HeroGrid from "@/components/home/HeroGrid";
import HeroOvals from "@/components/home/HeroOvals";
import HeroPalette from "@/components/home/HeroPalette";
import HeroPiece from "@/components/home/HeroPiece";
import HeroStack, { type StackImage } from "@/components/home/HeroStack";
import PotterySpeckle from "@/components/home/PotterySpeckle";
import LineReveal from "@/components/LineReveal";
import { getCopy } from "@/lib/copy/server";

/**
 * Home hero, from the 2026 design (2864:7345).
 *
 * An art-directed collage: the headline, a stack of images in the middle, and
 * five loose pieces around it -- a speckled pottery shape, a pull quote, a
 * mountain cut from paper, a palette of six paint dabs and a run of ovals. Nothing flows;
 * every piece is placed against the others. Behind it all is the column grid
 * it was set out on, which is only there while a piece is being moved
 * (components/home/HeroGrid).
 *
 * As the page opens it is the type that arrives -- the headline, then the
 * tagline, each a LineReveal. The collage is simply there. The headline comes
 * up as plain letters, the way every page's does; the tagline still has its
 * lead-in of dots.
 *
 * So the geometry is the file's, written once as numbers. The file draws a
 * 1600 container, and each box below is in hundredths of that (x 100 = the
 * right edge of the container; 1 unit is 16px in the file). The stylesheet turns them into container
 * units, which is what lets the whole composition scale as one and lets
 * phones show a different window onto the same arrangement.
 *
 * The loose pieces can be dragged (components/home/HeroPiece). They are in
 * the DOM in the order the file paints them and dragging never changes that,
 * so each one stays on its own layer wherever it is put.
 *
 * The three pieces of type are site copy (lib/copy/registry.ts). While the
 * page is being edited the two that arrive by LineReveal are plain letters
 * instead: the reveal draws its own lines and there would be nothing to
 * type into.
 */

/** x, y, width, height of a piece, in hundredths of the 1600 container. */
const box = (x: number, y: number, w: number, h: number) =>
  ({ "--x": x, "--y": y, "--w": w, "--h": h }) as CSSProperties;


export interface HomeHeroProps {
  /** The stack's images, bottom to top: the first three are what it rests
      on, and the others are dealt on to it (lib/homeVisuals). */
  stack?: StackImage[];
}

export default async function HomeHero({ stack = [] }: HomeHeroProps) {
  const copy = await getCopy();
  return (
    <section className="home-hero" data-hero="">
      {/* Row (2659:3883): the full width of the page, and the box nothing
          in the collage is drawn outside of. */}
      <div className="home-hero__row" data-drag-bounds>
        <div className="container-width w-container home-hero__frame" data-drag-frame>
          <HeroGrid />

          <h1 className="headline home-hero__headline">
            {copy.editing ? (
              copy.span("home_hero_headline")
            ) : (
              <LineReveal
                text={copy.t("home_hero_headline")}
                autoplay
                delay="var(--hero-headline-delay)"
              />
            )}
          </h1>

          <div className="home-hero__stage">
            {/*
              The shape is the vector's outline as a mask; the fill is the
              shader the file authors on it, at the file's 20%.
            */}
            <HeroPiece className="home-hero__pottery" style={box(-6.979, 23.606, 44.764, 22.18)}>
              <span className="home-hero__pottery-fill">
                <PotterySpeckle />
              </span>
            </HeroPiece>

            {/*
              Drawn as texture rather than as something to read -- Clay/400 on
              Clay/200 -- so the words are there for anyone who leans in and
              the piece is a shape in the collage for everyone else.

              The breaks are the file's, written out rather than left to the
              browser. The box is 660 of the file's 1600 and three of the four
              lines fill it to within a word, so a wrap the browser chose for
              itself -- a hair's difference in the face's metrics is enough --
              would re-break the whole quote. Given here, it reads the same at
              every size, since the type scales with the box rather than
              reflowing in it.
            */}
            <HeroPiece className="home-hero__quote" style={box(-0.208, 34.169, 41.25, 13.5)}>
              <p className="quote" {...copy.e("home_hero_quote")}>
                {copy.t("home_hero_quote")}
              </p>
            </HeroPiece>

            <HeroPiece className="home-hero__mountain" style={box(43.906, 6.794, 73.177, 48.021)}>
              <img
                src="/images/hero-mountain-collage.webp"
                srcSet="/images/hero-mountain-collage-1200.webp 1200w, /images/hero-mountain-collage.webp 2400w"
                sizes="(max-width: 767px) 170vw, 73vw"
                width={2400}
                height={1345}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                draggable={false}
                alt=""
              />
            </HeroPiece>

            {/* pallette-graphic (3036:11567): six dabs of paint, drawn by hand,
                so they are the file's own outlines and colours, not circles.
                Drawn here rather than loaded: they come up under the pointer. */}
            <HeroPiece className="home-hero__palette" style={box(75.75, 20.544, 20.063, 2.407)}>
              <HeroPalette />
            </HeroPiece>

            <HeroPiece className="home-hero__ovals" style={box(0, 54.481, 28.542, 11.288)}>
              {/* Drawn here rather than loaded: the run answers the pointer. */}
              <HeroOvals />
            </HeroPiece>

            {/* Paints last, over everything, and is the one piece that stays put. */}
            <HeroStack
              className="home-hero__piece"
              style={box(33.688, 25, 32.625, 40.813)}
              images={stack}
            />
          </div>

          <p className="headline home-hero__tagline">
            {/* Two lines, and the break is the file's, not the browser's.
                It is also the way down to the work it is talking about. */}
            <AnchorLink to="select-work" className="home-hero__tagline-link">
              {copy.editing ? (
                copy.span("home_hero_tagline")
              ) : (
                <LineReveal
                  text={copy.t("home_hero_tagline")}
                  autoplay
                  delay="var(--hero-tagline-delay)"
                  dots={3}
                />
              )}
            </AnchorLink>
          </p>
        </div>
      </div>
    </section>
  );
}
