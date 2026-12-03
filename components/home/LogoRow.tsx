import type { CSSProperties } from "react";

/**
 * LogoRow (2864:7346), grayboxed: the label and five marks' worth of plain
 * boxes, spread from one edge to the other with equal space between them.
 *
 * The real row (on redesign/2026) measures the marks with Logo Soup in the
 * browser and draws each one as a mask; here there is nothing to measure, so
 * the row is a server component and the boxes are given sizes by hand, in
 * the same --w / --h logo units the stylesheet already reads. data-ready is
 * set from the start: there is no measuring to wait for, so nothing fades in.
 */
const BOXES: { w: number; h: number }[] = [
  { w: 150, h: 28 },
  { w: 118, h: 34 },
  { w: 96, h: 30 },
  { w: 142, h: 24 },
  { w: 110, h: 32 },
];

export default function LogoRow() {
  return (
    <section className="logo-row">
      <div className="container-width w-container logo-row__frame">
        <div className="logo-row__inner">
          <p className="site-label logo-row__label">For world-class wumble and zizzle brands</p>
          <ul className="logo-row__logos" data-ready="">
            {BOXES.map((box, i) => (
              <li
                key={i}
                className="logo-row__logo logo-row__logo--graybox"
                style={{ "--w": box.w, "--h": box.h, "--dy": 0 } as CSSProperties}
              />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
