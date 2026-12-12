/*
 * Writes the drafted hero alt text in content/hero-alt-draft.json into Sanity.
 *
 * Each row names the field the page actually draws its hero from --
 * primaryThumbnail where there is one, else heroVisual -- so the words land
 * on the picture a visitor sees.
 *
 * Read-only by default. Pass --write to patch.
 */
import { readFileSync } from "node:fs";
import { getCliClient } from "sanity/cli";

const rows = JSON.parse(readFileSync("content/hero-alt-draft.json", "utf8"));
const write = process.argv.includes("--write");
const client = getCliClient();

let transaction = client.transaction();
let queued = 0;
let unchanged = 0;

for (const row of rows) {
  if (!row.draftAlt) continue;
  if ((row.currentAlt ?? "").trim() === row.draftAlt) { unchanged += 1; continue; }
  transaction = transaction.patch(row.docId, (p) => p.set({ [row.path]: row.draftAlt }));
  queued += 1;
  console.log(`${write ? "->" : " ·"} ${row.slug} (${row.field})`);
}

console.log(`\n${rows.length} heroes, ${queued} to write, ${unchanged} already set.`);
if (!write) console.log("Dry run. Re-run with -- --write to apply.");
else if (queued) { await transaction.commit(); console.log("Committed."); }
else console.log("Nothing to do.");
