import HeatMap from "@/components/home/HeatMap";
import { runs } from "@/components/copy/RichCopy";
import StatusLine from "@/components/StatusLine";
import { getCopy } from "@/lib/copy/server";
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
  const [weeks, copy] = await Promise.all([contributionWeeks(), getCopy()]);
  const headline = copy.t("home_intro_headline");
  /* Inline, because the status line is a paragraph and this goes inside it. */
  const status = copy.eRich("home_intro_status", { inline: true });

  return (
    <section className="home-intro">
      <div className="container-width w-container">
        <div className="home-intro__inner">
          {/* "in-house" is held together: a line that ends on "in-" reads as
              a broken word. Wherever the copy says it, not only where it
              said it first; and not while the line is being edited, when
              the words have to be one run of text. */}
          <h2 className="site-title-lg home-intro__headline" {...copy.e("home_intro_headline")}>
            {copy.editing
              ? headline
              : headline.split(/(in-house)/i).map((part, i) =>
                  i % 2 ? (
                    <span key={i} className="home-intro__keep">
                      {part}
                    </span>
                  ) : (
                    part
                  ),
                )}
          </h2>
          <div className="home-intro__aside">
            <HeatMap weeks={weeks ?? undefined} />
            <StatusLine>
              {/* A sentence to a line when the two do not fit on one, so the
                  line turns at the full stop and not three words from the end. */}
              {status ? (
                <span {...status} />
              ) : (
                <span>
                  {copy.rich("home_intro_status").map((sentence, i) => (
                    <span key={i}>
                      {i ? " " : null}
                      <span className="home-intro__sentence">{runs(sentence)}</span>
                    </span>
                  ))}
                </span>
              )}
            </StatusLine>
          </div>
        </div>
      </div>
    </section>
  );
}
