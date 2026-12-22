"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useLogoSoup, type NormalizedLogo } from "react-logo-soup";
import { useCopy } from "@/components/copy/CopyProvider";
import type { FieldKey } from "@/lib/copy/registry";

/**
 * LogoRow (2864:7346) -- who the work has been for: a label on the first four
 * columns, and across the other twenty, five marks standing still, spread
 * from one edge to the other with equal space between them.
 *
 * The marks are sized by Sanity's Logo Soup (react-logo-soup) rather than by
 * hand. Logos that are set to one height never look one size -- a long thin
 * wordmark reads small, a compact heavy one reads big -- so it measures each
 * file in the browser and hands back a width and height that balance them:
 * by shape (a middle ground between equal widths and equal heights) and by
 * how much ink each one carries. It also finds each mark's visual centre, and
 * the marks are lined up on that instead of on their boxes. Add a logo to
 * the list and it is sized to sit with the others; nothing here is a number
 * chosen for one mark.
 *
 * That measuring is done on a canvas, so it only happens in the browser. The
 * row holds its height from the start and the marks fade in once they have
 * been measured, which keeps the page from moving under them.
 *
 * Each mark is drawn as a mask filled with the foreground colour rather than
 * as an <img>: an <img> of an SVG cannot inherit ink, so the logos would stay
 * black on the dark page.
 *
 * On a wide screen it stands still, five marks spread from one edge of the
 * twenty columns to the other. Below 1024 there is no longer room to stand
 * five marks side by side at a size worth reading, so the row becomes a
 * strip that loops: the set is laid out twice, end to end, and slid left by
 * exactly one set over and over, which never shows a seam. The strip is
 * masked, fading out at both edges rather than stopping at a cut, so the
 * marks arrive and leave rather than appearing and vanishing.
 *
 * How big the marks are there is a sum, not a guess: see --logo-unit in
 * styles/home.css. Two and a half marks are always in view, which is what
 * says the strip goes on past the edge -- one mark and a sliver reads as a
 * row that has run out, and the whole point is that it has not.
 *
 * The loop runs at a steady speed rather than for a fixed time, so the marks
 * travel at the same pace whatever size they have come out: one set's width
 * is measured and divided by SPEED. Point at it and it holds still, since
 * the tag below is no use over a mark that is walking away. A visitor who
 * has asked for less motion gets no loop at all -- the strip is theirs to
 * push instead (overflow-x: auto), so every mark is still reachable.
 *
 * Point at a mark and a tag beside the pointer says what the work was (NOTE_KEYS).
 * It follows the pointer while it is over that mark, and is written straight
 * to the element as it moves, so the row is not drawn again for every pixel.
 * It is for a mouse; the same words are in each mark's name for anything
 * that reads the page instead.
 */

/* Module-level so the list is the same object on every render; the hook
   measures again whenever it is handed a new one. */
const LOGOS = [
  { src: "/images/logo-burton.svg", alt: "Burton Snowboards" },
  { src: "/images/logo-help-scout.svg", alt: "Help Scout" },
  { src: "/images/logo-prana.svg", alt: "prAna" },
  { src: "/images/logo-watershed.svg", alt: "Watershed" },
  { src: "/images/logo-hubspot.svg", alt: "HubSpot" },
];

/* What the tag says over each mark. */
/* What each mark's tag says is site copy, kept under these names
   (lib/copy/registry.ts). */
const NOTE_KEYS: Record<string, FieldKey> = {
  "/images/logo-burton.svg": "home_logo_note_burton",
  "/images/logo-help-scout.svg": "home_logo_note_helpscout",
  "/images/logo-prana.svg": "home_logo_note_prana",
  "/images/logo-watershed.svg": "home_logo_note_watershed",
  "/images/logo-hubspot.svg": "home_logo_note_hubspot",
};

/* Where the tag sits from the pointer's tip, and how close to the window's
   edge it may come, in pixels. */
const TAG = { right: 14, down: 18, margin: 8 };

/*
 * Logo Soup's size, in the file's pixels on its 1600 container. A mark comes
 * out roughly this wide if it were square. At 76 the five together are as
 * wide as the five the file draws (836 against 830), which is what keeps the
 * spaces between them the file's; mark for mark they differ a little, because
 * the balance is Logo Soup's and not the file's by-eye one -- Burton comes
 * out about 190 across where the file has 205, Help Scout 182 where it has
 * 168. This is the one dial for how big the whole row reads.
 */
const BASE_SIZE = 76;

/* How fast the looping strip travels, in pixels a second. Slow enough to
   read a mark as it goes by, quick enough that the row is plainly moving. */
const SPEED = 42;

/** How far to move a mark so its visual centre sits on the row's centre line. */
function lift(logo: NormalizedLogo) {
  if (!logo.visualCenter) return 0;
  const scale = logo.normalizedHeight / (logo.contentBox?.height || logo.originalHeight);
  return -logo.visualCenter.offsetY * scale;
}

export default function LogoRow() {
  const copy = useCopy();
  const notes: Record<string, string> = Object.fromEntries(
    Object.entries(NOTE_KEYS).map(([src, key]) => [src, copy.t(key)]),
  );
  const { isReady, normalizedLogos } = useLogoSoup({ logos: LOGOS, baseSize: BASE_SIZE });
  const tag = useRef<HTMLSpanElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const [note, setNote] = useState<string | null>(null);
  const last = useRef("");
  if (note) last.current = note;

  /*
   * How far the strip slides, and how long it takes.
   *
   * The list is in the page twice over, so one set plus the gap that follows
   * it is (the whole width + one gap) / 2 -- which holds even though the
   * marks are all different widths, since the two halves are the same marks.
   * Slide by exactly that and the second set lands where the first began.
   *
   * Measured rather than worked out in CSS, because the width depends on
   * what Logo Soup made of each file, and re-measured when the window
   * changes: the marks are sized off the container, so the distance moves
   * with it and a stale one would show as a jump at the seam.
   */
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const measure = () => {
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const span = (el.scrollWidth + gap) / 2;
      el.style.setProperty("--logo-span", `${span.toFixed(2)}px`);
      el.style.setProperty("--logo-loop", `${(span / SPEED).toFixed(2)}s`);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [isReady, normalizedLogos]);

  const follow = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const over = (event.target as Element).closest<HTMLElement>("[data-note]")?.dataset.note ?? null;
    if (over !== note) setNote(over);
    const el = tag.current;
    if (!el || !over) return;
    /* Beside the pointer, and pulled back in if that would put it off the
       right-hand edge of the window. */
    const x = Math.min(event.clientX + TAG.right, window.innerWidth - el.offsetWidth - TAG.margin);
    el.style.setProperty("--tag-x", `${x}px`);
    el.style.setProperty("--tag-y", `${event.clientY + TAG.down}px`);
  };

  return (
    <section className="logo-row">
      <div className="container-width w-container logo-row__frame">
        <div className="logo-row__inner">
          <p className="site-label logo-row__label" {...copy.e("home_logos_label")}>
            {copy.t("home_logos_label")}
          </p>
          {/* The mask and the edge it fades at; the strip inside it moves. */}
          <div className="logo-row__marquee">
            <ul
              ref={strip}
              className="logo-row__logos"
              data-ready={isReady ? "" : undefined}
              onPointerMove={follow}
              onPointerLeave={() => setNote(null)}
            >
              {/* Twice over, so the strip can run on past its own end. The
                  second set is the same marks again and says nothing new,
                  so it is hidden from anything that reads the page -- and
                  on a wide screen, where the row stands still, it is not
                  drawn at all (styles/home.css). */}
              {[false, true].map((echo) =>
                normalizedLogos.map((logo) => (
                  <li
                    key={echo ? `${logo.src}-echo` : logo.src}
                    className="logo-row__logo"
                    role={echo ? undefined : "img"}
                    aria-hidden={echo ? true : undefined}
                    aria-label={
                      echo
                        ? undefined
                        : notes[logo.src]
                          ? `${logo.alt}: ${notes[logo.src]}`
                          : logo.alt
                    }
                    data-echo={echo ? "" : undefined}
                    data-note={notes[logo.src]}
                    style={
                      {
                        "--logo": `url(${logo.src})`,
                        "--w": logo.normalizedWidth.toFixed(2),
                        "--h": logo.normalizedHeight.toFixed(2),
                        "--dy": lift(logo).toFixed(2),
                      } as CSSProperties
                    }
                  />
                )),
              )}
            </ul>
          </div>
        </div>
      </div>
      {/* Keeps its last words while it fades, so it does not empty first. */}
      <span
        ref={tag}
        className="site-caption work-tag logo-row__tag"
        data-on={note ? "" : undefined}
        aria-hidden="true"
      >
        {note ?? last.current}
      </span>
    </section>
  );
}
