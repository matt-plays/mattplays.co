/**
 * One-off: open a changelog entry for the 2026 rebuild.
 *
 * The changelog's last entry is "Constant evolution", 27 January 2025. Since
 * then the site has been rebuilt from Webflow into Next.js and Sanity, which
 * is the largest thing that has happened to it and the one thing the
 * changelog does not mention. This opens that entry.
 *
 * It writes to the production dataset, so it needs a token with Editor
 * rights (SANITY_API_WRITE_TOKEN, as .env.example describes). Nothing here
 * is destructive:
 *
 *   - the entry is written as `drafts.`, which the site never queries, so it
 *     is only ever visible in the Studio until someone presses Publish
 *   - re-running replaces the same draft rather than making a second one
 *   - it touches no entry that already exists
 *
 * Run it from the repo root:
 *
 *   SANITY_API_WRITE_TOKEN=... node scripts/content/seed-changelog-2026-rebuild.mjs
 *
 * The bullets below are drawn from the branch's own history, so they are
 * accurate about what shipped. The prose is Matt's: the entries before this
 * one open with a sentence or two in his voice and then list what changed,
 * and this follows that shape without pretending to be finished copy.
 *
 * The entry has no image. Every other entry has one, so it is worth adding a
 * still of the new home page in the Studio before publishing.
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

const token = process.env.SANITY_API_WRITE_TOKEN;
if (!token) {
  console.error(
    "No SANITY_API_WRITE_TOKEN. Make one with Editor rights at\n" +
      "https://sanity.io/manage, then either put it in .env.local or pass it\n" +
      "on the command line. See .env.example.",
  );
  process.exit(1);
}

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "nexjv4lx",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2026-07-15",
  token,
  useCdn: false,
});

const DRAFT_ID = "drafts.changelogEntry-2026-rebuild";
const SLUG = "new-foundations";

/* The opening, then what changed. One paragraph and then the list is the
   shape every entry before this one takes. */
const OPENING = [
  "Long overdue. The site you're reading has been rebuilt from the ground " +
    "up — off Webflow and onto Next.js and Sanity, redrawn page by page " +
    "against a new Figma file and my own design system. It took the better " +
    "part of a year and it's the piece of work I've learned the most from. " +
    "Here's the shape of it:",
];

const CHANGES = [
  "Rebuilt the site in Next.js 16 and React 19, with case studies, posts " +
    "and this changelog living in Sanity. Layouts and components were drawn " +
    "by hand in Figma first; the colophon has the full stack.",
  "Put the whole site on MPDS, my design system — one set of semantic " +
    "colour, type and spacing tokens shared between the Figma file and the " +
    "stylesheets, so a change in one is a change in the other.",
  "Added light and dark mode. Every surface, every rank of grey and every " +
    "brand colour has a value for each, including the project colours that " +
    "the case studies are painted in.",
  "Rebuilt the home page: a hero that answers the pointer, the gallery " +
    "snaking through its switchbacks, feature rows whose pictures scrub as " +
    "you move across them, a contribution graph wired to GitHub, and a " +
    "pre-footer ring of work that turns once every four minutes.",
  "Gave case studies a hero that opens out of the grid to the full window " +
    "and hands its colour to a sheet behind the page, so the colour stays " +
    "while you read and leaves when the work does. Opening one from " +
    "anywhere on the site fades through to that colour rather than to white.",
  "Built the blog, the contact page and a style guide, and rebuilt the " +
    "About page — bio, values, experience and press, all from the new file.",
  "Took accessibility seriously throughout: colour that meets contrast in " +
    "both modes, every piece of motion gated behind prefers-reduced-motion, " +
    "and alt text written for all 200-odd case study images.",
  "Published a markdown edition of the site for agents and anything else " +
    "that would rather read plain text than a page.",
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

  const doc = {
    _id: DRAFT_ID,
    _type: "changelogEntry",
    title: "New foundations",
    slug: { _type: "slug", current: SLUG },
    date: "2026-12-13",
    body: [...OPENING.map(para), ...CHANGES.map(bullet)],
  };

  await client.createOrReplace(doc);
  console.log(`✓ Draft "${doc.title}" opened (${DRAFT_ID})`);
  console.log("  Read it in the Studio, give it a cover, then Publish.");
}

await seed();
