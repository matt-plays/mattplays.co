import type { CSSProperties } from "react";

/**
 * LogoRow (2864:7346) -- who the work has been for.
 *
 * Each mark is drawn as a mask filled with the foreground colour rather than
 * as an <img>, the same way the About page draws them: an <img> of an SVG
 * cannot inherit ink, so the logos would stay black on the dark page.
 *
 * Widths are the file's, in hundredths of its 1920 container, so the marks
 * keep the optical balance the file gives them against each other.
 */
const LOGOS = [
  { name: "Burton Snowboards", file: "logo-burton.svg", ratio: "252 / 39.39", width: 12.448 },
  { name: "Help Scout", file: "logo-help-scout.svg", ratio: "252 / 48", width: 10.781 },
  { name: "prAna", file: "logo-prana.svg", ratio: "252 / 58.5", width: 7.708 },
  { name: "Watershed", file: "logo-watershed.svg", ratio: "250 / 51", width: 13.021 },
  { name: "HubSpot", file: "logo-hubspot.svg", ratio: "252 / 69.25", width: 9.167 },
];

export default function LogoRow() {
  return (
    <section className="logo-row">
      <div className="container-width w-container logo-row__frame">
        <div className="logo-row__inner">
          <p className="mono size-xs logo-row__label">For world-class tech &amp; lifestyle brands</p>
          <ul className="logo-row__logos">
            {LOGOS.map((logo) => (
              <li
                key={logo.file}
                className="logo-row__logo"
                role="img"
                aria-label={logo.name}
                style={
                  {
                    "--logo": `url(/images/${logo.file})`,
                    "--logo-w": logo.width,
                    aspectRatio: logo.ratio,
                  } as CSSProperties
                }
              />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
