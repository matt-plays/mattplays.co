/**
 * One-off: put Watershed and Our Wedding at the top of the work list.
 *
 * Two case studies exist in Figma and nowhere else:
 *
 *   Case Study — Watershed        sbHRIYkcBgwjzf6scrouXi, Hero 1:4054
 *   Case Study — Sarah & Matt     ULyAV6KJiWgtP8Ufbtuwx6, Hero 1:7990
 *
 * They are the two most recent pieces of work, so they go first and second
 * and everything that is in the list already moves down two. Order is a
 * plain number on the project (1 = first), read by the work grid, the
 * project list and the menu alike, so moving them is this one field.
 *
 * Everything written here is drawn from the two Figma files: the titles and
 * summaries are the heroes' own text, the roles are read off each file's
 * credit grid, and the colours are the project colour each hero's band is
 * painted with. The hero pictures are the images those heroes carry,
 * exported at 2400 wide into the portfolio's Deliverables folder.
 *
 * Both pages are still being drawn, so neither gets a body. They will stand
 * in the grid and open on a hero with nothing under it until the blocks are
 * written, which is the point: the list is right now, and the pages fill in.
 *
 * It writes to the production dataset, so it needs a token with Editor
 * rights (SANITY_API_WRITE_TOKEN, as .env.example describes).
 *
 *   node scripts/content/seed-watershed-and-wedding.mjs              # dry run
 *   node scripts/content/seed-watershed-and-wedding.mjs --write      # apply
 *   node scripts/content/seed-watershed-and-wedding.mjs --write --draft
 *
 * --draft writes the two projects as `drafts.`, which the site never
 * queries: they are visible only in the Studio until someone presses
 * Publish. Without it they are published documents and appear on the site
 * as soon as it next fetches. The renumbering of the twelve projects that
 * are already there is a published change either way -- a draft order would
 * not move anything -- but it is only the order field, and it is reversible
 * by running this again after editing the numbers.
 *
 * Re-running is safe. A project is matched by slug: one that already exists
 * is patched rather than duplicated, and its picture is only uploaded again
 * with --force-images.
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

const WRITE = process.argv.includes("--write");
const DRAFT = process.argv.includes("--draft");
const FORCE_IMAGES = process.argv.includes("--force-images");

const token = process.env.SANITY_API_WRITE_TOKEN;
if (!token && WRITE) {
  console.error(
    "No SANITY_API_WRITE_TOKEN. Make one with Editor rights at\n" +
      "https://sanity.io/manage, then either put it in .env.local or pass it\n" +
      "on the command line. See .env.example.",
  );
  process.exit(1);
}

/* The token is only handed over when there is something to write. A dry
   run reads published documents, which the dataset serves to anyone, so it
   prints the plan whether the token is missing, expired or pointed at the
   wrong project -- which is the one moment you most want to see the plan. */
const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "nexjv4lx",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2026-07-15",
  ...(WRITE ? { token } : {}),
  useCdn: false,
});

/* Where the hero exports live: the portfolio's Deliverables folder, named
   the way everything else there is (see the three magic folders). They are
   not in the repo -- no project picture is. */
const DELIVERABLES =
  "/Users/mattplays/Library/CloudStorage/Dropbox/Personal/2026/Portfolio/Deliverables";

/*
 * The wedding's hero band is painted with a flat fill in its file, not with
 * a project/<slug> variable, so unlike every other project it has no dark
 * twin to read. This is one derived from its light colour the way the others
 * were -- same hue, held down to the depth the other darks sit at -- so that
 * dark mode has something to show rather than a pale pink hero.
 *
 * It is a stand-in for a colour Matt picks, not a colour anyone chose.
 * Change it here, or in the Studio, and nothing else has to move.
 */
const WEDDING_DARK_IS_A_GUESS = "#4A221C";

const PROJECTS = [
  {
    order: 1,
    slug: "watershed",
    title: "Watershed",
    description:
      "Brand design and design engineering for a climate tech company: key pages, product launches, and flagship programs",
    /* The credit grid's own words: its first column is Brand Design and its
       scope ends on Design Engineering. */
    roles: "Brand Design, Design Engineering",
    /* project/watershed in the Watershed file, both of its modes. */
    color: "#C1D2FE",
    colorDark: "#13224A",
    image: {
      file: path.join(DELIVERABLES, "personal--portfolio-work-watershed-hero.jpg"),
      alt: "Watershed product screens: an emissions breakdown, a California SB261 report draft, and a Generate AI Draft button",
    },
  },
  {
    order: 2,
    slug: "our-wedding",
    title: "Our Wedding",
    description:
      "A wedding identity and website for our August 2026 celebration in Lancaster, PA, designed and built by the groom",
    roles: "Design & Development",
    color: "#EAC5C0",
    colorDark: WEDDING_DARK_IS_A_GUESS,
    image: {
      file: path.join(DELIVERABLES, "personal--portfolio-work-our-wedding-hero.jpg"),
      alt: "Letterpress wedding invitations for Sarah Petrokonis and Matt Plays, scattered across a pale table",
    },
  },
];

const NEW_SLUGS = new Set(PROJECTS.map((p) => p.slug));

const existing = await client.fetch(
  `*[_type == "project"]{_id, "slug": slug.current, title, order,
     "hasImage": defined(primaryThumbnail.asset) || defined(heroVisual.asset)}
   | order(order asc)`,
);

/*
 * Everything that is not one of the two moves down by as many as go in
 * above it. Taken from the list's current order rather than from each
 * project's number, so a gap or a repeat in the numbering comes out of this
 * tidy rather than being carried forward.
 */
const others = existing.filter((p) => !NEW_SLUGS.has(p.slug));
const moves = others
  .map((p, i) => ({ ...p, to: PROJECTS.length + i + 1 }))
  .filter((p) => p.order !== p.to);

console.log(`${existing.length} projects in Sanity.\n`);
for (const p of PROJECTS) {
  const found = existing.find((e) => e.slug === p.slug);
  console.log(
    `${found ? "patch " : "create"} ${p.slug.padEnd(28)} order ${p.order}` +
      (found ? `  (exists as ${found._id})` : ""),
  );
}
for (const m of moves) console.log(`move   ${m.slug.padEnd(28)} ${m.order} -> ${m.to}`);
if (!moves.length) console.log("No project needs renumbering.");

for (const p of PROJECTS) {
  if (!fs.existsSync(p.image.file)) {
    console.log(`\n!  Missing picture for ${p.slug}:\n   ${p.image.file}`);
  }
}

if (!WRITE) {
  console.log("\nDry run. Re-run with --write to apply.");
  process.exit(0);
}

/* Uploading is the only step that cannot be undone by running this again,
   so it is skipped for a project that already has a picture. */
async function pictureFor(p, found) {
  if (found?.hasImage && !FORCE_IMAGES) {
    console.log(`   ${p.slug}: already has a picture, leaving it`);
    return null;
  }
  if (!fs.existsSync(p.image.file)) return null;
  const asset = await client.assets.upload("image", fs.createReadStream(p.image.file), {
    filename: path.basename(p.image.file),
  });
  console.log(`   ${p.slug}: uploaded ${path.basename(p.image.file)} -> ${asset._id}`);
  const image = {
    _type: "image",
    asset: { _type: "reference", _ref: asset._id },
    alt: p.image.alt,
  };
  /* The same picture in both places for now. The hero reads
     primaryThumbnail first and falls back to heroVisual; the list, the grid
     and the menu read primaryThumbnail only, so setting just the hero would
     leave every card for these two blank. A proper card crop can replace
     primaryThumbnail later without touching the hero. */
  return { heroVisual: image, primaryThumbnail: image };
}

console.log("");
for (const p of PROJECTS) {
  const found = existing.find((e) => e.slug === p.slug);
  const picture = await pictureFor(p, found);
  const fields = {
    _type: "project",
    title: p.title,
    slug: { _type: "slug", current: p.slug },
    description: p.description,
    roles: p.roles,
    color: p.color,
    colorDark: p.colorDark,
    order: p.order,
    ...(picture ?? {}),
  };

  if (found) {
    await client.patch(found._id).set(fields).commit();
    console.log(`patched ${found._id}`);
    continue;
  }

  const id = `${DRAFT ? "drafts." : ""}project-${p.slug}`;
  await client.createOrReplace({ _id: id, ...fields });
  console.log(`created ${id}`);
}

if (moves.length) {
  let tx = client.transaction();
  for (const m of moves) tx = tx.patch(m._id, (x) => x.set({ order: m.to }));
  await tx.commit();
  console.log(`\nRenumbered ${moves.length} projects.`);
}

console.log("\nDone.");
if (DRAFT) {
  console.log(
    "The two new projects are drafts: open the Studio and press Publish on\n" +
      "each before they show up on the site.",
  );
}
