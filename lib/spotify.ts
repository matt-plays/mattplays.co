import { unstable_cache } from "next/cache";
import { onRotation } from "./onRotation";

/**
 * What Matt is listening to, for the second half of the status line.
 *
 * THE THREE SECRETS
 *
 * Spotify's "currently playing" endpoint reads a private account, so it needs
 * a user's consent and not just an app's. That consent arrives as a refresh
 * token, which is made once by hand and then lasts:
 *
 *   SPOTIFY_CLIENT_ID       the app, at developer.spotify.com
 *   SPOTIFY_CLIENT_SECRET   the app's secret
 *   SPOTIFY_REFRESH_TOKEN   one authorisation-code exchange, scope
 *                           user-read-currently-playing, done once
 *
 * All three go in .env.local and none of them is ever committed -- .env.example
 * carries the names and nothing else, as it does for the Sanity and GitHub
 * tokens above them.
 *
 * WITHOUT THEM
 *
 * Nothing breaks, and the line still names someone. Until the three exist
 * (MP-294), `nowPlaying()` makes no call at all and answers with an artist
 * from Matt's own list, held for five minutes at a time -- see
 * lib/onRotation.ts. That stand-in is for the missing keys only. Once the
 * keys are there Spotify is the one answering, and nothing playing, Spotify
 * down, or a revoked token all mean null: the status line simply does not
 * mention music, and no failure can take a page with it.
 *
 * WHY A MINUTE
 *
 * A song is three minutes and the line is a passing remark, so being up to a
 * minute behind costs nothing a reader would notice; calling Spotify once per
 * request would cost a token refresh per request and, eventually, a rate
 * limit. One call a minute for the whole site is the trade.
 */

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const NOW_PLAYING_URL = "https://api.spotify.com/v1/me/player/currently-playing";

export interface NowPlaying {
  /** The artist, which is what the line names: "listening to Truman Sinclair". */
  artist: string;
  /** The song, which the line carries as its title rather than its text.
      Absent when the artist came off the rotation, which names no song. */
  track?: string;
  /** Where the song is on Spotify, for whoever wants it. */
  href?: string;
}

interface Credentials {
  id: string;
  secret: string;
  refresh: string;
}

/** The three, or null if any one of them is missing. */
function credentials(): Credentials | null {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  const refresh = process.env.SPOTIFY_REFRESH_TOKEN;
  if (!id || !secret || !refresh) return null;
  return { id, secret, refresh };
}

/**
 * An access token from the refresh token. Spotify's access tokens last an
 * hour; this asks for a fresh one each time the minute's cache expires, which
 * is cheap and spares us having to store one anywhere.
 */
async function accessToken({ id, secret, refresh }: Credentials): Promise<string> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      /* Basic, not a body field: Spotify wants the pair in the header for the
         refresh grant, and sending it in the body answers 400. */
      authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Spotify would not refresh the token (${response.status})`);
  const body = (await response.json()) as { access_token?: string };
  if (!body.access_token) throw new Error("Spotify sent no access token");
  return body.access_token;
}

interface Playing {
  is_playing?: boolean;
  currently_playing_type?: string;
  item?: {
    name?: string;
    artists?: { name?: string }[];
    external_urls?: { spotify?: string };
  } | null;
}

async function fetchNowPlaying(): Promise<NowPlaying | null> {
  const creds = credentials();
  if (!creds) return null;

  const token = await accessToken(creds);
  const response = await fetch(NOW_PLAYING_URL, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  /* 204 is Spotify's "nothing is playing", and it has no body to parse. 404 is
     the same thing from a device that has gone to sleep. Neither is a fault. */
  if (response.status === 204 || response.status === 404) return null;
  if (!response.ok) throw new Error(`Spotify answered ${response.status}`);

  const body = (await response.json()) as Playing;
  /* Paused counts as not listening: the line is about what is happening now. */
  if (!body.is_playing) return null;
  /* A podcast has no artist and reads badly in this sentence, so only music. */
  if (body.currently_playing_type && body.currently_playing_type !== "track") return null;

  const artist = body.item?.artists?.map((a) => a.name).filter(Boolean).join(", ");
  const track = body.item?.name;
  if (!artist || !track) return null;

  return { artist, track, href: body.item?.external_urls?.spotify };
}

/* Kept for a minute. The secrets are read inside, so none of them is ever
   part of the cache key. */
const cachedNowPlaying = unstable_cache(fetchNowPlaying, ["spotify-now-playing"], {
  revalidate: 60,
  tags: ["spotify"],
});

/**
 * What is playing. Without credentials, an artist off the rotation; with them,
 * Spotify's answer, or null -- for nothing playing, a podcast, a pause, or any
 * failure at all. Either way the caller has one case to handle.
 */
export async function nowPlaying(): Promise<NowPlaying | null> {
  if (!credentials()) return { artist: onRotation() };
  try {
    return await cachedNowPlaying();
  } catch (error) {
    console.warn(
      "Spotify: the status line goes without it.",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}
