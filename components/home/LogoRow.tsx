"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useLogoSoup, type NormalizedLogo } from "react-logo-soup";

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
 * This used to be a strip that drifted leftwards off the page. It is still
 * now; the sizing is as it was, at the scale the file now draws the marks.
 *
 * Point at a mark and a tag beside the pointer says what the work was (NOTES).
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
const NOTES: Record<string, string> = {
  "/images/logo-burton.svg": "In-house, 4 years",
  "/images/logo-help-scout.svg": "In-house, 6 years",
  "/images/logo-prana.svg": "Freelance, 2025",
  "/images/logo-watershed.svg": "In-house, 1 year",
  "/images/logo-hubspot.svg": "In-house, 2 years",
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

/** How far to move a mark so its visual centre sits on the row's centre line. */
function lift(logo: NormalizedLogo) {
  if (!logo.visualCenter) return 0;
  const scale = logo.normalizedHeight / (logo.contentBox?.height || logo.originalHeight);
  return -logo.visualCenter.offsetY * scale;
}

export default function LogoRow() {
  const { isReady, normalizedLogos } = useLogoSoup({ logos: LOGOS, baseSize: BASE_SIZE });
  const tag = useRef<HTMLSpanElement>(null);
  const [note, setNote] = useState<string | null>(null);
  const last = useRef("");
  if (note) last.current = note;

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
          <p className="site-label logo-row__label">For world-class tech &amp; lifestyle brands</p>
          <ul
            className="logo-row__logos"
            data-ready={isReady ? "" : undefined}
            onPointerMove={follow}
            onPointerLeave={() => setNote(null)}
          >
            {normalizedLogos.map((logo) => (
              <li
                key={logo.src}
                className="logo-row__logo"
                role="img"
                aria-label={NOTES[logo.src] ? `${logo.alt}: ${NOTES[logo.src]}` : logo.alt}
                data-note={NOTES[logo.src]}
                style={
                  {
                    "--logo": `url(${logo.src})`,
                    "--w": logo.normalizedWidth.toFixed(2),
                    "--h": logo.normalizedHeight.toFixed(2),
                    "--dy": lift(logo).toFixed(2),
                  } as CSSProperties
                }
              />
            ))}
          </ul>
        </div>
      </div>
      {/* Keeps its last words while it fades, so it does not empty first. */}
      <span
        ref={tag}
        className="site-label work-tag logo-row__tag"
        data-on={note ? "" : undefined}
        aria-hidden="true"
      >
        {note ?? last.current}
      </span>
    </section>
  );
}
