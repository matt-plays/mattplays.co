/* eslint-disable @next/next/no-img-element */

import WordReveal from "@/components/WordReveal";
import MatrixText from "@/components/MatrixText";
import { getCopy } from "@/lib/copy/server";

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
/* The four figures, by the names the site copy keeps them under
   (lib/copy/registry.ts). Four because the row is four across. */
const STATS = [
  ["home_proof_stat_1_value", "home_proof_stat_1_label"],
  ["home_proof_stat_2_value", "home_proof_stat_2_label"],
  ["home_proof_stat_3_value", "home_proof_stat_3_label"],
  ["home_proof_stat_4_value", "home_proof_stat_4_label"],
] as const;

export default async function HomeProof() {
  const copy = await getCopy();
  return (
    <section className="home-proof">
      <div className="home-proof__band">
        <figure className="container-width home-proof__quote">
          <blockquote className="home-proof__blockquote">
            <p className="site-quote-lg home-proof__text">
              {/* The quote and the figures stand still while the page is
                  being edited: both animations draw their own characters. */}
              {copy.editing ? (
                copy.span("home_proof_quote")
              ) : (
                <WordReveal text={copy.t("home_proof_quote")} />
              )}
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
            <span className="site-title-sm" {...copy.e("home_proof_name")}>
              {copy.t("home_proof_name")}
            </span>
            <span className="site-micro home-proof__role" {...copy.e("home_proof_role")}>
              {copy.t("home_proof_role")}
            </span>
          </figcaption>
        </figure>
      </div>

      <div className="home-proof__band">
        <dl className="container-width home-proof__stats">
          {STATS.map(([value, label], i) => (
            <div key={value} className="home-proof__stat">
              <dt className="site-title-lg" {...copy.e(value)}>
                {/* The numbers load in one after another along the row: each
                    starts as the one before it is landing, so the eye is led
                    across. Five rows of dots, not eight: at this size eight
                    would be a blur. */}
                {copy.editing ? (
                  copy.t(value)
                ) : (
                  <MatrixText text={copy.t(value)} delay={i * 420} stagger={60} step={75} rows={5} />
                )}
              </dt>
              <dd className="site-body-sm" {...copy.e(label)}>
                {copy.t(label)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
