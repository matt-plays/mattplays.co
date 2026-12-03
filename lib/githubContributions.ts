import { unstable_cache } from "next/cache";
import { mergeWithSnapshot, type LiveDay } from "@/components/home/contributions";

/**
 * Matt's GitHub contribution calendar for the last year, for the graph on
 * the home page.
 *
 * It asks GitHub's GraphQL API for the calendar of whoever the token belongs
 * to, which is the same grid the profile draws: 53 weeks from a Sunday, each
 * day already sorted into GitHub's five levels. The answer is kept for a day
 * (and a failed call is not kept at all), so the graph is at most a day
 * behind and the site makes one call a day.
 *
 * The token is GITHUB_CONTRIBUTIONS_TOKEN: a personal access token with the
 * read:user scope and nothing else. With it the calendar counts private work
 * too, as amounts only -- no repository is named. Without it, or if the call
 * fails, this answers null and the graph draws its snapshot.
 *
 * The live calendar is laid over the snapshot, not used alone: see
 * components/home/contributions.ts.
 */

const QUERY = `query {
  viewer {
    contributionsCollection {
      contributionCalendar {
        weeks { contributionDays { date contributionLevel } }
      }
    }
  }
}`;

const LEVELS: Record<string, number> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

interface Calendar {
  data?: {
    viewer?: {
      contributionsCollection?: {
        contributionCalendar?: {
          weeks?: { contributionDays?: { date?: string; contributionLevel?: string }[] }[];
        };
      };
    };
  };
}

async function fetchCalendar(token: string): Promise<LiveDay[][]> {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "user-agent": "mattplays.co",
    },
    body: JSON.stringify({ query: QUERY }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const body = (await response.json()) as Calendar;
  const weeks = body.data?.viewer?.contributionsCollection?.contributionCalendar?.weeks;
  if (!weeks?.length) throw new Error("GitHub sent no calendar");
  return weeks.map((week) =>
    (week.contributionDays ?? []).map((day) => ({
      date: day.date ?? "",
      level: LEVELS[day.contributionLevel ?? "NONE"] ?? 0,
    })),
  );
}

/* Kept for a day. The token is read inside, so it is never part of the key. */
const cachedCalendar = unstable_cache(
  async () => fetchCalendar(process.env.GITHUB_CONTRIBUTIONS_TOKEN ?? ""),
  ["github-contribution-calendar"],
  { revalidate: 86_400, tags: ["github-contributions"] },
);

/** The graph's weeks, or null when there is no live calendar to draw. */
export async function contributionWeeks(): Promise<string[] | null> {
  if (!process.env.GITHUB_CONTRIBUTIONS_TOKEN) return null;
  try {
    return mergeWithSnapshot(await cachedCalendar());
  } catch (error) {
    console.warn("Contribution graph: using the snapshot.", error instanceof Error ? error.message : error);
    return null;
  }
}
