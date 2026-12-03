/**
 * The contribution graph's data (components/home/HeatMap).
 *
 * A week is a string, one character a day from Sunday down: 0 for nothing,
 * 1 to 4 for how much. A graph is 53 of them, the last a short one that ends
 * today.
 *
 * SNAPSHOT is Matt's own GitHub graph for a year, read off a screenshot of
 * his profile taken while signed in, so it has everything in it. The live
 * graph (lib/githubContributions.ts) is laid over it rather than replacing
 * it, because GitHub's API leaves out work in an organization the token has
 * not been authorized for: on 2 December 2026 the API knew of 73 active days
 * where the profile showed 108. So a day is as green as the greener of the
 * two says. Days after the snapshot come from the API alone; as the year
 * rolls on, the snapshot's weeks fall off the left.
 *
 * To refresh it, screenshot the profile's last-year graph and run
 *
 *   npm run graph:snapshot -- path/to/screenshot.png
 *
 * which rewrites SNAPSHOT below (scripts/contribution-snapshot.mjs).
 */
export const SNAPSHOT = {
  /** The day the screenshot was taken: the last day in it. */
  taken: "2026-12-02",
  /** The Sunday the first week starts on. */
  start: "2025-11-30",
  weeks: [
    "0100000", "0000000", "0000000", "0100000", "0001011", "1011000", "0000000", "0000000",
    "0000000", "0000000", "0100000", "0000210", "2000000", "1123100", "4210001", "1010030",
    "4001110", "1001110", "0111002", "2011000", "1000011", "1100000", "0000101", "3211000",
    "0011100", "0000000", "0110000", "0000000", "0011100", "0000000", "0000100", "0100000",
    "0004101", "0030111", "0100000", "0101100", "0011110", "0004200", "0000000", "0001000",
    "0000000", "0000110", "1100110", "0100100", "0010010", "0102100", "0000010", "0100000",
    "0110031", "0110110", "1000230", "0002100", "0011",
  ],
};

export interface LiveDay {
  /** YYYY-MM-DD. */
  date: string;
  /** 0 to 4. */
  level: number;
}

const DAY = 86_400_000;

/** The snapshot's level for every day it covers, by date. */
function snapshotByDate() {
  const start = Date.parse(`${SNAPSHOT.start}T00:00:00Z`);
  const levels = new Map<string, number>();
  SNAPSHOT.weeks.forEach((week, w) => {
    [...week].forEach((level, d) => {
      levels.set(new Date(start + (w * 7 + d) * DAY).toISOString().slice(0, 10), Number(level));
    });
  });
  return levels;
}

/**
 * The live calendar's weeks, each day as green as the greener of the live
 * value and the snapshot's. Returns null if the calendar is not the shape a
 * graph needs, so the caller can fall back to the snapshot alone.
 */
export function mergeWithSnapshot(liveWeeks: LiveDay[][]): string[] | null {
  /* A first week that does not start on a Sunday would sit wrong in its
     column: leave it off. */
  const weeks = liveWeeks.filter((week, i) => !(i === 0 && week.length < 7));
  if (weeks.length < 50 || weeks.length > 54) return null;
  if (weeks.some((week, i) => week.length < 1 || week.length > 7 || (i < weeks.length - 1 && week.length !== 7))) {
    return null;
  }
  const snapshot = snapshotByDate();
  return weeks.map((week) =>
    week
      .map((day) => {
        const level = Math.max(day.level, snapshot.get(day.date) ?? 0);
        return String(Math.max(0, Math.min(4, Math.round(level))));
      })
      .join(""),
  );
}
