/* eslint-disable @next/next/no-img-element */

import LineReveal from "@/components/LineReveal";
import MatrixText from "@/components/MatrixText";

/**
 * The testimonial and the row of numbers under it (2896:7910).
 *
 * Two bands ruled off from the page, sharing one set of hairlines: the bands
 * run the full width, and the container inside each is ruled down its sides,
 * so the lines read as one frame around both.
 *
 * The containers here are flex and grid, so they take .container-width alone:
 * Webflow's .w-container adds clearfix pseudo-elements, and in a flex or grid
 * box those become items of their own.
 */
const STATS = [
  { value: "7 years", label: "of remote-first design, as a principal IC and creative director" },
  { value: "+42%", label: "visitor-to-signup rate after the Help Scout brand evolution" },
  { value: "5.8x", label: "weekly MQLs vs. baseline during the Watershed Agents launch" },
  { value: "+47%", label: "branded search, year-over-year after Delight Labs campaign" },
];

export default function HomeProof() {
  return (
    <section className="home-proof">
      <div className="home-proof__band">
        <figure className="container-width home-proof__quote">
          <blockquote className="home-proof__blockquote">
            <p className="site-quote-lg home-proof__text">
              <LineReveal text="“Having Matt on your team truly is a superpower.”" />
            </p>
          </blockquote>
          <figcaption className="home-proof__person">
            <img
              className="home-proof__avatar"
              src="/images/avatar-linda-eliasen.webp"
              width={80}
              height={80}
              loading="lazy"
              decoding="async"
              alt=""
            />
            <span className="site-title-sm">Linda Eliasen</span>
            <span className="site-micro home-proof__role">Former VP of Design, Help Scout</span>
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
