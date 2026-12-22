/*
 * Gives every project its dark-mode colour.
 *
 * The pairs come from the 2026 file's Website / Semantic collection, where
 * project/<slug> has had a Light and a Dark value all along; the site only
 * ever read the light one. Each dark value is the same hue deepened to carry
 * white text, which is how the file builds them.
 *
 * Read-only by default -- it prints what it would do. Pass --write to patch.
 *
 *   npx sanity exec scripts/content/backfill-project-dark-colors.mjs --with-user-token
 *   npx sanity exec scripts/content/backfill-project-dark-colors.mjs --with-user-token -- --write
 */
import { getCliClient } from "sanity/cli";

/** slug -> [light as the file has it, dark]. */
const PAIRS = {
  "rock-dove": ["#c8ccc8", "#353835"],
  "delight-labs": ["#e5784d", "#733821"],
  "help-scout-brand-evolution": ["#d7baf5", "#30164c"],
  "in-the-works": ["#ffcec2", "#491d12"],
  "help-scout-microbrands": ["hsl(296, 10%, 72%)", "#423942"],
  epicurrence: ["hsl(188, 14%, 66%)", "#3d494b"],
  "acadia-type-hike": ["#ff957a", "#602618"],
  "burton-seasonal-identities": ["hsl(14, 100%, 70%)", "#662b19"],
  "burton-web-design": ["hsl(40, 46%, 57%)", "#685632"],
  "burton-campaigns": ["hsl(44, 84%, 64%)", "#70591c"],
  "icon-snowskates": ["hsl(42, 58%, 77%)", "#514220"],
  "the-island-of-misfit-work": ["hsl(188, 31%, 77%)", "#2b4246"],
};

const write = process.argv.includes("--write");
const client = getCliClient();

const projects = await client.fetch(
  `*[_type == "project"]{_id, "slug": slug.current, title, color, colorDark} | order(slug asc)`,
);

const norm = (v) => (v ?? "").toString().trim().toLowerCase().replace(/\s+/g, " ");
let patch = client.transaction();
let queued = 0;
const notes = [];

for (const p of projects) {
  const pair = PAIRS[p.slug];
  if (!pair) {
    notes.push(`?  ${p.slug}: no pair in the file — left alone`);
    continue;
  }
  const [light, dark] = pair;
  if (norm(p.color) !== norm(light)) {
    notes.push(`!  ${p.slug}: Sanity has ${p.color}, the file has ${light} — still setting dark to ${dark}`);
  }
  if (norm(p.colorDark) === norm(dark)) {
    notes.push(`=  ${p.slug}: already ${dark}`);
    continue;
  }
  notes.push(`${write ? "->" : " ·"} ${p.slug}: ${p.color} + ${dark}`);
  patch = patch.patch(p._id, (x) => x.set({ colorDark: dark }));
  queued += 1;
}

for (const n of notes) console.log(n);
const unmatched = Object.keys(PAIRS).filter((s) => !projects.some((p) => p.slug === s));
if (unmatched.length) console.log(`?  in the file but not in Sanity: ${unmatched.join(", ")}`);

console.log(`\n${projects.length} projects, ${queued} to change.`);
if (!write) {
  console.log("Dry run. Re-run with -- --write to apply.");
} else if (queued) {
  await patch.commit();
  console.log("Committed.");
} else {
  console.log("Nothing to do.");
}
