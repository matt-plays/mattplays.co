/**
 * A case study, read out of its Figma file and written to Sanity.
 *
 *   wedding     Case Study — Sarah & Matt Wedding   ULyAV6KJiWgtP8Ufbtuwx6, frame 1:7989
 *   watershed   Case Study — Watershed              sbHRIYkcBgwjzf6scrouXi, frame 1:4053
 *
 * Which one is the first word after the script's name; what is known about
 * each is PROJECTS, below. A new case study drawn the same way is one more
 * entry there and an alt file beside this one.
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
 *   SiteCompSection    -> siteCompSection; a run of them is one section, and
 *                         each slot is one of its screens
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
 *                     still of it -- unless the video itself is named
 *                     (below), and then the place gets the video, looping,
 *                     with that still as its poster.
 *
 * VIDEOS
 * Figma will not hand a video back, and over this API it does not even say
 * that a place holds one: the fill arrives as an image, the video's first
 * frame. So a video is named by its place, in
 * content/<project>-case-study.local.json -- which is not in the repo,
 * because the path is somebody's own disk:
 *
 *   { "videos": { "<the place's node id>": "/absolute/path/to/the.mp4" } }
 *
 * The id is the place's own (select it in Figma; it is the node-id in the
 * link, with the instance path in front). A name that matches no place stops
 * the run rather than being passed over.
 *
 * SITE COMPS
 * A slot (a layer named Visual: one in Desktop, two in Tablet + Mobile) holds
 * a picture of a comp, and how the slot cuts it is part of the design -- a
 * fill, a fit over the slot's own colour, a crop, sometimes several pictures
 * laid over each other. So a slot is not cut here: Figma draws it, at twice
 * its size, and that drawing is the screen. It is a PNG because the slot has
 * round corners, and outside them there should be nothing.
 *
 * Which slots fade is the page's own list, by the section's variant
 * (components/blocks/SiteCompSection). The plan says what the frame's Comp
 * Fade is on each, so the two can be read against each other.
 *
 * THE CARD
 * The project's own three pictures -- the hero, and the two thumbnails the
 * work grid swaps between -- are the two sixteen-by-nine frames at the top of
 * the file's Images frame (the project's `card`), drawn 2400 across. The hero and the primary
 * thumbnail are one picture: the case study's hero is drawn from the primary
 * thumbnail, and the list, the grid and the menu read nothing else.
 *
 * Alt text cannot be read out of a picture, so it is kept beside this script
 * (<project>-case-study-alt.json), by the picture's hash, or by the node's id
 * for anything Figma draws. A
 * picture with none is listed at the end of the plan and goes up with an
 * empty alt.
 *
 * It writes the DRAFT of the project and nothing else: the published page,
 * if there is one, does not change until someone presses Publish.
 *
 *   node scripts/content/sync-case-study.mjs watershed            # the plan
 *   node scripts/content/sync-case-study.mjs watershed --write    # apply it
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
const envFile = path.join(ROOT, ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

/*
 * What is known about each case study.
 *
 *   file, frame   the Figma file, and the frame in it that is the page
 *   slug          the project in Sanity
 *   name          what its pictures are called once they are uploaded
 *   compVariant   the site comp section's variant: its colour, and which of
 *                 its slots fade (styles/sections.css,
 *                 components/blocks/SiteCompSection)
 *   card          the hero and the two thumbnails: the sixteen-by-nine frames
 *                 at the top of the file's Images frame, drawn this wide
 */
const PROJECTS = {
  wedding: {
    file: "ULyAV6KJiWgtP8Ufbtuwx6",
    frame: "1:7989",
    slug: "our-wedding",
    name: "personal--portfolio-work-our-wedding",
    compVariant: "wedding",
    card: { primary: "10:9287", secondary: "17:6570", width: 2400 },
  },
  watershed: {
    file: "sbHRIYkcBgwjzf6scrouXi",
    frame: "1:4053",
    slug: "watershed",
    name: "personal--portfolio-work-watershed",
    compVariant: "watershed",
    card: { primary: "34:22634", secondary: "9:12785", width: 2400 },
  },
};

const PROJECT = process.argv[2];
if (!PROJECTS[PROJECT]) {
  console.error(`Which case study? One of: ${Object.keys(PROJECTS).join(", ")}.`);
  process.exit(1);
}
const {
  file: FILE,
  frame: FRAME,
  slug: SLUG,
  name: NAME,
  compVariant: COMP_VARIANT,
  card: CARD,
} = PROJECTS[PROJECT];

/* Alt text, by the hash of the picture it describes (or, for a place Figma
   renders, by that place's node id). */
const ALT_FILE = `${PROJECT}-case-study-alt.json`;
const ALT = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, ALT_FILE), "utf8"));

/* Where the videos the file shows are on this machine, by place. See VIDEOS. */
const LOCAL = path.join(ROOT, "content", `${PROJECT}-case-study.local.json`);
const VIDEOS = fs.existsSync(LOCAL) ? (JSON.parse(fs.readFileSync(LOCAL, "utf8")).videos ?? {}) : {};

const WRITE = process.argv.includes("--write");
const argValue = (flag) => {
  const i = process.argv.indexOf(flag);
  return i === -1 ? null : process.argv[i + 1];
};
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

/** The places in an image section, in the file's order. */
function placesIn(section) {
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

/* A placed bitmap is kept between runs: its name is its hash, so the file on
   disk cannot be out of date. Anything Figma draws is fetched afresh, since
   the layers behind it can have changed. */
async function download(url, file, fresh = false) {
  if (!fresh && fs.existsSync(file)) return fs.readFileSync(file);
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

/** The same, for a file that is not a picture. */
async function fileFor(bytes, filename, contentType) {
  const hash = sha1(bytes);
  const existing = await sanity.fetch(
    `*[_type == "sanity.fileAsset" && sha1hash == $hash][0]._id`,
    { hash },
  );
  if (existing) return { id: existing, how: "reuse" };
  if (!WRITE) return { id: null, how: "upload" };
  const asset = await sanity.assets.upload("file", bytes, { filename, contentType });
  return { id: asset._id, how: "upload" };
}

/** A node as Figma draws it: one picture, uploaded or reused like any other. */
async function drawn(id, { scale, format, filename }) {
  const res = await figma(
    `/images/${FILE}?ids=${encodeURIComponent(id)}&format=${format}&scale=${Number(scale).toFixed(3)}`,
  );
  const url = res.images?.[id];
  if (!url) throw new Error(`Figma would not draw ${id}.`);
  const bytes = await download(url, path.join(OUT, filename), true);
  const meta = await sharp(bytes).metadata();
  const asset = await assetFor(bytes, filename);
  return { asset, dims: `${meta.width}x${meta.height}` };
}

const imageOf = (asset, alt, extra = {}) => ({
  _type: "image",
  ...extra,
  alt,
  ...(asset.id ? { asset: { _type: "reference", _ref: asset.id } } : {}),
});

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
    /* A run of these is one section on the page, in one band of colour. Its
       screens are the slots, in the file's order. */
    const fade =
      Object.entries(section.componentProperties || {}).find(([name]) => /^Comp Fade/i.test(name))?.[1]
        ?.value === true;
    const slots = [];
    walk(section, (node) => {
      if (node === section || node.name !== "Visual") return true;
      slots.push({ id: node.id, layout, fade });
      return false;
    });
    const last = plan[plan.length - 1];
    if (last?.type === "sitecomp") last.slots.push(...slots);
    else plan.push({ section, type: "sitecomp", slots });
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
  if (place.kind === "image") {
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
    bytes = await download(place.renderUrl, file, true);
    const meta = await sharp(bytes).metadata();
    ext = "jpg";
    dims = `${meta.width}x${meta.height}`;
    how = place.kind === "video" ? "still of a video" : "rendered";
  }
  place.no = no;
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

/**
 * A video place: the video, looping, over the still Figma drew of it -- or
 * just that still, when nobody has said where the video is.
 */
const placed = new Set();
async function loopItem(place, still) {
  const file = VIDEOS[place.id];
  placed.add(place.id);
  if (!file) {
    notes.push(
      `${place.no}: a video in the file; this is a still of it. Name the video for ${place.id} in content/${path.basename(LOCAL)} to have it play`,
    );
    return still;
  }
  if (!fs.existsSync(file)) throw new Error(`The video named for ${place.id} is not there: ${path.basename(file)}`);
  const bytes = fs.readFileSync(file);
  const ext = path.extname(file).slice(1).toLowerCase() || "mp4";
  const asset = await fileFor(bytes, `${NAME}-${place.no}.${ext}`, `video/${ext === "mov" ? "quicktime" : ext}`);
  place.report += `, the poster of ${path.basename(file)} (${(bytes.length / 1e6).toFixed(1)} MB, ${asset.how})`;
  const ref = (id) => ({ asset: { _type: "reference", _ref: id } });
  return {
    _type: "videoLoop",
    _key: still._key,
    ...(still.width ? { width: still.width } : {}),
    ...(asset.id ? { video: { _type: "file", ...ref(asset.id) } } : {}),
    ...(still.asset ? { poster: { _type: "image", asset: still.asset } } : {}),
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
  } else if (step.type === "images") {
    const items = [];
    for (const [i, place] of step.places.entries()) {
      const item = await imageItem(place, step, i, step.shape === "pair" ? "half" : step.shape === "full" ? "full" : undefined);
      items.push(place.kind === "video" || VIDEOS[place.id] ? await loopItem(place, item) : item);
    }
    body.push({
      _type: "mediaGrid",
      _key,
      layout: step.shape === "fullViewport" ? "fullViewport" : step.shape === "asymm" ? "asymm" : "grid",
      items,
    });
  } else if (step.type === "sitecomp") {
    const media = [];
    for (const [i, slot] of step.slots.entries()) {
      const no = String(i + 1).padStart(2, "0");
      const pic = await drawn(slot.id, { scale: 2, format: "png", filename: `${NAME}-comp-${no}.png` });
      const alt = ALT[slot.id] ?? "";
      if (!alt) missingAlt.push(`comp ${no}  ${slot.id}`);
      slot.report = `comp ${no} ${slot.layout}, ${slot.fade ? "Comp Fade on" : "no fade"}: drawn ${pic.dims} ${pic.asset.how}`;
      media.push(imageOf(pic.asset, alt, { _key: keyOf(slot.id) }));
    }
    body.push({ _type: "siteCompSection", _key, variant: COMP_VARIANT, media });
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
}

const unplaced = Object.keys(VIDEOS).filter((id) => !placed.has(id));
if (unplaced.length) {
  throw new Error(`content/${path.basename(LOCAL)} names a video for a place that is not in the frame: ${unplaced.join(", ")}`);
}

/* The card: the hero and the two thumbnails. */
const cardFrames = await figma(
  `/files/${FILE}/nodes?ids=${encodeURIComponent(`${CARD.primary},${CARD.secondary}`)}&depth=1`,
);
const card = {};
for (const slot of ["primary", "secondary"]) {
  const id = CARD[slot];
  const box = cardFrames.nodes[id]?.document?.absoluteBoundingBox;
  if (!box) throw new Error(`The ${slot} thumbnail's frame (${id}) is not in the file.`);
  const pic = await drawn(id, {
    scale: CARD.width / box.width,
    format: "jpg",
    filename: `${NAME}-thumb-${slot}.jpg`,
  });
  const alt = ALT[id] ?? "";
  if (!alt) missingAlt.push(`${slot} thumbnail  ${id}`);
  card[slot] = { image: imageOf(pic.asset, alt), report: `drawn ${pic.dims} ${pic.asset.how}` };
}
const cardFields = {
  heroVisual: card.primary.image,
  primaryThumbnail: card.primary.image,
  secondaryThumbnail: card.secondary.image,
};

/* ------------------------------------------------------------------ plan */

console.log(`${sections.length} sections in the frame, ${body.length} in the body.\n`);
for (const step of plan) {
  const id = step.section.id.padEnd(8);
  if (step.type === "text") {
    const words = step.paragraphs.join(" ").split(/\s+/).length;
    console.log(`${id} text      "${step.overline ?? ""}" + ${step.paragraphs.length} paragraph(s), ${words} words`);
  } else if (step.type === "images") {
    console.log(`${id} images    ${step.layout}`);
    for (const place of step.places) {
      console.log(`           ${place.kind === "empty" ? "-- empty place" : place.report}`);
    }
  } else if (step.type === "sitecomp") {
    console.log(`${id} site comp "${COMP_VARIANT}"`);
    for (const slot of step.slots) console.log(`           ${slot.report}`);
  } else if (step.type === "credits") {
    console.log(`${id} credits   ${step.credits.map((c) => c.label).join(" / ")}`);
  }
}
console.log(`\ncard     hero + primary thumbnail   ${card.primary.report}`);
console.log(`         secondary thumbnail        ${card.secondary.report}`);
if (notes.length) console.log(`\nWorth knowing:\n  ${notes.join("\n  ")}`);
if (missingAlt.length) console.log(`\nNo alt text yet (${ALT_FILE}):\n  ${missingAlt.join("\n  ")}`);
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
  await sanity.patch(draft._id).set({ body, ...cardFields }).commit();
  console.log(`\nWrote the body, the hero and the thumbnails of ${draft._id}.`);
} else {
  /* Published and no draft: make the draft the Studio would have made, so
     the published page stays as it is until Publish is pressed. */
  const published = docs[0];
  const { _rev, _updatedAt, _createdAt, ...rest } = published;
  await sanity.createOrReplace({ ...rest, _id: `drafts.${published._id}`, body, ...cardFields });
  console.log(`\nMade drafts.${published._id} with the new body and card. The published page is unchanged.`);
}
