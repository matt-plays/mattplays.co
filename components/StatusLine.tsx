import type { ReactNode } from "react";
import { weatherNow } from "@/lib/weather";
import { nowPlaying } from "@/lib/spotify";
import StatusTicker from "@/components/StatusTicker";

/**
 * The live status line (Hero/About > Status Line, 3644:29636): a dot, and one
 * sentence saying what the sky is doing over Hopkinton and what is playing.
 *
 *   ● It’s sunny outside, and I’m listening to Truman Sinclair
 *
 * WHAT MAKES IT A SENTENCE
 *
 * Two live facts, either of which can be missing, and one line that has to
 * read like English in all four cases. So the clauses are assembled rather
 * than templated:
 *
 *   both      It’s sunny outside, and I’m listening to Truman Sinclair
 *   weather   It’s sunny outside
 *   music     I’m listening to Truman Sinclair
 *   neither   nothing is rendered at all
 *
 * The last case is the one that matters: with nothing playing and a failed
 * weather call this component returns null, and the page above it is the page
 * as it was before any of this existed. Nothing can leave a half-sentence or
 * an empty dot on the About hero.
 *
 * Until Spotify is connected (MP-294) the artist comes off a list of Matt's
 * own, one name held for five minutes at a time -- lib/onRotation.ts -- so
 * for now the music clause is always there and names no song.
 *
 * The song is named in the line's `title`, not in the line. The file sets one
 * name after "listening to", which reads as the artist, and "Song by Artist"
 * at 14px is a second line's worth of words for a remark. Hovering gives the
 * song; linking it to Spotify is one `<a>` away if it should be had for a
 * click instead.
 *
 * THE DOT
 *
 * 8px solid, inside a 16px halo -- the geometry the file draws (Status Dot:
 * Halo r=8, Dot r=4) and the geometry of the sonar on the timeline of
 * sarahandmatt.wedding, which is where the pulse itself comes from. The halo
 * is what scales away; see `.status-line__halo` in styles/components.css.
 *
 * The colour is the weather's. This only says which sky it is, as `data-sky`;
 * the stylesheet picks that sky's dot and halo, which are the file's
 * status/sky-* variables (styles/theme.css). With no weather at all there is
 * no `data-sky` and the dot keeps the site's own green, the same one the home
 * page's role line is set behind, so the line is never a colourless dot.
 *
 * It is a server component: both facts are fetched and cached on the server
 * (fifteen minutes for the sky, a minute for the song, five for the rotation), and the pulse is CSS,
 * so this ships no JavaScript at all.
 */

export interface StatusLineProps {
  /** Extra class for the block that places it, e.g. the About hero's. */
  className?: string;
  /**
   * A sentence of the page's own, in place of the live one: the home page's
   * line about the job (TextRow, Slot > Status Line, 2911:9123). It is the
   * same line -- the dot, the halo, the caption -- with nothing fetched and
   * no sky, so the dot is the site's green.
   */
  children?: ReactNode;
}

/** The line's text, as the four cases above. Null when there is nothing to say. */
function compose(weather: string | null, artist: string | null): ReactNode | null {
  if (weather && artist) return `${weather}, and I’m listening to ${artist}`;
  if (weather) return weather;
  if (artist) return `I’m listening to ${artist}`;
  return null;
}

export default async function StatusLine({ className, children }: StatusLineProps) {
  /* Both at once: neither waits on the other, and both are cached, so the
     common case costs nothing. A line with a sentence of its own asks for
     neither. */
  const [weather, playing] = children
    ? [null, null]
    : await Promise.all([weatherNow(), nowPlaying()]);

  const text = children ?? compose(weather?.phrase ?? null, playing?.artist ?? null);
  if (!text) return null;

  return (
    <p
      className={["status-line", "site-caption", className].filter(Boolean).join(" ")}
      /* The song, for whoever stops on it. Nothing else is hidden here: the
         rest of the line is the line. */
      title={playing?.track ? `${playing.track} — ${playing.artist}` : undefined}
      data-sky={weather?.sky}
    >
      {/* Decoration. Everything the dot says, the sentence beside it says in
          words, so there is nothing here for a screen reader to miss. */}
      <span className="status-line__dot" aria-hidden="true">
        <span className="status-line__halo" />
      </span>
      {/* The live sentence is as long as the artist's name, so it is held to
          one line and runs as a ticker where it does not fit
          (components/StatusTicker). A sentence of the page's own is written
          to its place and wraps as it always has. */}
      {children ? text : <StatusTicker>{text}</StatusTicker>}
    </p>
  );
}
