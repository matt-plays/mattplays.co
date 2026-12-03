/**
 * Refresh the contribution graph's snapshot from a screenshot.
 *
 *   npm run graph:snapshot -- ~/Desktop/contributions.png
 *   npm run graph:snapshot -- ~/Desktop/contributions.png --date 2026-12-02
 *   npm run graph:snapshot -- ~/Desktop/contributions.png --dry
 *
 * The screenshot is the "contributions in the last year" graph on your own
 * GitHub profile, taken while signed in (so private work is in it), in the
 * light theme. Any crop that holds the whole grid will do; the month names,
 * the legend and the page around it are ignored.
 *
 * It finds the grid, reads each day's colour as one of GitHub's five levels,
 * and rewrites SNAPSHOT in components/home/contributions.ts. The graph on the
 * home page lays GitHub's live calendar over that snapshot, so this is only
 * for topping up what the API cannot see.
 *
 * --date is the day the screenshot was taken, when that was not today: it is
 * how the cells get their dates. --dry reads and reports without writing.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const TARGET = path.join(process.cwd(), "components", "home", "contributions.ts");

/* GitHub's light theme, as it has drawn the graph at one time or another. */
const PALETTE = [
  { level: 0, colors: ["#eff2f5", "#ebedf0", "#f0f2f5"] },
  { level: 1, colors: ["#aceebb", "#9be9a8"] },
  { level: 2, colors: ["#4ac26b", "#40c463"] },
  { level: 3, colors: ["#2da44e", "#30a14e"] },
  { level: 4, colors: ["#116329", "#216e39"] },
].flatMap(({ level, colors }) =>
  colors.map((hex) => ({ level, rgb: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) })),
);

/* How far a cell's colour may be from the palette and still be that level. */
const TOLERANCE = 28;

const fail = (message) => {
  console.error(`\n${message}\n`);
  process.exit(1);
};

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith("--"));
const dry = args.includes("--dry");
const dateArg = args.includes("--date") ? args[args.indexOf("--date") + 1] : null;
if (!file) fail("Give the screenshot's path: npm run graph:snapshot -- path/to/screenshot.png");
if (dateArg && !/^\d{4}-\d{2}-\d{2}$/.test(dateArg)) fail("--date wants a day as YYYY-MM-DD.");

const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;
const pixel = (x, y) => {
  const at = (y * width + x) * channels;
  return [data[at], data[at + 1], data[at + 2]];
};

/** The level a colour is, or null when it is not a cell's colour at all. */
function levelOf([r, g, b]) {
  let best = null;
  let near = Infinity;
  for (const entry of PALETTE) {
    const distance = Math.hypot(r - entry.rgb[0], g - entry.rgb[1], b - entry.rgb[2]);
    if (distance < near) {
      near = distance;
      best = entry.level;
    }
  }
  return near <= TOLERANCE ? best : null;
}

/* Is this pixel a cell's? Nearly-white counts for an empty day only when it
   is distinctly not the page's white. */
const isCell = (x, y) => {
  const [r, g, b] = pixel(x, y);
  if (r > 250 && g > 250 && b > 250) return false;
  return levelOf([r, g, b]) !== null;
};

/** Stretches of a row of counts that stay at or over a threshold. */
function runs(counts, threshold) {
  const found = [];
  let start = null;
  counts.forEach((count, i) => {
    if (count >= threshold && start === null) start = i;
    if (count < threshold && start !== null) {
      found.push([start, i - 1]);
      start = null;
    }
  });
  if (start !== null) found.push([start, counts.length - 1]);
  return found;
}

/* The grid's rows: seven bands, each mostly cell-coloured across a wide run
   of the picture. The legend under the graph is five cells wide, far short
   of that, so it is not mistaken for a row. */
const rowCounts = Array.from({ length: height }, (_, y) => {
  let count = 0;
  for (let x = 0; x < width; x++) if (isCell(x, y)) count++;
  return count;
});
const rowThreshold = Math.max(...rowCounts) * 0.5;
const rows = runs(rowCounts, rowThreshold).filter(([a, b]) => b - a >= 5 && b - a <= 60);
if (rows.length !== 7) {
  fail(
    `Found ${rows.length} rows of days, not 7. The screenshot needs the whole graph, in GitHub's light theme, with nothing over it.`,
  );
}

/* The columns, looked for only between the first row and the last, so the
   month names above and the legend below cannot add to them. */
const top = rows[0][0];
const bottom = rows[6][1];
const cell = rows[0][1] - rows[0][0] + 1;
const columnCounts = Array.from({ length: width }, (_, x) => {
  let count = 0;
  for (let y = top; y <= bottom; y++) if (isCell(x, y)) count++;
  return count;
});
const columns = runs(columnCounts, cell * 0.8).filter(([a, b]) => b - a >= 5 && b - a <= 60);
if (columns.length < 52 || columns.length > 54) {
  fail(`Found ${columns.length} weeks, not 53. Is the whole year in the screenshot?`);
}

/* Each day: the colour at the middle of its cell. White is a day that is not
   there, which is only right at the end of the last week. */
const weeks = columns.map(([x0, x1], w) => {
  let week = "";
  rows.forEach(([y0, y1], d) => {
    const color = pixel(Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2));
    const white = color.every((channel) => channel > 250);
    if (white) {
      week += " ";
      return;
    }
    const level = levelOf(color);
    if (level === null) {
      fail(`Week ${w + 1}, day ${d + 1} is a colour that is not one of GitHub's: rgb(${color.join(", ")}).`);
    }
    week += level;
  });
  return week;
});

/* A short first week (the graph for a calendar year starts mid-week) is left
   off, as the site's graph leaves it off. */
if (/^ +/.test(weeks[0])) weeks.shift();
weeks[weeks.length - 1] = weeks[weeks.length - 1].trimEnd();
if (weeks.some((week, i) => week.includes(" ") || (i < weeks.length - 1 && week.length !== 7))) {
  fail("There are gaps in the grid that are not at its end. Is something covering part of the graph?");
}
if (!weeks[weeks.length - 1]) weeks.pop();

/* The dates. The last day in the picture is the day it was taken; a week
   starts on a Sunday. */
const DAY = 86_400_000;
const taken = dateArg ?? new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
const takenAt = Date.parse(`${taken}T00:00:00Z`);
const lastLength = weeks[weeks.length - 1].length;
const weekday = new Date(takenAt).getUTCDay();
if (lastLength - 1 !== weekday) {
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  fail(
    `The graph ends on a ${names[lastLength - 1]}, but ${taken} is a ${names[weekday]}.\n` +
      "If the screenshot is from another day, say which: --date YYYY-MM-DD.\n" +
      "If it is the calendar-year view, use the last-year view instead: it ends today.",
  );
}
const start = new Date(takenAt - ((weeks.length - 1) * 7 + weekday) * DAY).toISOString().slice(0, 10);

/* What was read, for a look before it is trusted. */
const active = weeks.join("").replace(/0/g, "").length;
const byLevel = [1, 2, 3, 4].map((level) => weeks.join("").split(String(level)).length - 1);
console.log(`\n${weeks.length} weeks, ${start} to ${taken}. ${active} active days (${byLevel.join(" / ")} by level).\n`);
for (let d = 0; d < 7; d++) {
  console.log("  " + weeks.map((week) => (week[d] === undefined ? " " : week[d] === "0" ? "·" : week[d])).join(""));
}
console.log("");

if (dry) {
  console.log("Dry run: nothing written.\n");
  process.exit(0);
}

const source = await readFile(TARGET, "utf8");
const lines = [];
for (let i = 0; i < weeks.length; i += 8) {
  lines.push("    " + weeks.slice(i, i + 8).map((week) => `"${week}"`).join(", ") + ",");
}
const block = `export const SNAPSHOT = {
  /** The day the screenshot was taken: the last day in it. */
  taken: "${taken}",
  /** The Sunday the first week starts on. */
  start: "${start}",
  weeks: [
${lines.join("\n")}
  ],
};`;
const pattern = /export const SNAPSHOT = \{[\s\S]*?\n\};/;
if (!pattern.test(source)) fail(`Could not find SNAPSHOT in ${TARGET}.`);
await writeFile(TARGET, source.replace(pattern, block));
console.log(`Wrote the snapshot to ${path.relative(process.cwd(), TARGET)}. Commit it to publish.\n`);
