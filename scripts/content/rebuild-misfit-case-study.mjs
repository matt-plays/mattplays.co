/*
 * Rebuild the body of "The Island of Misfit Work" from the Figma comp
 * (file 6CakBQWbgXhXQcS1jgb644, frame 4005:3207).
 *
 * The comp is the source of truth for the sequence: twenty-three image
 * sections, the site-comp panel among them, in the order the frame has them.
 * Figma's imageHash is the sha1 of the uploaded bytes, and so is the hash in
 * a Sanity asset id, so a picture that is already in the dataset is matched
 * by hash rather than uploaded twice -- and every picture uploaded unaltered
 * keeps the file's own hash, which makes the next comparison just as cheap.
 *
 * Three fills are not a straight fit (two Figma CROPs and two FILLs whose
 * source is a different shape from its slot); those four are cropped to the
 * slot before upload, so the page shows the crop the comp shows.
 *
 * Dry run by default. `npx sanity exec scripts/content/rebuild-misfit-case-study.mjs
 * --with-user-token -- --write` to apply.
 */
import { getCliClient } from "sanity/cli";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

const DIR = "/private/tmp/claude-501/s/868786068820/scratchpad/misfit";
const PROJECT = "project-652ec4400f93914b119d137f";
const WRITE = process.argv.includes("--write");

const client = getCliClient();
const manifest = JSON.parse(readFileSync(path.join(DIR, "manifest.json"), "utf8"));

const key = () => createHash("sha1").update(Math.random() + Date.now().toString()).digest("hex").slice(0, 12);

/** Upload a file, or reuse the asset already in the dataset with its sha1. */
async function assetFor(entry) {
  const buf = readFileSync(path.join(DIR, entry.file));
  const sha1 = createHash("sha1").update(buf).digest("hex");
  const existing = await client.fetch(`*[_type=="sanity.imageAsset" && sha1hash==$sha1][0]._id`, { sha1 });
  if (existing) return { id: existing, reused: true, sha1 };
  if (!WRITE) return { id: `(would upload ${entry.name})`, reused: false, sha1 };
  const ext = path.extname(entry.file).replace(".", "").replace("jpg", "jpg");
  const asset = await client.assets.upload("image", buf, {
    filename: `personal--portfolio-${entry.name}.${ext}`,
  });
  return { id: asset._id, reused: false, sha1 };
}

const img = (id, alt, width) => ({
  _type: "image",
  _key: key(),
  asset: { _type: "reference", _ref: id },
  alt,
  ...(width ? { width } : {}),
});

const grid = (items, layout = "grid") => ({ _type: "mediaGrid", _key: key(), layout, items });

const run = async () => {
  const doc = await client.getDocument(PROJECT);
  const keep = {
    siteComp: doc.body.find((b) => b._type === "siteCompSection"),
    credits: doc.body.find((b) => b._type === "creditGrid"),
    video: doc.body.find((b) => b._type === "videoLoop"),
  };
  for (const [name, block] of Object.entries(keep)) {
    if (!block) throw new Error(`the body has no ${name} block to carry over`);
  }

  const byName = {};
  for (const entry of manifest) {
    const { id, reused, sha1 } = await assetFor(entry);
    byName[entry.name] = { id, alt: entry.alt };
    console.log(`${reused ? "reuse " : "upload"}  ${entry.name}  ${sha1.slice(0, 8)}`);
  }
  const one = (name, width) => img(byName[name].id, byName[name].alt, width);

  /* Already in the dataset from the previous build: the styleguide cover. */
  const STYLEGUIDE = "image-1d15cd5f760e27a541f367f173a0424c1142c192-1600x1200-gif";
  const styleguideAlt = doc.body
    .flatMap((b) => b.items ?? [])
    .find((i) => i.asset?._ref === STYLEGUIDE)?.alt;

  /* The video keeps its place and its own alt; only its poster is swapped
     for the full-size still the comp uses. */
  const video = {
    ...keep.video,
    poster: { ...keep.video.poster, asset: { _type: "reference", _ref: byName["misfit-12-burton-homepage-poster"].id } },
  };

  const body = [
    grid([one("misfit-01-climate-collage", "half"), one("misfit-02-app-icon", "half")]),
    grid([one("misfit-03-prana-gift-guide-brand-sheet", "full")]),
    grid([one("misfit-04-block-print-stem", "half"), one("misfit-05-block-print-pattern", "half")]),
    grid([one("misfit-06-prana-catalogue-in-hand", "full")], "fullViewport"),
    grid([one("misfit-07-block-print-alphabet", "half"), one("misfit-08-prana-wordmark", "half")]),
    grid([one("misfit-09-type-hike-ours-poster", "full")], "fullViewport"),
    grid([one("misfit-10-paper-cut-process", "half"), one("misfit-11-ours-printed-spread", "half")]),
    video,
    grid([one("misfit-13-tree-ring-sticker", "half"), one("misfit-14-sticker-set", "half")]),
    grid([one("misfit-15-new-england-poster-framed", "full")], "fullViewport"),
    grid([one("misfit-16-beautiful-new-england-tees", "full")]),
    keep.siteComp,
    grid([one("misfit-17-light-in-demos-title-card", "full")]),
    grid([one("misfit-18-pine-canopy", "half"), img(STYLEGUIDE, styleguideAlt, "half")]),
    grid([one("misfit-19-seven-hills-jersey", "full")]),
    grid([one("misfit-20-seven-hills-brand-sheet", "half"), one("misfit-21-seven-hills-route-badge", "half")]),
    grid([one("misfit-22-seven-hills-rider", "full")], "fullViewport"),
    grid([one("misfit-23-wedding-mark", "full")]),
    grid([one("misfit-24-monolith-roundel", "full")]),
    grid([one("misfit-25-free-shipping", "full")]),
    grid([one("misfit-26-holiday-cards", "full")]),
    grid([one("misfit-27-holiday-cards-stacked", "half"), one("misfit-28-holiday-card-close", "half")]),
    grid([one("misfit-29-burton-lettering-collage", "full")]),
    keep.credits,
  ];

  console.log(`\n${doc.body.length} blocks -> ${body.length}`);
  body.forEach((b, i) => {
    const what =
      b._type === "mediaGrid"
        ? `${b.layout} ${(b.items ?? []).map((it) => it.width ?? it._type).join(", ")}`
        : "";
    console.log(`${String(i).padStart(2)}  ${b._type} ${what}`);
  });

  if (!WRITE) {
    console.log("\nDry run. Pass -- --write to apply.");
    return;
  }
  await client.patch(PROJECT).set({ body }).commit();
  console.log("\nWritten.");
};

await run();
