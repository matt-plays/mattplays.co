/**
 * A case study, read out of its Figma file and written to Sanity.
 *
 * Which one is CASES below, chosen with --case. Each is a file and a frame
 * drawn from the same set of sections, so one walk serves them all.
 *
 * The frame is the source of truth for the page under the hero: which
 * sections there are, in what order, what each one says and which picture
 * sits in which place. This walks it top to bottom and writes the same thing
 * as the project's body, so the page can be changed in the file and run
 * through here again as often as it takes.
 *
 *   TextRow            -> textSection   headline + paragraphs
 *   ImageSection
 *     Wrapper …        -> mediaGrid "grid", one picture across the container
 *     Grid 2-Up …      -> mediaGrid "grid", a pair
 *     Full Viewport …  -> mediaGrid "fullViewport"
 *     2-up Asymm       -> mediaGrid "asymm"
 *   SiteCompSection    -> siteCompSection, showing the live site (LIVE below)
 *   CreditGrid         -> creditGrid
 *
 * The hero, the project list, the pre-footer and the footer are the page's
 * own and are not part of the body.
 *
 * PICTURES
 * A place's picture is the top fill that can be seen. What is fetched is the
 * bitmap that was placed, not a render of the frame, and it is cut to the
 * place the way the file cuts it -- a FILL is centred, a crop is the crop --
 * because the grid draws a picture as tall as it is. A picture that already
 * has its place's shape is uploaded untouched, so its hash is still the one
 * Figma knows it by and the next run finds it instead of uploading it again.
 * The 2-up Asymm cuts in the stylesheet, so its pictures go up whole.
 *
 * Three kinds of place are not a placed bitmap:
 *   an empty one      is written as an image with no asset, which the page
 *                     draws as the empty place;
 *   a composition     (a place holding a frame of several pictures) is
 *                     rendered by Figma as one picture;
 *   a video           cannot be fetched from the file, so its place gets a
 *                     still of it, and says so in the plan.
 *
 * Alt text cannot be read out of a picture, so it is kept here, by the
 * picture's hash (ALT). A picture with none is listed at the end of the plan
 * and goes up with an empty alt.
 *
 * It writes the DRAFT of the project and nothing else: the published page,
 * if there is one, does not change until someone presses Publish.
 *
 *   node scripts/content/sync-case-study.mjs --case watershed           # the plan
 *   node scripts/content/sync-case-study.mjs --case watershed --write   # apply it
 *   … --out <dir>     where fetched and cut pictures are kept between runs
 *
 * Needs FIGMA_ACCESS_TOKEN (file content, read-only) for both, and
 * SANITY_API_WRITE_TOKEN for --write. See .env.example.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { createClient } from "@sanity/client";
import sharp from "sharp";

const ROOT = process.cwd();

/* Where the exports live: the portfolio's Deliverables folder, named the
   way everything else there is. They are not in the repo -- no project
   picture is, and no project video either. */
const DELIVERABLES =
  "/Users/mattplays/Library/CloudStorage/Dropbox/Personal/2026/Portfolio/Deliverables";
const envFile = path.join(ROOT, ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

/*
 * One entry per case study. `file` and `frame` say where the page is drawn,
 * `slug` which project it is written to, and `name` prefixes the pictures it
 * uploads so they can be told apart in the asset library.
 *
 * `live`, where a project has a SiteCompSection showing a real site, is that
 * block's own fields. A page in another site's frame cannot say how tall it
 * is, so the height is measured by hand: open the site 1920 wide and read
 * document.documentElement.scrollHeight. Measure it again when the site gets
 * longer or shorter.
 *
 * `alt` names the file beside this one that holds the alt text.
 */
const CASES = {
  "our-wedding": {
    file: "ULyAV6KJiWgtP8Ufbtuwx6",
    frame: "1:7989",
    name: "personal--portfolio-work-our-wedding",
    alt: "wedding-case-study-alt.json",
    live: {
      variant: "wedding",
      liveUrl: "https://www.sarahandmatt.wedding/",
      liveHeight: 10074,
      liveLabel:
        "The wedding website for Sarah and Matt, shown in full: the invitation over a field, their story, the day's schedule, travel, RSVP and registry",
    },
  },
  watershed: {
    file: "sbHRIYkcBgwjzf6scrouXi",
    frame: "1:4053",
    name: "personal--portfolio-work-watershed",
    alt: "watershed-case-study-alt.json",
    /*
     * No `live` here, unlike the wedding. watershed.com answers with
     * `frame-ancestors 'self' https://watershed.com https://*.sanity.io ...`,
     * which does not include this site, so a frame of it would come up
     * blank. The comp is a picture of the page out of the file instead,
     * which is how every project but the wedding does it anyway.
     */
    comp: { variant: "watershed" },
    /*
     * Sections the file draws as a still but the page should play. Figma
     * will not hand over a video, so the mp4 is exported by hand and named
     * here by the section it belongs to; the file's own render becomes the
     * poster, so the section still looks right before the first frame.
     *
     * Filenames are in Deliverables with every other export, not in the
     * repo, the same as the pictures.
     */
    /*
     * Sections whose slot holds a frame of several pictures arranged by
     * hand -- product screens drifting past each other, the cover generator
     * over its mountain. The page wants one picture of the whole
     * arrangement, so Figma renders that frame, rather than this fetching
     * each bitmap inside it and laying none of them out.
     */
    composed: ["51:27342"],
    /*
     * Sections whose picture is an export rather than anything Figma can
     * render -- here the cover generator. It IS built in the file now, out
     * of the Tool/ set with the cover it makes beside it, and for a moment
     * this was `composed` on the strength of that. But the cover art is a
     * shader, and a shader is the one thing Figma will not hand over: the
     * render came back with the duotoned farmland flat and the dither gone.
     * So it is an export again, taken from the file by hand with the shader
     * baked in, and it stands in for the whole section -- cut to nothing,
     * uploaded as it is, only brought down to MAX_WIDTH if it is larger.
     */
    stills: {
      "53:28871": "portfolio--watershed--guide-cover-generator.png",
    },
    videos: {
      /* The social grid: the Scope 3 cover, the Burton card, the
         Thanksgiving card. The export is named for the frame in the file
         next door, but its frames are these three. */
      "53:29179": "personal--portfolio-work-watershed-grid-loop.mp4",
      /* The Wrapper that draws the Summit identity, tiled. */
      "1:4219": "personal--portfolio-work-watershed-summit.mp4",
    },
    /*
     * Sections that close on something other than their usual gap. The file
     * pads nearly every section by the same 208, which the page already
     * draws as each block's own spacer, so that is left unset; only a
     * section the file sets tighter or looser is named here, by the step
     * its padding is (80 is "l", 128 "xl", 208 "2xl").
     */
    spaceAfter: {
      /* The Summit billboard, and the pair of pictures under it: the three
         run together as one group, 80 apart. */
      "80:27553": "l",
      "66:35124": "l",
    },
  },
};

const WRITE = process.argv.includes("--write");
const argValue = (flag) => {
  const i = process.argv.indexOf(flag);
  return i === -1 ? null : process.argv[i + 1];
};

const SLUG = argValue("--case");
if (!SLUG || !CASES[SLUG]) {
  console.error(
    `Which case study? --case <slug>, one of: ${Object.keys(CASES).join(", ")}\n` +
      "  node scripts/content/sync-case-study.mjs --case watershed",
  );
  process.exit(1);
}
const CASE = CASES[SLUG];
const FILE = CASE.file;
const FRAME = CASE.frame;
const NAME = CASE.name;
const LIVE = CASE.live ?? null;
/* A site comp that is pictures rather than a frame of the real site. */
const COMP = CASE.comp ?? null;
/* Sections drawn as one picture of a frame, rather than picture by picture. */
const COMPOSED = new Set(CASE.composed ?? []);

/* Sections whose closing gap is set rather than left to the block. */
const SPACE_AFTER = CASE.spaceAfter ?? {};

/* Sections whose picture comes from a file rather than from the frame. */
const STILLS = {};
for (const [id, rel] of Object.entries(CASE.stills ?? {})) {
  const abs = path.isAbsolute(rel) ? rel : path.join(DELIVERABLES, rel);
  if (fs.existsSync(abs)) STILLS[id] = abs;
  else console.log(`!  ${id}: no ${rel} yet; the section is read from the file.`);
}

/*
 * Sections that play rather than sit still, by section id, resolved against
 * Deliverables. One whose mp4 is not on disk is dropped here rather than
 * failing later: the section then renders as the still it already was, and
 * the plan says the export is missing.
 */
const VIDEOS = {};
const videosWanted = Object.entries(CASE.videos ?? {});
for (const [id, rel] of videosWanted) {
  const abs = path.isAbsolute(rel) ? rel : path.join(DELIVERABLES, rel);
  if (fs.existsSync(abs)) VIDEOS[id] = abs;
  else console.log(`!  ${id}: no ${rel} yet; the section stays a still.`);
}

/* Alt text, by the hash of the picture it describes (or, for a place Figma
   renders, by that place's node id). */
const ALT_FILE = path.join(import.meta.dirname, CASE.alt);
const ALT = fs.existsSync(ALT_FILE) ? JSON.parse(fs.readFileSync(ALT_FILE, "utf8")) : {};

const OUT = argValue("--out") || path.join(os.tmpdir(), "case-study-sync", SLUG);
fs.mkdirSync(OUT, { recursive: true });

const FIGMA_TOKEN = process.env.FIGMA_ACCESS_TOKEN;
if (!FIGMA_TOKEN) {
  console.error("No FIGMA_ACCESS_TOKEN. See .env.example.");
  process.exit(1);
}
const sanityToken = process.env.SANITY_API_WRITE_TOKEN;
if (WRITE && !sanityToken) {
  console.error("No SANITY_API_WRITE_TOKEN. See .env.example.");
  process.exit(1);
}

async function figma(endpoint) {
  const res = await fetch(`https://api.figma.com/v1${endpoint}`, {
    headers: { "X-Figma-Token": FIGMA_TOKEN },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Figma ${res.status} on ${endpoint}${body ? ` -- ${body.slice(0, 300)}` : ""}`);
  }
  return res.json();
}

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "nexjv4lx",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2026-07-15",
  useCdn: false,
  ...(sanityToken ? { token: sanityToken } : {}),
});

const sha1 = (buf) => createHash("sha1").update(buf).digest("hex");
/* Keys that are the same on every run, so a re-run moves nothing it did not
   have to and the Studio's history reads as edits, not as a new page. */
const keyOf = (...parts) => sha1(Buffer.from(parts.join(":"))).slice(0, 12);

/* ------------------------------------------------------------------ walk */

const shown = (node) => node.visible !== false;

function walk(node, visit) {
  if (!shown(node)) return;
  if (visit(node) === false) return;
  for (const child of node.children || []) walk(child, visit);
}

/** The fill on top that can be seen: what the place actually shows. */
function topFill(node) {
  const fills = (node.fills || []).filter((f) => f.visible !== false && (f.opacity ?? 1) > 0);
  return fills.length ? fills[fills.length - 1] : null;
}

/**
 * The places in an image section, in the file's order.
 *
 * A section listed in the case's `composed` is one place: the frame its
 * slot holds, rendered whole. Everything else is walked for its pictures.
 */
function placesIn(section) {
  if (STILLS[section.id]) return [{ id: section.id, kind: "file", size: null }];
  if (COMPOSED.has(section.id)) {
    let found = null;
    walk(section, (node) => {
      if (found) return false;
      if (node !== section && node.type === "FRAME" && (node.children || []).length > 1) {
        found = node;
        return false;
      }
      return true;
    });
    if (found) {
      const box = found.absoluteBoundingBox;
      return [
        {
          id: found.id,
          kind: "composed",
          size: box ? { width: box.width, height: box.height } : null,
        },
      ];
    }
    console.log(`!  ${section.id}: listed as composed, but no frame of parts in it.`);
  }
  const places = [];
  walk(section, (node) => {
    if (node === section) return true;
    const box = node.absoluteBoundingBox;
    const size = box ? { width: box.width, height: box.height } : null;
    /* A place somebody has put a frame of pictures into. */
    if (node.name === "Content" && node.children?.length) {
      places.push({ id: node.id, kind: "composed", size });
      return false;
    }
    const fill = topFill(node);
    if (node.name === "Image Placeholder" || fill?.type === "IMAGE" || fill?.type === "VIDEO") {
      const kind = fill?.type === "IMAGE" ? "image" : fill?.type === "VIDEO" ? "video" : "empty";
      places.push({ id: node.id, kind, size, fill });
      return false;
    }
    return true;
  });
  return places;
}

function textsIn(node) {
  const out = [];
  walk(node, (n) => {
    if (n.type === "TEXT") out.push({ name: n.name, text: n.characters ?? "", under: null });
    return true;
  });
  return out;
}

/* ------------------------------------------------------------- pictures */

async function download(url, file) {
  if (fs.existsSync(file)) return fs.readFileSync(file);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not fetch a picture (${res.status})`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(file, buf);
  return buf;
}

/* The widest a cut picture is kept. The page never asks Sanity for more than
   2560 across; this leaves room over that and keeps uploads sensible. */
const MAX_WIDTH = 3600;

/**
 * Cut a placed bitmap to its place, the way the file shows it.
 * Returns the bytes to upload and whether they are the file's own.
 */
async function cut(buf, place) {
  const meta = await sharp(buf).metadata();
  const W = meta.width;
  const H = meta.height;
  const want = place.size.width / place.size.height;
  let region;
  const t = place.fill.imageTransform;
  if (place.fill.scaleMode === "STRETCH" && t) {
    /* A crop: the transform is the part of the picture the place looks at,
       in fractions of the picture. */
    region = { left: t[0][2] * W, top: t[1][2] * H, width: t[0][0] * W, height: t[1][1] * H };
  } else if (W / H > want) {
    const width = H * want;
    region = { left: (W - width) / 2, top: 0, width, height: H };
  } else {
    const height = W / want;
    region = { left: 0, top: (H - height) / 2, width: W, height };
  }
  region = {
    left: Math.max(0, Math.round(region.left)),
    top: Math.max(0, Math.round(region.top)),
    width: Math.round(region.width),
    height: Math.round(region.height),
  };
  region.width = Math.min(region.width, W - region.left);
  region.height = Math.min(region.height, H - region.top);

  const whole = region.width >= W * 0.995 && region.height >= H * 0.995;
  if (whole && W <= MAX_WIDTH + 600) {
    return { bytes: buf, own: true, width: W, height: H, ext: meta.format === "png" ? "png" : "jpg" };
  }
  let img = sharp(buf).extract(region);
  if (region.width > MAX_WIDTH) img = img.resize({ width: MAX_WIDTH });
  const bytes =
    meta.format === "png" && meta.hasAlpha
      ? await img.png().toBuffer()
      : await img.jpeg({ quality: 90, mozjpeg: true }).toBuffer();
  const after = await sharp(bytes).metadata();
  return {
    bytes,
    own: false,
    width: after.width,
    height: after.height,
    ext: meta.format === "png" && meta.hasAlpha ? "png" : "jpg",
  };
}

/** Upload, or reuse the asset already in the dataset with these bytes. */
async function assetFor(bytes, filename) {
  const hash = sha1(bytes);
  const existing = await sanity.fetch(
    `*[_type == "sanity.imageAsset" && sha1hash == $hash][0]._id`,
    { hash },
  );
  if (existing) return { id: existing, how: "reuse" };
  if (!WRITE) return { id: null, how: "upload" };
  const asset = await sanity.assets.upload("image", bytes, { filename });
  return { id: asset._id, how: "upload" };
}

/** An mp4 from disk, uploaded once and found by its hash on later runs. */
async function fileAssetFor(file) {
  const bytes = fs.readFileSync(file);
  const hash = sha1(bytes);
  const found = await sanity.fetch(
    `*[_type == "sanity.fileAsset" && sha1hash == $hash][0]._id`,
    { hash },
  );
  if (found) return { id: found, how: "already up" };
  if (!WRITE) return { id: null, how: "upload" };
  const asset = await sanity.assets.upload("file", bytes, { filename: path.basename(file) });
  return { id: asset._id, how: "upload" };
}

/* ------------------------------------------------------------------ read */

const got = await figma(`/files/${FILE}/nodes?ids=${encodeURIComponent(FRAME)}`);
const entry = got.nodes[FRAME];
if (!entry) throw new Error(`Frame ${FRAME} is not in the file.`);
const frame = entry.document;
const components = entry.components || {};
const variantOf = (node) => components[node.componentId]?.name ?? "";

const sections = (frame.children || []).filter(shown);
const plan = [];
for (const section of sections) {
  const layout = /Layout=([^,]+)/.exec(variantOf(section))?.[1]?.trim() ?? "";
  if (section.name === "TextRow") {
    const texts = textsIn(section);
    const body = texts.find((t) => t.name === "Body") ?? texts[texts.length - 1];
    const head = texts.find((t) => t !== body);
    plan.push({
      section,
      type: "text",
      overline: head?.text.trim() || null,
      paragraphs: (body?.text ?? "").split(/\n+/).map((p) => p.trim()).filter(Boolean),
    });
  } else if (section.name === "ImageSection") {
    const shape = /^Full Viewport/i.test(layout)
      ? "fullViewport"
      : /Asymm/i.test(layout)
        ? "asymm"
        : /^Grid 2-Up/i.test(layout)
          ? "pair"
          : "full";
    if (!/^(Wrapper|Grid 2-Up|Full Viewport|2-up Asymm)/i.test(layout)) {
      console.log(`!  ${section.id}: an image layout this does not know ("${layout}"); set across the container.`);
    }
    plan.push({ section, type: "images", layout, shape, places: placesIn(section) });
  } else if (section.name === "SiteCompSection") {
    /* A live comp needs nothing from the file; a picture one is walked for
       its screens exactly as an image section is. */
    plan.push({ section, type: "sitecomp", places: LIVE ? [] : placesIn(section) });
  } else if (section.name === "CreditGrid") {
    const credits = [];
    walk(section, (node) => {
      const kids = (node.children || []).filter(shown);
      const label = kids.find((k) => k.type === "TEXT" && k.name === "Label");
      const names = kids.find((k) => k.type === "TEXT" && k.name === "Names");
      if (label && names) {
        credits.push({ id: node.id, label: label.characters.trim(), value: names.characters.trim() });
        return false;
      }
      return true;
    });
    plan.push({ section, type: "credits", credits });
  }
}

/* Every bitmap the plan needs, fetched once. The addresses Figma hands back
   are signed and short-lived: they are used here and never written down. */
const refs = new Set();
const renders = [];
for (const step of plan) {
  for (const place of step.places || []) {
    if (place.kind === "image") refs.add(place.fill.imageRef);
    if (place.kind === "composed" || place.kind === "video") renders.push(place);
  }
}
const fills = refs.size ? (await figma(`/files/${FILE}/images`)).meta.images : {};
for (const place of renders) {
  /* A composition is drawn 2400 across in the file and asked for at 3000; a
     still of a video is asked for at twice its place. */
  const scale = place.kind === "composed" ? Math.min(4, 3000 / place.size.width) : 2;
  const res = await figma(
    `/images/${FILE}?ids=${encodeURIComponent(place.id)}&format=jpg&scale=${scale.toFixed(3)}`,
  );
  place.renderUrl = res.images?.[place.id];
}

/* ----------------------------------------------------------------- build */

const body = [];
const missingAlt = [];
const notes = [];
let pictureNo = 0;

async function imageItem(place, step, i, width) {
  const key = keyOf(step.section.id, "item", i);
  const base = { _type: "image", _key: key, ...(width ? { width } : {}) };
  if (place.kind === "empty") return { ...base, alt: "" };

  pictureNo += 1;
  const no = String(pictureNo).padStart(2, "0");
  let bytes, ext, dims, altKey, how;
  if (place.kind === "file") {
    /* An export standing in for the section. It is already the picture the
       page should show, so it is not cut to anything -- only brought down
       if it is wider than the most the page ever asks for. */
    const original = fs.readFileSync(STILLS[place.id]);
    const meta = await sharp(original).metadata();
    ext = meta.format === "png" ? "png" : "jpg";
    if (meta.width > MAX_WIDTH) {
      const made = sharp(original).resize({ width: MAX_WIDTH });
      bytes = await (ext === "png" ? made.png() : made.jpeg({ quality: 88 })).toBuffer();
      const after = await sharp(bytes).metadata();
      dims = `${after.width}x${after.height}`;
      how = `from ${path.basename(STILLS[place.id])}, down from ${meta.width}`;
    } else {
      bytes = original;
      dims = `${meta.width}x${meta.height}`;
      how = `from ${path.basename(STILLS[place.id])}`;
    }
    altKey = sha1(bytes);
  } else if (place.kind === "image") {
    const ref = place.fill.imageRef;
    altKey = ref;
    if (!fills[ref]) throw new Error(`Figma has no bitmap for ${ref} (${place.id}).`);
    const original = await download(fills[ref], path.join(OUT, `fill-${ref}`));
    if (step.shape === "asymm") {
      const meta = await sharp(original).metadata();
      bytes = original;
      ext = meta.format === "png" ? "png" : "jpg";
      dims = `${meta.width}x${meta.height}`;
      how = "whole";
    } else {
      const made = await cut(original, place);
      bytes = made.bytes;
      ext = made.ext;
      dims = `${made.width}x${made.height}`;
      how = made.own ? "whole" : "cut";
      /* Twice the place, or the most the page ever asks Sanity for. */
      const drawn = Math.min(place.size.width * 2, 2560);
      if (made.width < drawn) notes.push(`${no}: ${made.width}px across, short of ${Math.round(drawn)} for a sharp screen`);
    }
  } else {
    altKey = place.id;
    if (!place.renderUrl) throw new Error(`Figma would not render ${place.id}.`);
    const file = path.join(OUT, `render-${place.id.replace(/[^a-z0-9]+/gi, "_")}.jpg`);
    bytes = await download(place.renderUrl, file);
    const meta = await sharp(bytes).metadata();
    ext = "jpg";
    dims = `${meta.width}x${meta.height}`;
    how = place.kind === "video" ? "still of a video" : "rendered";
    if (place.kind === "video") notes.push(`${no}: a video in the file; this is a still of it`);
  }
  const filename = `${NAME}-${no}.${ext}`;
  fs.writeFileSync(path.join(OUT, filename), bytes);
  const asset = await assetFor(bytes, filename);
  const alt = ALT[altKey] ?? "";
  if (!alt) missingAlt.push(`${no}  ${altKey}`);
  place.report = `${no} ${how} ${dims} ${asset.how}`;
  return {
    ...base,
    alt,
    ...(asset.id ? { asset: { _type: "reference", _ref: asset.id } } : {}),
  };
}

for (const step of plan) {
  const _key = keyOf(step.section.id);
  if (step.type === "text") {
    body.push({
      _type: "textSection",
      _key,
      ...(step.overline ? { overline: step.overline } : {}),
      body: step.paragraphs.map((text, i) => ({
        _type: "block",
        _key: keyOf(step.section.id, "p", i),
        style: "normal",
        markDefs: [],
        children: [{ _type: "span", _key: keyOf(step.section.id, "s", i), text, marks: [] }],
      })),
    });
  } else if (step.type === "images" && VIDEOS[step.section.id]) {
    /* The file's render of the first place is the poster; the mp4 plays
       over it. A section whose export is missing never reaches here -- it
       was dropped from VIDEOS above and renders as the still it was. */
    const abs = VIDEOS[step.section.id];
    const poster = await imageItem(step.places[0], step, 0);
    delete poster.width;
    const video = await fileAssetFor(abs);
    notes.push(`${step.section.id}: plays ${path.basename(abs)} (${video.how})`);
    body.push({
      _type: "videoLoop",
      _key,
      width: "full",
      poster,
      ...(video.id ? { video: { _type: "file", asset: { _type: "reference", _ref: video.id } } } : {}),
    });
  } else if (step.type === "images") {
    const items = [];
    for (const [i, place] of step.places.entries()) {
      items.push(await imageItem(place, step, i, step.shape === "pair" ? "half" : step.shape === "full" ? "full" : undefined));
    }
    body.push({
      _type: "mediaGrid",
      _key,
      layout: step.shape === "fullViewport" ? "fullViewport" : step.shape === "asymm" ? "asymm" : "grid",
      items,
    });
  } else if (step.type === "sitecomp") {
    if (LIVE) {
      body.push({ _type: "siteCompSection", _key, ...LIVE });
    } else {
      const media = [];
      for (const [i, place] of step.places.entries()) {
        const item = await imageItem(place, step, i);
        /* The block's media is plain images: no width, which is the grid's
           word and means nothing to a comp slot. */
        delete item.width;
        media.push(item);
      }
      body.push({ _type: "siteCompSection", _key, ...COMP, media });
    }
  } else if (step.type === "credits") {
    body.push({
      _type: "creditGrid",
      _key,
      credits: step.credits.map((c) => ({
        _type: "credit",
        _key: keyOf(c.id),
        label: c.label,
        value: c.value,
      })),
    });
  }
  const space = SPACE_AFTER[step.section.id];
  if (space && body.at(-1)?._key === _key) body.at(-1).spaceAfter = space;
}

/* ------------------------------------------------------------------ plan */

console.log(`${sections.length} sections in the frame, ${body.length} in the body.\n`);
for (const step of plan) {
  const id = step.section.id.padEnd(8);
  if (step.type === "text") {
    const words = step.paragraphs.join(" ").split(/\s+/).length;
    console.log(`${id} text      "${step.overline ?? ""}" + ${step.paragraphs.length} paragraph(s), ${words} words`);
  } else if (step.type === "images") {
    const plays = VIDEOS[step.section.id];
    console.log(
      plays
        ? `${id} video     ${step.layout}, playing ${path.basename(plays)}`
        : `${id} images    ${step.layout}`,
    );
    for (const place of step.places) {
      console.log(`           ${place.kind === "empty" ? "-- empty place" : (place.report ?? "")}`);
    }
  } else if (step.type === "sitecomp") {
    if (LIVE) {
      console.log(`${id} site comp live: ${LIVE.liveUrl} at ${LIVE.liveHeight} tall`);
    } else {
      console.log(`${id} site comp ${COMP?.variant ?? "?"}, ${step.places.length} screen(s)`);
      for (const place of step.places) {
        console.log(`           ${place.kind === "empty" ? "-- empty place" : (place.report ?? "")}`);
      }
    }
  } else if (step.type === "credits") {
    console.log(`${id} credits   ${step.credits.map((c) => c.label).join(" / ")}`);
  }
}
if (notes.length) console.log(`\nWorth knowing:\n  ${notes.join("\n  ")}`);
if (missingAlt.length) console.log(`\nNo alt text yet (${CASE.alt}):\n  ${missingAlt.join("\n  ")}`);
console.log(`\nPictures are in ${OUT}`);

if (!WRITE) {
  console.log("\nThe plan only. Run again with --write to apply it.");
  process.exit(0);
}

/* ----------------------------------------------------------------- write */

const docs = await sanity
  .withConfig({ perspective: "raw" })
  .fetch(`*[_type == "project" && slug.current == $slug]`, { slug: SLUG });
if (!docs.length) throw new Error(`No project with the slug "${SLUG}".`);
const draft = docs.find((d) => d._id.startsWith("drafts."));
if (draft) {
  await sanity.patch(draft._id).set({ body }).commit();
  console.log(`\nWrote the body of ${draft._id}.`);
} else {
  /* Published and no draft: make the draft the Studio would have made, so
     the published page stays as it is until Publish is pressed. */
  const published = docs[0];
  const { _rev, _updatedAt, _createdAt, ...rest } = published;
  await sanity.createOrReplace({ ...rest, _id: `drafts.${published._id}`, body });
  console.log(`\nMade drafts.${published._id} with the new body. The published page is unchanged.`);
}
