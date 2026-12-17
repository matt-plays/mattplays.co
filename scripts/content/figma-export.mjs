/**
 * The originals, fetched from the files they were placed in.
 *
 * audit-image-resolution.mjs says which pictures are short. It cannot fix
 * them, because Sanity will not invent pixels it was never given. This one
 * goes to where the pixels still exist: the per-project Figma case study
 * files, where each picture sits in a frame named for it --
 *
 *   AcadiaTypeHike/Acadia-12   ->   Acadia-12.jpg
 *
 * -- so the match needs no guessing.
 *
 * What it pulls is the *image fill's* original uploaded bitmap, not a render
 * of the frame. /v1/files/:key/images hands back the source Matt placed, at
 * whatever size he placed it, which is the best that file can offer. Asking
 * for a 4x export instead would only enlarge whatever the frame shows.
 *
 * A picture is only worth replacing if Figma's copy is actually bigger than
 * what Sanity already holds. Where it is not, this leaves the asset alone and
 * says so -- a round trip that swaps one 812px file for another is churn.
 *
 *   node scripts/content/figma-export.mjs list     # the files in the folder
 *   node scripts/content/figma-export.mjs scan     # what each file could give
 *   node scripts/content/figma-export.mjs scan --project acadia-type-hike
 *
 * Read-only against both Figma and Sanity. Needs FIGMA_ACCESS_TOKEN with the
 * file-content read scope; never a write scope.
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

/* The folder URL ends in /folder/489290031; Figma's REST API calls that a project. */
const PROJECT_ID = process.env.FIGMA_PROJECT_ID || "489290031";
const FIGMA_TOKEN = process.env.FIGMA_ACCESS_TOKEN;

const command = process.argv[2] || "list";
const only = argValue("--project");

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i === -1 ? null : process.argv[i + 1];
}

if (!FIGMA_TOKEN) {
  console.error(
    [
      "No FIGMA_ACCESS_TOKEN.",
      "",
      "Figma > avatar > Settings > Security > Personal access tokens.",
      "File content: Read-only. Nothing else.",
      "",
      '  printf \'FIGMA_ACCESS_TOKEN="%s"\\n\' "$(pbpaste)" >> .env.local',
    ].join("\n"),
  );
  process.exit(1);
}

async function figma(endpoint) {
  const res = await fetch(`https://api.figma.com/v1${endpoint}`, {
    headers: { "X-Figma-Token": FIGMA_TOKEN },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Figma ${res.status} on ${endpoint}${body ? ` -- ${body.slice(0, 300)}` : ""}`,
    );
  }
  return res.json();
}

/*
 * Enough of each format's header to read its size. Downloading whole files
 * just to measure them would mean pulling hundreds of megabytes to decide
 * which ones are worth pulling.
 */
function dimensions(buf) {
  if (buf.length < 24) return null;
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  // GIF
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  }
  // WebP
  if (buf.slice(0, 4).toString("ascii") === "RIFF" && buf.slice(8, 12).toString("ascii") === "WEBP") {
    const kind = buf.slice(12, 16).toString("ascii");
    if (kind === "VP8X") return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    if (kind === "VP8 ") return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    if (kind === "VP8L") {
      const b = buf.readUInt32LE(21);
      return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
    }
    return null;
  }
  // JPEG: walk the segments to the frame header
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length - 9) {
      if (buf[i] !== 0xff) { i += 1; continue; }
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      }
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return null;
}

async function measure(url) {
  /* Range first; S3 honours it, so this is a few KB rather than a few MB. */
  for (const headers of [{ Range: "bytes=0-131071" }, {}]) {
    try {
      const res = await fetch(url, { headers });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      const size = dimensions(buf);
      if (size) return { ...size, bytes: Number(res.headers.get("content-length")) || buf.length };
    } catch {
      /* fall through to the unranged attempt */
    }
  }
  return null;
}

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "nexjv4lx",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2026-07-15",
  useCdn: false,
  ...(process.env.SANITY_API_WRITE_TOKEN
    ? { token: process.env.SANITY_API_WRITE_TOKEN, perspective: "drafts", stega: false }
    : {}),
});

const stem = (name) =>
  String(name).split("/").pop().replace(/\.(jpe?g|png|gif|webp)$/i, "").trim().toLowerCase();

/* Walk a Figma document for frames whose fill is a placed bitmap. */
function placedImages(node, out = [], trail = []) {
  const here = node.name ? [...trail, node.name] : trail;
  for (const fill of node.fills || []) {
    if (fill.type === "IMAGE" && fill.imageRef && fill.visible !== false) {
      out.push({ name: node.name, imageRef: fill.imageRef, path: here.join(" / ") });
    }
  }
  for (const child of node.children || []) placedImages(child, out, here);
  return out;
}

/*
 * Figma's only enumeration endpoint is /v1/teams/:id/projects, and it wants a
 * projects:read scope this account's token UI does not offer. folders:read is
 * offered but has no public route -- every shape of /v1/folders/... 404s. So
 * the keys live in a file beside this one, pasted by hand. Everything after
 * this point is automatic; it is only the list that cannot be fetched.
 */
async function listFiles() {
  try {
    const { files } = await figma(`/projects/${PROJECT_ID}/files`);
    return files.map((f) => ({ key: f.key, name: f.name }));
  } catch (err) {
    if (!/Invalid scope/.test(err.message)) throw err;
    const local = JSON.parse(
      fs.readFileSync(path.join(import.meta.dirname, "figma-files.json"), "utf8"),
    );
    return local.files;
  }
}

async function sanityAssets() {
  const rows = await sanity.fetch(
    `*[_type == "sanity.imageAsset"]{ _id, originalFilename, "w": metadata.dimensions.width, "h": metadata.dimensions.height }`,
  );
  const byStem = new Map();
  for (const row of rows) {
    if (!row.originalFilename) continue;
    const key = stem(row.originalFilename);
    /* Webflow prefixed some uploads with a hash; index both spellings. */
    const bare = key.replace(/^[0-9a-f]{24}_/, "");
    for (const k of new Set([key, bare])) {
      if (!byStem.has(k)) byStem.set(k, []);
      byStem.get(k).push(row);
    }
  }
  return byStem;
}

if (command === "list") {
  const files = await listFiles();
  console.log(`${files.length} files in project ${PROJECT_ID}\n`);
  for (const f of files) console.log(`  ${f.key}  ${f.name}`);
  process.exit(0);
}

if (command === "scan") {
  const [files, assets] = await Promise.all([listFiles(), sanityAssets()]);
  const wanted = only
    ? files.filter((f) =>
        f.name.toLowerCase().replace(/[^a-z]/g, "").includes(only.toLowerCase().replace(/[^a-z]/g, "")),
      )
    : files;

  /*
   * One picture can sit in several files -- every case study page mocks up the
   * ProjectList, so each file carries the others' thumbnails -- and a single
   * file can hold two frames of the same name at different sizes. Reporting
   * per file therefore double-counts and can settle for the smaller copy. So
   * gather every candidate first, keyed by name, and keep only the widest.
   */
  const best = new Map();
  const unmatched = new Set();

  /*
   * Pass one: every (name, imageRef) pair, measuring nothing yet.
   *
   * A named frame usually carries two image fills -- a placeholder beneath the
   * real artwork. In the Acadia file one such placeholder is the fill of 53
   * frames, under Acadia-01, -05, -06, -07, -14 and more. Taking the widest
   * fill picked that placeholder every time and confidently reported a 4096px
   * "original" for images it had nothing to do with.
   *
   * So: a bitmap that turns up under more than one name cannot be the source
   * for any particular one. Collect first, discard the promiscuous refs, and
   * only then go measuring -- which also saves a few hundred range requests.
   */
  const candidates = [];
  const namesPerRef = new Map();

  for (const file of wanted) {
    let doc;
    let refs;
    try {
      [doc, refs] = await Promise.all([
        figma(`/files/${file.key}`),
        figma(`/files/${file.key}/images`),
      ]);
    } catch (err) {
      console.log(`  !  ${file.name}: ${err.message}`);
      continue;
    }
    const urls = refs.meta?.images || {};
    const placed = placedImages(doc.document);
    process.stderr.write(`  read ${file.name} (${placed.length} placed)\n`);

    for (const item of placed) {
      const key = stem(item.name);
      if (!key) continue;
      if (!assets.has(key)) { unmatched.add(key); continue; }
      const url = urls[item.imageRef];
      if (!url) continue;
      if (!namesPerRef.has(item.imageRef)) namesPerRef.set(item.imageRef, new Set());
      namesPerRef.get(item.imageRef).add(key);
      candidates.push({ key, url, imageRef: item.imageRef, frame: item.name, file: file.name });
    }
  }

  const shared = new Set(
    [...namesPerRef].filter(([, names]) => names.size > 1).map(([ref]) => ref),
  );
  const kept = candidates.filter((c) => !shared.has(c.imageRef));
  process.stderr.write(
    `\n  ${shared.size} shared bitmaps discarded as placeholders; ${kept.length} candidates remain\n`,
  );

  /* Pass two: measure what survived, keeping the widest per name. */
  const measured = new Map();
  for (const c of kept) {
    if (!measured.has(c.imageRef)) measured.set(c.imageRef, await measure(c.url));
    const size = measured.get(c.imageRef);
    if (!size) continue;
    const prior = best.get(c.key);
    if (!prior || size.width > prior.width) best.set(c.key, { ...size, ...c });
  }

  const rows = [];
  for (const [key, source] of best) {
    const current = assets.get(key)[0];
    /*
     * Height matters as much as width. Many of these sources are the
     * uncropped camera original at 3:2 where the site shows a deliberate 4:3,
     * so dropping one in reframes the picture. Carry both and let the caller
     * decide; comparing on width alone hides that entirely.
     */
    rows.push({
      key,
      have: current.w || 0,
      haveHeight: current.h || 0,
      offer: source.width,
      offerHeight: source.height,
      gain: source.width / (current.w || 1),
      reframes:
        current.w && current.h && source.height
          ? Math.abs(current.w / current.h - source.width / source.height) / (current.w / current.h) >= 0.02
          : null,
      assetId: current._id,
      filename: current.originalFilename,
      /* Never source.url: it is a signed link, and this plan is committed. */
      imageRef: source.imageRef,
      file: source.file,
    });
  }

  const better = rows.filter((r) => r.offer > r.have * 1.05).sort((a, b) => b.gain - a.gain);
  const same = rows.filter((r) => r.offer <= r.have * 1.05);

  console.log(`\nWorth replacing (${better.length})\n`);
  for (const r of better) {
    console.log(
      `  ${String(r.have).padStart(5)} -> ${String(r.offer).padEnd(6)} ${r.gain.toFixed(2)}x  ${r.filename}`,
    );
  }
  console.log(`\nAlready as good or better in Sanity: ${same.length}`);
  console.log(`Figma frames with no matching asset: ${unmatched.size}`);

  const outFile = path.join(ROOT, "content", "figma-export-plan.json");
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify({ generated: new Date().toISOString(), better, same: same.length }, null, 2));
  console.log(`\nPlan written to ${path.relative(ROOT, outFile)}`);
  process.exit(0);
}

console.error(`Unknown command: ${command}. Try list or scan.`);
process.exit(1);
