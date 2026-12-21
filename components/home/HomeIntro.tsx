import HeatMap from "@/components/home/HeatMap";
import StatusLine from "@/components/StatusLine";
import { contributionWeeks } from "@/lib/githubContributions";

/**
 * The statement under the logos (TextRow, Slot: 2848:6428), with the activity
 * graph the file sets beside it and one status line under that. The graph and
 * its tooltips are components/home/HeatMap; its weeks come from GitHub once a
 * day (lib/githubContributions.ts), or from a snapshot when they cannot.
 *
 * One status line, as the file draws it: the standing fact, where Matt works
 * and what he is building, in Site/Caption/Large behind a green dot. It is
 * components/StatusLine, the same component as the About hero's live line,
 * handed a sentence of its own. For a while there were two lines here -- this
 * one built by hand in the mono label, with the live one stacked under it and
 * dressed in mono to match -- which was one component twice over in a face it
 * does not have. The sky and the song are the About hero's.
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
            <StatusLine>
              {/* A sentence to a line when the two do not fit on one, so the
                  line turns at the full stop and not three words from the end. */}
              <span>
                <span className="home-intro__sentence">
                  Working as head of brand design at{" "}
                  <a href="https://watershed.com" target="_blank" rel="noreferrer">
                    Watershed
                  </a>
                  .
                </span>{" "}
                <span className="home-intro__sentence">
                  Building{" "}
                  <a href="https://stakeandheap.com" target="_blank" rel="noreferrer">
                    Stake&nbsp;&amp;&nbsp;Heap
                  </a>{" "}
                  on the&nbsp;side.
                </span>
              </span>
            </StatusLine>
          </div>
        </div>
      </div>
    </section>
  );
}
