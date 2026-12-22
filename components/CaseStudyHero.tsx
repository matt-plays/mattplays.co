"use client";
/* eslint-disable @next/next/no-img-element */
import { editText, type EditTarget } from "@/components/edit/editable";
import LineReveal from "@/components/LineReveal";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Case study hero, from the 2026 design (Hero-CaseStudy, 2923:7073).
 *
 * The project's colour, and on it the title on sixteen of the twenty-four
 * columns with the summary beside it on the other eight, then one image on
 * all twenty-four -- 1600 by 899 in the file, which is sixteen by nine of
 * the container.
 *
 * The file's tablet and mobile variants stack them: the title, the credits
 * and the summary, 32 apart, over the same sixteen-by-nine image.
 *
 * The colour is not the band's: it is a sheet fixed over the whole window
 * (.cs-hero__wash), so there is no page under the hero to be seen at any
 * edge, above the image, below it, or past it once it has opened. The band
 * itself paints the colour only where that sheet cannot run -- a browser
 * without scroll-driven animations, or a visitor who asked for less motion --
 * because there the sheet would have nothing to take it away again.
 *
 * Scrolling does three things. Two of them are on the scroll: the image's
 * frame opens from the container's width to the window's while the picture
 * inside it settles back from a shade over size to its own, so between them
 * they give back the pixels the still crop was holding -- and the title and
 * the summary lift away. Both are CSS scroll-driven animations, of
 * clip-path, scale and opacity, in styles/sections.css, so they cost no
 * JavaScript, no scroll handler and no layout. Nothing is held or pinned: the page scrolls at the
 * page's own speed throughout.
 *
 * The third is the sheet going, and that one is on a clock -- see THE COLOUR
 * TAKES ITS OWN TIME in styles/sections.css. Tied to the scroll, a flick of a
 * trackpad takes the whole page from the project's colour to white inside a
 * frame or two, which reads as a page breaking rather than a page changing
 * colour. So the scroll only says when to start it. That is the one observer
 * below, on a mark in the band, and it is the only JavaScript this hero has:
 * until it has run, and where less motion is asked for, the sheet stays off
 * and the band's own colour is the hero.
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
  /** When the work was made: one year, or a span. */
  year?: string | null;
  /** The fields the work covered, as the CMS writes them: "Art Direction, Design". */
  roles?: string | null;
  /** The project's brand colour. Already sanitised by the page. */
  color?: string;
  /** Ink chosen for that colour's luminance (lib/brandSurface), as a token. */
  ink: string;
  image?: HeroShot;
  /**
   * Set while the page is in edit mode. The title is then plain letters
   * rather than a LineReveal -- the reveal draws its own lines and leaves
   * nothing to type into -- and the fields are one tag holding the whole
   * string, commas and all, since that string is what is stored.
   */
  edit?: EditTarget;
}

export default function CaseStudyHero({ title, summary, year, roles, color, ink, image, edit }: CaseStudyHeroProps) {
  /*
   * The year and the fields, as one row of credits over the summary -- the
   * file draws them that way (Hero-CaseStudy, 2923:7073): the year in a
   * square tag at the head of the row, a rule across the middle, the fields
   * as pills at the end, 8 between. `roles` arrives as one comma-separated string from Sanity and is
   * split here, because each field is its own tag in the file rather than one
   * tag holding a list.
   */
  const when = year ? year.trim() : "";
  const fields = roles ? roles.split(",").map((r) => r.trim()).filter(Boolean) : [];
  const surface = color
    ? ({
        "--cs-hero-surface": color,
        "--ink-on-brand": ink,
      } as CSSProperties)
    : undefined;

  const markRef = useRef<HTMLDivElement>(null);
  /* ready: the sheet may show at all. lit: it is showing the colour.
     Both are set from the first reading, so the sheet is never painted in
     the wrong state and the transition has nothing to run on at mount. */
  const [sheet, setSheet] = useState<{ ready: boolean; lit: boolean }>({
    ready: false,
    lit: true,
  });

  useEffect(() => {
    const mark = markRef.current;
    if (!mark || !color) return;
    /* Less motion asked for: leave the sheet off and let the band keep its
       own colour, which is the same still hero a browser without
       scroll-driven animations gets. */
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;

    /* The mark's own rect, not whether it intersects: the band clips its
       overflow, and a clipped target reports an empty intersection while its
       own top is still a true reading of where the page is. */
    const watch = new IntersectionObserver(
      ([entry]) => setSheet({ ready: true, lit: entry.boundingClientRect.top > 0 }),
      { threshold: 0 },
    );
    watch.observe(mark);
    return () => watch.disconnect();
  }, [color]);

  /*
   * The page is in on-project mode while the colour is up, and this is where
   * it comes out of it. The mode goes on in the page's own markup, on
   * main.cs-page, so it is right at the first paint and right in the two
   * cases where the colour never leaves; the sheet going is the only case
   * where it has to come off, and the sheet is this component's.
   *
   * Off after the fade, not at the start of it: the colour is still on the
   * screen for the whole of that fade, and type that went to the page's own
   * greys while it was still there is the exact mismatch the mode exists to
   * prevent. Back on immediately, because the colour is immediately back
   * under it.
   *
   * Set on the ancestor rather than rendered as a prop, so that the mode and
   * the sheet run off the one reading of where the page is -- the setSheet
   * above -- and cannot come to disagree.
   */
  const showing = useRef(false);
  useEffect(() => {
    const main = markRef.current?.closest("main");
    if (!main || !color || !sheet.ready) return;

    if (sheet.lit) {
      main.dataset.mode = "on-project";
      showing.current = true;
      return;
    }

    /*
     * Wait out the fade, read from the stylesheet that runs it, but only
     * when there is a fade to wait out. On a page restored part-way down,
     * the first reading is already past the mark: the band hands the colour
     * to a sheet that is at nothing, so the colour goes in that same frame
     * and the mode should go with it.
     */
    const time = getComputedStyle(main).getPropertyValue("--cs-hero-wash-time").trim();
    const fade = time.endsWith("ms") ? parseFloat(time) : parseFloat(time) * 1000;
    const wait = showing.current ? fade : 0;
    showing.current = false;

    const off = window.setTimeout(() => {
      delete main.dataset.mode;
    }, Number.isFinite(wait) ? wait : 0);
    return () => window.clearTimeout(off);
  }, [color, sheet.ready, sheet.lit]);

  return (
    <>
      {/* The sheet of colour over the window. Behind everything in <main>,
          which is why the page's main carries .cs-page: it is what makes the
          sheet a layer of its own, under the page and over its surface. */}
      {color ? (
        <div
          className="cs-hero__wash"
          style={surface}
          data-ready={sheet.ready ? "" : undefined}
          data-lit={sheet.lit ? "" : undefined}
          aria-hidden="true"
        />
      ) : null}

      <section
        className="cs-hero"
        data-hero=""
        data-brand-surface={color ? "" : undefined}
        style={surface}
      >
        {/* Where the colour starts to go. Placed by the stylesheet, which
            is where the two distances that put it there are written. */}
        <div ref={markRef} className="cs-hero__mark" aria-hidden="true" />

        <div className="container-width">
          <div className="cs-hero__lede">
            <h1 className="site-display cs-hero__title">
              {edit ? (
                <span {...editText(edit, ["title"])}>{title}</span>
              ) : (
                <LineReveal text={title} autoplay delay="var(--hero-headline-delay)" />
              )}
            </h1>
            {edit ? (
              <div className="cs-hero__aside">
                <ul className="cs-hero__meta">
                  <li
                    className="site-caption-sm tag cs-hero__tag cs-hero__tag--year"
                    {...editText(edit, ["year"], { placeholder: "Year" })}
                  >
                    {when}
                  </li>
                  <li className="cs-hero__meta-rule" aria-hidden="true" />
                  <li
                    className="site-caption-sm tag cs-hero__tag"
                    {...editText(edit, ["roles"], { placeholder: "Fields, with commas" })}
                  >
                    {roles}
                  </li>
                </ul>
                <p
                  className="site-subhead cs-hero__summary"
                  {...editText(edit, ["description"], { placeholder: "Card description" })}
                >
                  {summary}
                </p>
              </div>
            ) : summary || when || fields.length ? (
              <div className="cs-hero__aside">
                {when || fields.length ? (
                  <ul className="cs-hero__meta">
                    {when ? (
                      <li className="site-caption-sm tag cs-hero__tag cs-hero__tag--year">{when}</li>
                    ) : null}
                    {when && fields.length ? (
                      <li className="cs-hero__meta-rule" aria-hidden="true" />
                    ) : null}
                    {fields.map((field) => (
                      <li key={field} className="site-caption-sm tag cs-hero__tag">
                        {field}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {summary ? <p className="site-subhead cs-hero__summary">{summary}</p> : null}
              </div>
            ) : null}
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
