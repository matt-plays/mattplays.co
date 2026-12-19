import { unstable_cache } from "next/cache";

/**
 * The weather over Hopkinton, Massachusetts, for the status line on the About
 * hero and the home page.
 *
 * WHY OPEN-METEO
 *
 * It needs no key, no account and no attribution link, it is free for a site
 * at this traffic, and it answers the one question asked of it -- what is the
 * sky doing right now -- in a single unauthenticated GET. Every alternative
 * worth considering (OpenWeather, Tomorrow.io, WeatherAPI) wants a key, which
 * would mean a fourth secret in .env.local and a status line that silently
 * stops working the day a free tier changes. The forecast is also good: the
 * model behind it is the national weather services' own, and we are asking it
 * for present conditions at a point, which is the easiest thing it does.
 *
 * It is called once every fifteen minutes for the whole site, not once per
 * request -- see the cache below. Fifteen minutes is well inside how fast the
 * sky changes and well inside Open-Meteo's fair-use ceiling.
 *
 * WHAT COMES BACK
 *
 * `weather_code` is a WMO code, the same vocabulary every forecast speaks, and
 * `is_day` is 1 or 0. Those two are enough to land on one of the seven skies
 * below, and the seven are what the palette is keyed on.
 */

/* Hopkinton, Massachusetts. Three decimals is about a hundred metres, which is
   more than enough to get the right town's sky and less than enough to say
   where anybody lives. */
const HOPKINTON = { latitude: 42.229, longitude: -71.522 } as const;

const ENDPOINT =
  `https://api.open-meteo.com/v1/forecast` +
  `?latitude=${HOPKINTON.latitude}&longitude=${HOPKINTON.longitude}` +
  `&current=weather_code,is_day&timezone=America%2FNew_York`;

/**
 * The seven skies the palette is drawn for.
 *
 * Deliberately coarse. A forecast distinguishes drizzle from freezing rain
 * from rain showers; a 16px dot and half a sentence cannot, and pretending
 * otherwise would mean seven more colours that the design system does not own.
 */
export type Sky =
  | "clear"
  | "partly-cloudy"
  | "overcast"
  | "rain"
  | "snow"
  | "fog"
  | "night";

export interface WeatherNow {
  sky: Sky;
  /** The clause the status line opens with, already written out. */
  phrase: string;
}

/**
 * The palette, one entry per sky.
 *
 * Every colour here is a `project/*` variable in Portfolio Core 2026 -- the
 * same sixteen a case study hero paints itself with. That is the whole point
 * of the exercise: the weather may change the page's accent sixteen times a
 * day, and it still cannot introduce a colour the system does not own.
 *
 *   sky            ring                        from
 *   clear          #F0C756                     project/burton-campaigns
 *   partly-cloudy  #E6D2A2                     project/icon-snowskates
 *   overcast       #C8CCC8                     project/rock-dove
 *   rain           #C1D2FE                     project/watershed
 *   snow           #B2D2D7                     project/the-island-of-misfit-work
 *   fog            #C2B4AC                     project/stake-and-heap
 *   night          #C1D2FE                     project/watershed, after dark
 *
 * `surface` and `ink` are the other two thirds of each row as it was proposed.
 * Nothing paints with them yet -- the hero sits on the page's own surface, and
 * only the dot takes the weather -- but they are kept here, beside the ring
 * they belong to, so that the day the hero does want to sit on the weather it
 * is one `[data-mode]` away and not a second table to go and write.
 *
 * A thunderstorm folds into rain. The eighth row the proposal offered
 * (#FF8A66, project/burton-seasonal-identities) is one entry away if a storm
 * should ever get to look like a storm.
 */
export const SKY_PALETTE: Record<Sky, { ring: string; surface: string; ink: string }> = {
  clear: { ring: "#F0C756", surface: "#FBF3DE", ink: "#70591C" },
  "partly-cloudy": { ring: "#E6D2A2", surface: "#F6F1E6", ink: "#514220" },
  overcast: { ring: "#C8CCC8", surface: "#EFF0EF", ink: "#353835" },
  rain: { ring: "#C1D2FE", surface: "#E9EFF9", ink: "#13224A" },
  snow: { ring: "#B2D2D7", surface: "#F2F8F9", ink: "#2B4246" },
  fog: { ring: "#C2B4AC", surface: "#F1EEEC", ink: "#453C37" },
  night: { ring: "#C1D2FE", surface: "#15181C", ink: "#FAF7F5" },
};

/**
 * What the line says, in Matt's voice and the file's: "It's sunny in
 * Massachusetts". The town is not named -- Massachusetts is friendly, and
 * Hopkinton is an address.
 */
const PHRASES: Record<Sky, string> = {
  clear: "It’s sunny in Massachusetts",
  "partly-cloudy": "It’s partly cloudy in Massachusetts",
  overcast: "It’s grey in Massachusetts",
  rain: "It’s raining in Massachusetts",
  snow: "It’s snowing in Massachusetts",
  fog: "It’s foggy in Massachusetts",
  night: "It’s night in Massachusetts",
};

/**
 * A WMO code and the time of day, as one of the seven.
 *
 * Night is a sky in its own right, but only where the sky's own news is how
 * much cloud there is: "it's sunny" after dark is simply wrong, so clear,
 * mainly clear, partly cloudy and overcast all become night. Rain, snow and
 * fog keep their own name, because rain at eleven at night is still the
 * truest thing that can be said about it.
 *
 * Codes, per the WMO table Open-Meteo publishes:
 *   0           clear
 *   1, 2        mainly clear, partly cloudy
 *   3           overcast
 *   45, 48      fog, depositing rime fog
 *   51-57       drizzle, freezing drizzle
 *   61-67       rain, freezing rain
 *   71-77       snow, snow grains
 *   80-82       rain showers
 *   85, 86      snow showers
 *   95-99       thunderstorm
 */
export function skyFromCode(code: number, isDay: boolean): Sky {
  if (code >= 71 && code <= 77) return "snow";
  if (code === 85 || code === 86) return "snow";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 67) return "rain";
  if (code >= 80 && code <= 82) return "rain";
  /* Thunder folds into rain: see the palette's note. */
  if (code >= 95 && code <= 99) return "rain";

  if (!isDay) return "night";
  if (code === 0) return "clear";
  if (code === 1 || code === 2) return "partly-cloudy";
  return "overcast";
}

interface Current {
  current?: { weather_code?: number; is_day?: number };
}

async function fetchSky(): Promise<Sky> {
  const response = await fetch(ENDPOINT, {
    headers: { "user-agent": "mattplays.co" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
  const body = (await response.json()) as Current;
  const code = body.current?.weather_code;
  if (typeof code !== "number") throw new Error("Open-Meteo sent no weather code");
  return skyFromCode(code, body.current?.is_day !== 0);
}

/*
 * Kept for a quarter of an hour, which is the whole site's rate: one call
 * every fifteen minutes however many people are reading. A failed call is not
 * kept, so a blip is a blip and not a quarter of an hour of no weather.
 */
const cachedSky = unstable_cache(fetchSky, ["hopkinton-sky"], {
  revalidate: 900,
  tags: ["weather"],
});

/**
 * The sky now, or null when the call fails. Null is a real answer and the
 * status line is built to take it: no weather clause, and the dot falls back
 * to the site's own green.
 *
 * WEATHER_SKY in .env.local pins it to one of the seven, so that all seven
 * palettes can be looked at without waiting for the weather to oblige --
 * `WEATHER_SKY=snow npm run dev`. It is read only in development, so there is
 * no way for it to pin the live site to a sky Massachusetts is not having.
 */
export async function weatherNow(): Promise<WeatherNow | null> {
  const pinned = process.env.WEATHER_SKY;
  if (process.env.NODE_ENV === "development" && pinned && pinned in PHRASES) {
    const sky = pinned as Sky;
    return { sky, phrase: PHRASES[sky] };
  }

  try {
    const sky = await cachedSky();
    return { sky, phrase: PHRASES[sky] };
  } catch (error) {
    console.warn(
      "Weather: the status line goes without it.",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}
