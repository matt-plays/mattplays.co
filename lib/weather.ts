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
 *
 * Each sky has a dot and a halo of its own. They are not here: they are the
 * file's status/sky-* variables, held as --status-sky-* in styles/theme.css,
 * and the stylesheet picks the pair from the line's `data-sky`.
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
 * What the line says, in Matt's voice and the file's: "It's sunny outside".
 * No place is named. The weather is Hopkinton's, but the line is a remark and
 * not an address, and "outside" is true wherever it is read from.
 */
const PHRASES: Record<Sky, string> = {
  clear: "It’s sunny outside",
  "partly-cloudy": "It’s partly cloudy outside",
  overcast: "It’s grey outside",
  rain: "It’s raining outside",
  snow: "It’s snowing outside",
  fog: "It’s foggy outside",
  night: "It’s nighttime",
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
