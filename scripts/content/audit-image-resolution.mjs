/**
 * What every picture on the site has to fill, and what it actually brings.
 *
 * Sanity resizes on the way out -- urlFor(...).width(n) -- but it will not
 * invent pixels it was never given. Where the stored asset is narrower than
 * the width the page asks for, the CDN quietly serves the asset's own width
 * and the browser stretches it. Nothing errors; the picture is just soft.
 *
 * That is most of the 2019-2023 case study imagery: it came through
 * Webflow's compressor on the way in, at 812 or 710 or 628 wide, and no
 * amount of asking will get more out of it. The fix is a re-export from the
 * original, which is why this is a report rather than a repair.
 *
 * The boxes below were measured in the browser at a 1440 window, which is
 * where the container is 1344 and the grid is still twenty-four. A 2x screen
 * wants twice each number, which is the target this uses.
 *
 *   full viewport   1440   ->  2880
 *   container 16:9  1344   ->  2688
 *   collage item     891   ->  1782
 *   two-up           656   ->  1312
 *   list thumbnail   346   ->   692
 *
 * Read only; it writes nothing to Sanity. A token is optional and only makes
 * unpublished projects visible.
 *
 *   node scripts/content/audit-image-resolution.mjs
 *   node scripts/content/audit-image-resolution.mjs --all   # every asset, not just the short ones
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@sanity/client";

const ROOT = process.cwd();
const envFile = path.join(ROOT, ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const ALL = process.argv.includes("--all");
const token = process.env.SANITY_API_WRITE_TOKEN;

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "nexjv4lx",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2026-07-15",
  useCdn: false,
  ...(token ? { token, perspective: "drafts", stega: false } : {}),
});

/*
 * The boxes, measured rather than modelled.
 *
 * An earlier version of this script worked out each picture's box from its
 * block -- a row of three is a third of the container, and so on -- and
 * cheerfully reported that 99% of the site was fine. The browser disagreed:
 * on /work/acadia-type-hike twenty pictures were under 2x and seven under
 * 1x. The model was wrong about which box a grid item lands in, and a model
 * that disagrees with the page is worth nothing, so it is gone.
 *
 * These are the widths actually measured at a 1440 window, where the
 * container is 1344 and the grid is still twenty-four:
 *
 *   full viewport     1440
 *   container, 16:9   1344
 *   collage / stack    891
 *   two-up             656
 *   list thumbnail     346
 *
 * A picture on a case study can land in any of the first four depending on
 * how its block is laid out, so this reports against the widths the site
 * asks Sanity for, which is the one number that is in the code and not in a
 * guess: 2000 for a container picture, 2560 full viewport, 2116 collage,
 * 1400 two-up, 800 for a thumbnail. Sanity serves the stored asset's own
 * width when it is narrower than that, and the browser stretches it.
 *
 * So: anything stored under 1400 cannot fill any case study slot at 2x, and
 * anything under 812 is being stretched past its own size in the widest
 * ones. Those are the two numbers worth sorting on.
 */
const ASKS_AT_MOST = 2560;
const ASKS_AT_LEAST = 1400;

const projects = await client.fetch(`*[_type == "project"] | order(order asc) {
  title, "slug": slug.current, order,
  "hero": heroVisual.asset->{_id, originalFilename, "w": metadata.dimensions.width, "h": metadata.dimensions.height},
  "thumb": primaryThumbnail.asset->{_id, originalFilename, "w": metadata.dimensions.width, "h": metadata.dimensions.height},
  "blocks": body[]{
    _type, layout,
    "items": items[]{ "a": asset->{_id, originalFilename, "w": metadata.dimensions.width, "h": metadata.dimensions.height} },
    "shots": coalesce(shots, images)[]{ "a": asset->{_id, originalFilename, "w": metadata.dimensions.width, "h": metadata.dimensions.height} }
  }
}`);

const rows = [];
const seen = new Set();

function add(project, where, asset) {
  if (!asset || !asset.w) return;
  const key = `${asset._id}`;
  if (seen.has(key)) return;
  seen.add(key);
  rows.push({
    project,
    where,
    file: asset.originalFilename || asset._id,
    w: asset.w,
    h: asset.h,
    band: asset.w < 900 ? "stretched" : asset.w < ASKS_AT_LEAST ? "short" : "fine",
  });
}

for (const p of projects) {
  add(p.title, "hero", p.hero);
  add(p.title, "card thumbnail", p.thumb);
  for (const b of p.blocks ?? []) {
    if (b._type === "mediaGrid") {
      const where = `${b.layout ?? "grid"} x${(b.items ?? []).length}`;
      for (const it of b.items ?? []) add(p.title, where, it.a);
    }
    if (b._type === "siteCompSection") {
      for (const it of b.shots ?? []) add(p.title, "site comp", it.a);
    }
  }
}

const stretched = rows.filter((r) => r.band === "stretched");
const short = rows.filter((r) => r.band === "short");
const list = ALL ? rows : [...stretched, ...short];
list.sort((a, b) => a.w - b.w);

const byProject = new Map();
for (const r of list) {
  if (!byProject.has(r.project)) byProject.set(r.project, []);
  byProject.get(r.project).push(r);
}

const pc = (n) => ((n / (rows.length || 1)) * 100).toFixed(0);
console.log(`${projects.length} projects, ${rows.length} distinct pictures.`);
console.log(`  stretched ${String(stretched.length).padStart(3)}  (${pc(stretched.length)}%)  under 900 -- narrower than the widest slot it can land in`);
console.log(`  short     ${String(short.length).padStart(3)}  (${pc(short.length)}%)  under ${ASKS_AT_LEAST} -- cannot fill any case study slot at 2x`);
console.log(`  fine      ${String(rows.length - stretched.length - short.length).padStart(3)}  (${pc(rows.length - stretched.length - short.length)}%)\n`);

for (const [project, items] of byProject) {
  console.log(`${project}  (${items.length})`);
  for (const r of items) {
    console.log(
      `   ${r.band === "stretched" ? "!" : " "} ${String(r.w).padStart(5)}x${String(r.h).padEnd(5)}` +
        `  ${r.where.padEnd(16)} ${r.file}`,
    );
  }
  console.log("");
}

if (!ALL) console.log("Pass --all to list every picture, not only the short ones.");
