/*
 * Writes the drafted alt text in content/image-alt-draft.json into Sanity.
 *
 * Each row carries the patch path it came from, so a draft goes back to the
 * exact image it was written for. Rows marked `needsAttention` are skipped
 * unless --include-flagged is passed: one is a blank poster frame and one is
 * a generated image, and both are decisions rather than descriptions.
 *
 * Read-only by default -- it prints what it would do. Pass --write to patch.
 *
 *   npx sanity exec scripts/content/apply-image-alt.mjs --with-user-token
 *   npx sanity exec scripts/content/apply-image-alt.mjs --with-user-token -- --write
 */
import { readFileSync } from "node:fs";
import { getCliClient } from "sanity/cli";

const rows = JSON.parse(readFileSync("content/image-alt-draft.json", "utf8"));
const write = process.argv.includes("--write");
const includeFlagged = process.argv.includes("--include-flagged");
const client = getCliClient();

// One transaction per document, so a project's images land together.
const byDoc = new Map();
let skipped = 0;
let unchanged = 0;

for (const row of rows) {
  if (!row.draftAlt) continue;
  if (row.needsAttention && !includeFlagged) { skipped += 1; continue; }
  if ((row.currentAlt ?? "").trim() === row.draftAlt) { unchanged += 1; continue; }
  if (!byDoc.has(row.docId)) byDoc.set(row.docId, []);
  byDoc.get(row.docId).push(row);
}

let queued = 0;
let transaction = client.transaction();
for (const [docId, items] of byDoc) {
  const set = {};
  for (const item of items) set[item.path] = item.draftAlt;
  transaction = transaction.patch(docId, (p) => p.set(set));
  queued += items.length;
  console.log(`${write ? "->" : " ·"} ${items[0].slug}: ${items.length} images`);
}

console.log(
  `\n${rows.length} drafted, ${queued} to write, ${unchanged} already set, ${skipped} flagged and skipped.`,
);
if (!write) {
  console.log("Dry run. Re-run with -- --write to apply.");
  if (skipped) console.log("Add --include-flagged to write the flagged ones too.");
} else if (queued) {
  await transaction.commit();
  console.log("Committed.");
} else {
  console.log("Nothing to do.");
}
