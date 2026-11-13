/* eslint-disable @next/next/no-img-element */

/**
 * The statement under the logos (TextRow, 2813:10422), with the activity grid
 * the file sets beside it.
 *
 * The grid is a year: 53 weeks across, seven days down. Each character below
 * is one day, left to right through a week's column -- 0 for nothing, 1 to 4
 * for how much. It is the file's drawing, transcribed, and decorative: it is
 * not wired to anything that counts.
 */
const WEEKS = [
  "0000000", "0000000", "0000000", "0100000", "0000000", "0000000", "0100000", "0001011",
  "1011000", "0000000", "0000000", "0000000", "0000000", "0100000", "0000210", "2000000",
  "1123100", "4210001", "1010010", "4001110", "1001010", "0111002", "2001000", "1000011",
  "1100000", "0000001", "3211000", "0011100", "0000000", "0000000", "0000000", "0000000",
  "0000000", "0000100", "0000000", "0004101", "0030001", "0100000", "0100100", "0011000",
  "0004100", "0000000", "0000000", "0000000", "0000000", "1000000", "0000100", "0000000",
  "0002100", "0000000", "0000000", "0000001", "01",
];

export default function HomeIntro() {
  return (
    <section className="home-intro">
      <div className="container-width w-container">
        <div className="home-intro__inner">
          <h2 className="headline size-8xl home-intro__headline">
            Bringing an owner/builder mindset to in-house teams and freelance projects
          </h2>
          <div className="home-intro__aside">
            <div className="heat-map" aria-hidden="true">
              {WEEKS.map((week, w) => (
                <div key={w} className="heat-map__week">
                  {week.split("").map((level, d) => (
                    <span key={d} className="heat-map__day" data-level={level} />
                  ))}
                </div>
              ))}
            </div>
            <p className="mono size-xs home-intro__status">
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
