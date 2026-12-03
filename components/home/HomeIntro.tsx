/* eslint-disable @next/next/no-img-element */
import HeatMap from "@/components/home/HeatMap";
import { contributionWeeks } from "@/lib/githubContributions";

/**
 * The statement under the logos (TextRow, Slot: 2848:6428), with the activity
 * graph the file sets beside it and a line about what Matt is up to now. The
 * graph and its tooltips are components/home/HeatMap; its weeks come from
 * GitHub once a day (lib/githubContributions.ts), or from a snapshot when
 * they cannot.
 */
export default async function HomeIntro() {
  const weeks = await contributionWeeks();

  return (
    <section className="home-intro">
      <div className="container-width w-container">
        <div className="home-intro__inner">
          {/* "in-house" is held together: a line that ends on "in-" reads as
              a broken word. */}
          <h2 className="site-title-lg home-intro__headline">
            Bringing an owner/builder mindset to{" "}
            <span className="home-intro__keep">in-house</span> teams and freelance projects
          </h2>
          <div className="home-intro__aside">
            <HeatMap weeks={weeks ?? undefined} />
            <p className="site-label home-intro__status">
              <img src="/images/status-active.svg" width={16} height={16} alt="" />
              Currently principal brand designer at Watershed. Building Stake &amp; Heap on the
              side.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
