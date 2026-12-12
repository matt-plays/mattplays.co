/*
 * Pulls each project's hero picture out with the patch path it came from.
 *
 * The case study draws its hero from `primaryThumbnail` when there is one
 * and falls back to `heroVisual` (app/(site)/work/[slug]), so this follows
 * the same rule: whichever picture the page actually shows is the one that
 * gets described, and the alt goes back on that field.
 */
import { writeFileSync } from "node:fs";
import { getCliClient } from "sanity/cli";

const client = getCliClient();
const { projectId, dataset } = client.config();
const cdn = (ref) => {
  const m = /^image-([0-9a-f]+)-(\d+x\d+)-(\w+)$/.exec(ref ?? "");
  return m ? `https://cdn.sanity.io/images/${projectId}/${dataset}/${m[1]}-${m[2]}.${m[3]}` : null;
};

const projects = await client.fetch(
  `*[_type=="project"]|order(slug.current asc){
     _id, "slug": slug.current, title, description, roles, primaryThumbnail, heroVisual }`,
);

const rows = [];
for (const p of projects) {
  const field = p.primaryThumbnail?.asset?._ref ? "primaryThumbnail" : "heroVisual";
  const image = p[field];
  const url = cdn(image?.asset?._ref);
  if (!url) { console.log(`?  ${p.slug}: no hero picture`); continue; }
  rows.push({
    docId: p._id,
    slug: p.slug,
    project: p.title,
    description: p.description ?? "",
    roles: p.roles ?? "",
    field,
    path: `${field}.alt`,
    url,
    currentAlt: image.alt ?? null,
  });
}

writeFileSync("content/hero-alt-draft.json", JSON.stringify(rows, null, 2) + "\n");
console.log(`\n${rows.length} heroes`);
rows.forEach((r, i) => console.log(`  ${String(i + 1).padStart(2, "0")}  ${r.field.padEnd(16)} ${r.slug}`));
