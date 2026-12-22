/**
 * Swap the case study pictures that are too small for their slot for larger
 * originals, at exactly the framing the site already uses.
 *
 * The plan (content/dropbox-export-plan.json) was made by matching each
 * published picture against the originals by eye-equivalent correlation, so
 * every row carries the original's name and the crop that reproduces the
 * published picture. Rows whose `best` is null have no larger original.
 *
 * The repo is public, so the committed plan names files without saying where
 * they live. The copy with full paths is content/dropbox-export-plan.local.json,
 * which git ignores; rendering needs it, --rollback does not.
 *
 * Sanity cannot replace an asset's bytes in place: an asset's id is the hash
 * of its contents. So this uploads a new asset and points the one reference
 * at it. The old asset stays in the dataset, and every swap is written to
 * content/image-replacements.json before the documents change, which is what
 * --rollback reads.
 *
 *   node scripts/content/replace-short-images.mjs              # render only
 *   node scripts/content/replace-short-images.mjs --write      # upload, repoint
 *   node scripts/content/replace-short-images.mjs --rollback   # point back
 *
 * --write changes published documents, so the live site picks it up.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { createClient } from "@sanity/client";

const ROOT = process.cwd();
const envFile = path.join(ROOT, ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const WRITE = process.argv.includes("--write");
const ROLLBACK = process.argv.includes("--rollback");
const OUT = process.env.RENDER_DIR || path.join(os.tmpdir(), "short-images");
/* Bitmaps that only exist in Figma, saved under the id of the asset they replace. */
const FIGMA_DIR = process.env.FIGMA_DIR || path.join(OUT, "figma");
const MAP = path.join(ROOT, "content/image-replacements.json");

/* The full viewport at 2x: the widest any slot can ask for. */
const MAX_WIDTH = 2880;

/* These two carry rounded, transparent corners in the file itself. */
const ROUNDED = /misfit-1[34]-/;
const RADIUS = 15 / 1248;

const token = process.env.SANITY_API_WRITE_TOKEN;
if (!token && (WRITE || ROLLBACK)) {
  console.error("No SANITY_API_WRITE_TOKEN. See .env.example.");
  process.exit(1);
}
const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "nexjv4lx",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2026-07-15",
  useCdn: false,
  perspective: "raw", // drafts too: a stale draft would undo the swap on publish
  ...(token ? { token } : {}),
});

async function render(row) {
  const { best } = row;
  const src = best.src === "Figma" ? path.join(FIGMA_DIR, row.id) : best.path;
  const open = (b) => sharp(b, { limitInputPixels: false });
  const full = await open(src)
    .rotate()
    .toColourspace("srgb")
    .flatten({ background: "#fff" })
    .png({ compressionLevel: 0 })
    .toBuffer({ resolveWithObject: true });
  if (full.info.width !== best.W || full.info.height !== best.H) {
    throw new Error(`${row.file}: original is ${full.info.width}x${full.info.height}, plan says ${best.W}x${best.H}`);
  }
  let img = open(full.data);
  if (best.pad) {
    const [r, g, b] = best.pad.bg;
    img = img.extend({ top: best.pad.top, bottom: best.pad.bottom, background: { r, g, b } });
  } else {
    img = img.extract(best.box);
  }
  const framed = await img.png({ compressionLevel: 0 }).toBuffer();
  const width = Math.min(MAX_WIDTH, best.box.width);
  const height = Math.round((width * row.h) / row.w);
  let out = open(framed).resize(width, height, { fit: "fill" });

  const base = path.basename(row.file, path.extname(row.file));
  if (ROUNDED.test(row.file)) {
    const r = width * RADIUS;
    const mask = Buffer.from(
      `<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${r}"/></svg>`,
    );
    out = out.ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png();
    return { name: `${base}.png`, buffer: await out.toBuffer(), width, height };
  }
  out = out.jpeg({ quality: 90, chromaSubsampling: "4:4:4", mozjpeg: true });
  return { name: `${base}.jpg`, buffer: await out.toBuffer(), width, height };
}

/* Every place in a document that points at one of `ids`, as patch paths. */
function refs(doc, ids) {
  const found = [];
  (function walk(v, at) {
    if (!v || typeof v !== "object") return;
    if (typeof v._ref === "string" && ids.has(v._ref)) found.push([`${at}._ref`, v._ref]);
    for (const k of Object.keys(v)) {
      if (Array.isArray(v)) walk(v[k], v[k]?._key ? `${at}[_key=="${v[k]._key}"]` : `${at}[${k}]`);
      else walk(v[k], at ? `${at}.${k}` : k);
    }
  })(doc, "");
  return found;
}

/* One transaction, so the site never sees half of it. */
async function repoint(swap) {
  const ids = new Set(Object.keys(swap));
  const docs = await client.fetch("*[references($ids)]", { ids: [...ids] });
  const tx = client.transaction();
  let count = 0;
  for (const doc of docs) {
    const set = Object.fromEntries(refs(doc, ids).map(([at, id]) => [at, swap[id]]));
    const n = Object.keys(set).length;
    if (!n) continue;
    count += n;
    console.log(`  ${doc._id}  ${doc.slug?.current ?? ""}  ${n}`);
    tx.patch(doc._id, (p) => p.ifRevisionId(doc._rev).set(set));
  }
  if (count) await tx.commit({ visibility: "sync" });
  console.log(`${count} references repointed`);
}

if (ROLLBACK) {
  const done = JSON.parse(fs.readFileSync(MAP, "utf8"));
  await repoint(Object.fromEntries(done.map((r) => [r.to, r.from])));
  process.exit(0);
}

const PLAN = path.join(ROOT, "content/dropbox-export-plan.local.json");
if (!fs.existsSync(PLAN)) {
  console.error("No content/dropbox-export-plan.local.json. The committed plan has no paths to render from.");
  process.exit(1);
}
const plan = JSON.parse(fs.readFileSync(PLAN, "utf8"));
const rows = plan.filter((r) => r.best);
fs.mkdirSync(OUT, { recursive: true });
const rendered = [];
for (const row of rows) {
  const r = await render(row);
  fs.writeFileSync(path.join(OUT, r.name), r.buffer);
  rendered.push({ row, ...r });
  console.log(`${r.name}  ${row.w} -> ${r.width}x${r.height}  ${Math.round(r.buffer.length / 1024)} KB`);
}
console.log(`\n${rendered.length} rendered to ${OUT}`);
if (!WRITE) process.exit(0);

const map = [];
for (const { row, name, buffer, width, height } of rendered) {
  const asset = await client.assets.upload("image", buffer, { filename: name });
  const d = asset.metadata.dimensions;
  if (d.width !== width || d.height !== height) throw new Error(`${name}: Sanity stored ${d.width}x${d.height}`);
  map.push({ file: name, project: row.project, from: row.id, to: asset._id });
  console.log(`uploaded ${asset._id}`);
}
fs.writeFileSync(MAP, JSON.stringify(map, null, 2) + "\n");
await repoint(Object.fromEntries(map.map((r) => [r.from, r.to])));
