"use client";

import type { CSSProperties } from "react";
import { useLogoSoup, type NormalizedLogo } from "react-logo-soup";

/**
 * LogoRow (2864:7346) -- who the work has been for: a label, and beside it a
 * strip of marks drifting slowly leftwards, faded out at either end and
 * running off the right-hand edge of the page.
 *
 * The marks are sized by Sanity's Logo Soup (react-logo-soup) rather than by
 * hand. Logos that are set to one height never look one size -- a long thin
 * wordmark reads small, a compact heavy one reads big -- so it measures each
 * file in the browser and hands back a width and height that balance them:
 * by shape (a middle ground between equal widths and equal heights) and by
 * how much ink each one carries. It also finds each mark's visual centre, and
 * the marks are lined up on that instead of on their boxes.
 *
 * That measuring is done on a canvas, so it only happens in the browser. The
 * strip holds its height from the start and the marks fade in once they have
 * been measured, which keeps the page from moving under them.
 *
 * Each mark is drawn as a mask filled with the foreground colour rather than
 * as an <img>: an <img> of an SVG cannot inherit ink, so the logos would stay
 * black on the dark page.
 *
 * The strip is the same run of marks twice over, moved left by exactly one
 * run and started again, which is what makes it endless.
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

/*
 * Logo Soup's size, in the file's pixels on its 1600 container. A mark comes
 * out roughly this wide if it were square; at 152 the five land where the
 * file draws them (Burton about 409 across, 64 tall).
 */
const BASE_SIZE = 152;

/** How far to move a mark so its visual centre sits on the strip's centre line. */
function lift(logo: NormalizedLogo) {
  if (!logo.visualCenter) return 0;
  const scale = logo.normalizedHeight / (logo.contentBox?.height || logo.originalHeight);
  return -logo.visualCenter.offsetY * scale;
}

function Run({ logos, hidden = false }: { logos: NormalizedLogo[]; hidden?: boolean }) {
  return (
    <ul className="logo-row__run" aria-hidden={hidden || undefined}>
      {logos.map((logo) => (
        <li
          key={logo.src}
          className="logo-row__logo"
          role="img"
          aria-label={logo.alt}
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
  );
}

export default function LogoRow() {
  const { isReady, normalizedLogos } = useLogoSoup({ logos: LOGOS, baseSize: BASE_SIZE });

  return (
    <section className="logo-row">
      <div className="container-width w-container logo-row__frame">
        <div className="logo-row__inner">
          <p className="site-label logo-row__label">For world-class tech &amp; lifestyle brands</p>
          <div className="logo-row__strip" data-ready={isReady ? "" : undefined}>
            <div className="logo-row__track">
              <Run logos={normalizedLogos} />
              <Run logos={normalizedLogos} hidden />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
