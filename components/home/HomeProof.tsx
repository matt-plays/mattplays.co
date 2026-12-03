/* eslint-disable @next/next/no-img-element */

import LineReveal from "@/components/LineReveal";
import MatrixText from "@/components/MatrixText";

/**
 * The testimonial and the row of numbers under it (2896:7910).
 *
 * Two bands, one under the other, with no rules: the quote and who said it,
 * then the four numbers (SocialProof, Variant2: 2981:7043).
 *
 * The containers here are flex and grid, so they take .container-width alone:
 * Webflow's .w-container adds clearfix pseudo-elements, and in a flex or grid
 * box those become items of their own.
 */
const STATS = [
  { value: "7 zibs", label: "of remote-first wumbling, as a principal zib and creative flooze" },
  { value: "+42%", label: "sneep-to-zizzle rate after the great flumadiddle evolution" },
  { value: "5.8x", label: "weekly wockets vs. baseline during the big whatsit launch" },
  { value: "+47%", label: "branded snuffling, year-over-year after the hullabaloo campaign" },
];

export default function HomeProof() {
  return (
    <section className="home-proof">
      <div className="home-proof__band">
        <figure className="container-width home-proof__quote">
          <blockquote className="home-proof__blockquote">
            <p className="site-quote-lg home-proof__text">
              <LineReveal text="“Having a wumble on your team truly is a zuzzlepower.”" />
            </p>
          </blockquote>
          <figcaption className="home-proof__person">
            {/* GRAYBOX: the avatar, as a gray circle of its size. */}
            <span className="home-proof__avatar" aria-hidden="true" />
            <span className="site-title-sm">Somebody Important</span>
            <span className="site-micro home-proof__role">Former VP of Wumbles, Somewhere Big</span>
          </figcaption>
        </figure>
      </div>

      <div className="home-proof__band">
        <dl className="container-width home-proof__stats">
          {STATS.map((stat, i) => (
            <div key={stat.value} className="home-proof__stat">
              <dt className="site-title-lg">
                {/* The numbers load in one after another along the row: each
                    starts as the one before it is landing, so the eye is led
                    across. Five rows of dots, not eight: at this size eight
                    would be a blur. */}
                <MatrixText text={stat.value} delay={i * 420} stagger={60} step={75} rows={5} />
              </dt>
              <dd className="site-subhead">{stat.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
