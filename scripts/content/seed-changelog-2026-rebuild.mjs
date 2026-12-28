/**
 * One-off: open the changelog entry for the 2026 redesign.
 *
 * "A fresh coat (and then some)": the title, the date and the picture of the
 * new home page over the old one are the file's (Portfolio Core 2026,
 * 3813:40296); the copy is the entry's second draft, about why the site was
 * redrawn and what changed. It replaces the entry this
 * script used to open, "New foundations", which told the same story as a move
 * off Webflow and was never written to the dataset.
 *
 * It writes to the production dataset. Nothing here is destructive:
 *
 *   - the entry is written as `drafts.`, which the site never queries, so it
 *     is only ever visible in the Studio until someone presses Publish
 *   - re-running replaces the same draft rather than making a second one
 *   - it touches no entry that already exists
 *
 * Run it from the repo root, either with the Sanity CLI's own sign-in:
 *
 *   npx sanity exec scripts/content/seed-changelog-2026-rebuild.mjs --with-user-token
 *
 * or with a token that has Editor rights (.env.example):
 *
 *   SANITY_API_WRITE_TOKEN=... node scripts/content/seed-changelog-2026-rebuild.mjs
 *
 * The copy follows Matt's own highlights, in his voice. The picture is the frame's own image
 * fill, kept beside this script's content in content/changelog/.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@sanity/client";

const ROOT = process.cwd();

/* .env.local if it is there, so the token need not be typed every time. */
const envFile = path.join(ROOT, ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const config = {
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "nexjv4lx",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2026-07-15",
  useCdn: false,
};

/* A token if one is set; otherwise the client `sanity exec --with-user-token`
   hands over, which is signed in as whoever ran it. */
let client;
if (process.env.SANITY_API_WRITE_TOKEN) {
  client = createClient({ ...config, token: process.env.SANITY_API_WRITE_TOKEN });
} else {
  const { getCliClient } = await import("sanity/cli");
  client = getCliClient(config);
  if (!client.config().token) {
    console.error(
      "No way to write. Run this through\n" +
        "  npx sanity exec scripts/content/seed-changelog-2026-rebuild.mjs --with-user-token\n" +
        "or set SANITY_API_WRITE_TOKEN. See .env.example.",
    );
    process.exit(1);
  }
}

const DRAFT_ID = "drafts.changelogEntry-2026-rebuild";
const SLUG = "a-fresh-coat-and-then-some";
const IMAGE = path.join(ROOT, "content/changelog/a-fresh-coat-and-then-some.png");

const OPENING = [
  "I started this redesign for two reasons: to strengthen my positioning, " +
    "and to show the full breadth of my work—from the timeless craft of my " +
    "early career to the emerging tech I’m implementing now.",
  "The idea was to veer closer to an art gallery. Basic colors, neutral " +
    "type, plenty of room—and the work does the talking. Here’s what changed:",
];

const CHANGES = [
  "Redesigned the homepage top-to-bottom. It highlights my work at a " +
    "glance and gives you a jumping-off point for the deeper dives.",
  "Put the site on MPDS, my design system. One set of variables for color, " +
    "type, and spacing powers this site and every other site I build, so a " +
    "change in Figma or code is a change everywhere.",
  "Created the design and the code in parallel. The process was " +
    "roundtrip-y and seamless—Figma to code and back again.",
  "Added interactive details, like the GitHub-style contribution graph on " +
    "the homepage. It’s connected to real data.",
  "Redesigned dozens of components to restyle the site block by block. Case " +
    "studies are built from those blocks now, so a new page is assembly " +
    "instead of construction.",
  "Added more stats and quotes to the case studies to reinforce the work.",
];

let n = 0;
const key = () => `k${(n += 1)}`;
const span = (text) => ({ _type: "span", _key: key(), text, marks: [] });
const para = (text) => ({
  _type: "block",
  _key: key(),
  style: "normal",
  markDefs: [],
  children: [span(text)],
});
const bullet = (text) => ({
  _type: "block",
  _key: key(),
  style: "normal",
  listItem: "bullet",
  level: 1,
  markDefs: [],
  children: [span(text)],
});

async function seed() {
  const live = await client.fetch(
    `*[_type == "changelogEntry" && slug.current == $slug && !(_id in path("drafts.**"))][0]{ _id, title }`,
    { slug: SLUG },
  );
  if (live) {
    console.error(
      `! A published entry already uses the slug "${SLUG}" (${live._id}).\n` +
        "  Edit that one in the Studio instead of running this.",
    );
    process.exit(1);
  }

  /* Sanity keys an asset by its bytes, so uploading the same file again
     hands back the asset that is already there. */
  const asset = await client.assets.upload("image", fs.createReadStream(IMAGE), {
    filename: path.basename(IMAGE),
  });

  const doc = {
    _id: DRAFT_ID,
    _type: "changelogEntry",
    title: "A fresh coat (and then some)",
    slug: { _type: "slug", current: SLUG },
    date: "2026-12-22",
    image: {
      _type: "image",
      asset: { _type: "reference", _ref: asset._id },
      alt:
        "The redesigned home page, headed “Making brands that look the part”, " +
        "laid over the old one, headed “Design for Brands”.",
      bordered: true,
    },
    body: [...OPENING.map(para), ...CHANGES.map(bullet)],
  };

  await client.createOrReplace(doc);
  console.log(`✓ Draft "${doc.title}" opened (${DRAFT_ID}), image ${asset._id}`);
  console.log("  Read it in the Studio, then Publish.");
}

await seed();
