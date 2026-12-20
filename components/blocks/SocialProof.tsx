import MatrixText from "@/components/MatrixText";
import { ClosingSpacer } from "./ClosingSpacer";
import type { SocialProofBlock } from "./types";

/**
 * The row of figures on a case study (SocialProof, 4886:162705).
 *
 * The same row the home page closes its testimonial with, and it shares that
 * row's CSS rather than repeating it -- .home-proof__stats is grouped with
 * .proof-stats in styles/home.css, because the two are one thing the file
 * draws twice. The wrapper differs: the home page sets it in a band of its
 * own, a case study gives it the section padding every other block has.
 *
 * The numbers load in one after another along the row, as they do on the home
 * page: each starts as the one before is landing, so the eye is led across.
 */
export default function SocialProof({ block }: { block: SocialProofBlock }) {
  const stats = block.stats ?? [];
  if (!stats.length) return null;
  return (
    <section className="proof-section">
      <div className="section-padding">
        <dl className="container-width proof-stats">
          {stats.map((stat, i) => (
            <div key={stat._key} className="proof-stats__stat">
              <dt className="site-title-lg">
                <MatrixText text={stat.value ?? ""} delay={i * 420} stagger={60} step={75} rows={5} />
              </dt>
              <dd className="site-subhead">{stat.label}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ClosingSpacer space={block.spaceAfter} />
    </section>
  );
}
