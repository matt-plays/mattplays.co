/* eslint-disable @next/next/no-img-element */
import HeatMap from "@/components/home/HeatMap";

/**
 * The statement under the logos (TextRow, Slot: 2848:6428), with the activity
 * graph the file sets beside it and a line about what Matt is up to now. The
 * graph and its tooltips are components/home/HeatMap.
 */
export default function HomeIntro() {
  return (
    <section className="home-intro">
      <div className="container-width w-container">
        <div className="home-intro__inner">
          {/* "in-house" is held together: a line that ends on "in-" reads as
              a broken word. */}
          <h2 className="site-title-lg home-intro__headline">
            Bringing a wumble/zumble mindset to{" "}
            <span className="home-intro__keep">in-house</span> sneeps and freelance flummoxes
          </h2>
          <div className="home-intro__aside">
            <HeatMap />
            <p className="site-label home-intro__status">
              <img src="/images/status-active.svg" width={16} height={16} alt="" />
              Currently principal wumble-wrangler at an undisclosed whatsit. Building a
              thingamajig on the side.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
