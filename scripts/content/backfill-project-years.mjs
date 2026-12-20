/*
 * Gives every project the year, or the span of years, the work was made in.
 *
 * The years are Matt's own, given in one pass over the work section. Half of
 * them are a single year and half are a span, which is why `year` is one
 * string rather than two numbers: the span is written the way it should read,
 * with the spaced en dash the About page's experience list uses, instead of
 * the page guessing a dash between two fields.
 *
 * Read-only by default -- it prints what it would do. Pass --write to patch.
 *
 *   npx sanity exec scripts/content/backfill-project-years.mjs --with-user-token
 *   npx sanity exec scripts/content/backfill-project-years.mjs --with-user-token -- --write
 */
import { getCliClient } from "sanity/cli";

/** slug -> the year, as it should read in the case study hero. */
const YEARS = {
  watershed: "2026 – 2027",
  "our-wedding": "2026",
  "rock-dove": "2025",
  "delight-labs": "2025",
  "help-scout-brand-evolution": "2022 – 2025",
  "in-the-works": "2021 – 2024",
  "help-scout-microbrands": "2021 – 2023",
  epicurrence: "2019",
  "acadia-type-hike": "2016",
  "burton-seasonal-identities": "2017 – 2019",
  "burton-web-design": "2016 – 2019",
  "burton-campaigns": "2017 – 2019",
  "icon-snowskates": "2016 – 2021",
  "the-island-of-misfit-work": "2016 – 2026",
  "help-scout-marketing-site": "2019 – 2021",
};

const write = process.argv.includes("--write");
const client = getCliClient();

const projects = await client.fetch(
  `*[_type == "project"]{_id, "slug": slug.current, title, year} | order(slug asc)`,
);

let patch = client.transaction();
let queued = 0;
const untouched = [];

for (const project of projects) {
  const year = YEARS[project.slug];
  if (!year) {
    untouched.push(project.slug);
    continue;
  }
  if (project.year === year) continue;
  console.log(`${project.slug.padEnd(30)} ${project.year ? `${project.year} -> ` : ""}${year}`);
  patch = patch.patch(project._id, (p) => p.set({ year }));
  queued++;
}

/* A slug here with no project in Sanity is usually a project that has not
   been seeded yet rather than a typo -- say which, either way. */
const absent = Object.keys(YEARS).filter((slug) => !projects.some((p) => p.slug === slug));

if (untouched.length) console.log(`\nNo year given for: ${untouched.join(", ")}`);
if (absent.length) console.log(`No project in Sanity for: ${absent.join(", ")}`);

if (!queued) {
  console.log("\nNothing to change.");
} else if (!write) {
  console.log(`\n${queued} would be written. Re-run with -- --write.`);
} else {
  await patch.commit();
  console.log(`\nWrote ${queued}.`);
}
