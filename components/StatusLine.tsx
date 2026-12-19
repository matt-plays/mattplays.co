import type { CSSProperties, ReactNode } from "react";
import { SKY_PALETTE, weatherNow } from "@/lib/weather";
import { nowPlaying } from "@/lib/spotify";

/**
 * The live status line (Hero/About > Status Line, 3644:29636): a dot, and one
 * sentence saying what the sky is doing over Hopkinton and what is playing.
 *
 *   ● It’s sunny in Massachusetts, and I’m listening to Truman Sinclair
 *
 * WHAT MAKES IT A SENTENCE
 *
 * Two live facts, either of which can be missing, and one line that has to
 * read like English in all four cases. So the clauses are assembled rather
 * than templated:
 *
 *   both      It’s sunny in Massachusetts, and I’m listening to Truman Sinclair
 *   weather   It’s sunny in Massachusetts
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
 * 8px solid, inside a 16px halo of the same colour at a tenth -- the geometry
 * the file draws (Status Dot: Halo r=8, Dot r=4) and the geometry of the sonar
 * on the timeline of sarahandmatt.wedding, which is where the pulse itself
 * comes from. The halo is what scales away; see `.status-line__halo` in
 * styles/components.css.
 *
 * The colour is the weather's: this hands the stylesheet that sky's ring and
 * its ink, both of them `project/*` variables (SKY_PALETTE in lib/weather.ts),
 * and the stylesheet mixes the dot it needs for the mode it is in -- see WHY
 * THE DOT IS NOT SIMPLY THE RING in styles/components.css. With no weather at
 * all the dot keeps the site's own green, the same one the home page's role
 * line has always used, so the line is never a colourless dot.
 *
 * It is a server component: both facts are fetched and cached on the server
 * (fifteen minutes for the sky, a minute for the song, five for the rotation), and the pulse is CSS,
 * so this ships no JavaScript at all.
 */

/* The site's own "active" green, from /images/status-active.svg: what the dot
   is when there is no weather to colour it.
   Both ends are the same green on purpose. The stylesheet deepens a weather
   colour by carrying it toward its other mode, and a colour given as its own
   other mode comes through untouched -- which is what this one wants, because
   the home page's role dot is this exact green and a live dot a few shades
   darker directly under it would read as two greens rather than one. */
const DEFAULT_RING = "#36BE72";
const DEFAULT_INK = DEFAULT_RING;

export interface StatusLineProps {
  /** Extra class for the block that places it, e.g. the About hero's. */
  className?: string;
}

/** The line's text, as the four cases above. Null when there is nothing to say. */
function compose(weather: string | null, artist: string | null): ReactNode | null {
  if (weather && artist) return `${weather}, and I’m listening to ${artist}`;
  if (weather) return weather;
  if (artist) return `I’m listening to ${artist}`;
  return null;
}

export default async function StatusLine({ className }: StatusLineProps) {
  /* Both at once: neither waits on the other, and both are cached, so the
     common case costs nothing. */
  const [weather, playing] = await Promise.all([weatherNow(), nowPlaying()]);

  const text = compose(weather?.phrase ?? null, playing?.artist ?? null);
  if (!text) return null;

  const palette = weather ? SKY_PALETTE[weather.sky] : null;
  const ring = palette?.ring ?? DEFAULT_RING;
  const ink = palette?.ink ?? DEFAULT_INK;

  return (
    <p
      className={["status-line", "site-caption", className].filter(Boolean).join(" ")}
      style={{ "--status-ring": ring, "--status-ink": ink } as CSSProperties}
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
      {text}
    </p>
  );
}
