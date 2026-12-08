/**
 * One-off: give the Help Scout post its cover, and open a draft for the
 * "Rubber duck, builder, teacher" piece.
 *
 * Both of these write to the production dataset, so both need a token with
 * Editor rights (SANITY_API_WRITE_TOKEN, as .env.example describes). Nothing
 * here is destructive:
 *
 *   - the cover is skipped if the post already has a mainImage, unless you
 *     pass --force-cover
 *   - the post is written as `drafts.`, which the site never queries, so it
 *     is only ever visible in the Studio until someone presses Publish
 *   - the image upload is keyed by filename, and re-running replaces the
 *     same draft rather than making a second one
 *
 * Run it from the repo root:
 *
 *   SANITY_API_WRITE_TOKEN=... node scripts/content/seed-rubber-duck-post.mjs
 *
 * The outline is the plan in Notion ("Blog draft: Rubber duck, builder,
 * teacher"): seven sections with a word budget, which is what the body below
 * lays out. The prose is Matt's to write; this only opens the right shape.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@sanity/client";

const ROOT = process.cwd();
const FORCE_COVER = process.argv.includes("--force-cover");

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

/* ----------------------------------------------------------------------
   1. The Help Scout post's cover
   ----------------------------------------------------------------------
   The post has twelve image blocks in its body and an asset on none of
   them, so the index had nothing to draw and fell back to the year tile.
   This is the brand-design still, 2000x1125 -- 16:9, the shape both the
   lead and the tiles are cut to. */
const COVER = {
  slug: "evolving-brand-design-at-help-scout",
  file:
    "/Users/mattplays/Library/CloudStorage/Dropbox/Personal/2026/Portfolio/" +
    "Deliverables/personal--portfolio-blog-help-scout-brand-cover.webp",
  alt: "Help Scout brand work: type, colour chips and the brand foundation decks",
};

async function setCover() {
  const post = await client.fetch(
    `*[_type == "blogPost" && slug.current == $slug][0]{ _id, title, "hasCover": defined(mainImage.asset) }`,
    { slug: COVER.slug },
  );
  if (!post) return console.error(`! No post with slug ${COVER.slug}`);
  if (post.hasCover && !FORCE_COVER) {
    return console.log(`- ${post.title} already has a cover (--force-cover to replace)`);
  }
  if (!fs.existsSync(COVER.file)) return console.error(`! Missing ${COVER.file}`);

  const asset = await client.assets.upload("image", fs.createReadStream(COVER.file), {
    filename: path.basename(COVER.file),
  });
  await client
    .patch(post._id)
    .set({
      mainImage: {
        _type: "image",
        alt: COVER.alt,
        asset: { _type: "reference", _ref: asset._id },
      },
    })
    .commit();
  console.log(`✓ Cover set on "${post.title}" (${asset._id})`);
}

/* ----------------------------------------------------------------------
   2. The draft
   ---------------------------------------------------------------------- */
const DRAFT_ID = "drafts.blogPost-rubber-duck-builder-teacher";

/** The Notion plan's outline: heading, and what that section is for. */
const SECTIONS = [
  ["Credit where it's due", "70 words. AI has something to do with it and does not get all the credit. One concrete picture of the nine months -- IC again, the freelance project, the wedding materials -- so \"fruitful\" is not abstract. Dates, or at least the season it started."],
  ["A rubber duck", "90 words. Getting ideas out of your head and onto the table; clay to mould. Name one idea that would have fizzled without somewhere to put it."],
  ["A builder", "120 words. The auto-layouted comps as the blueprint. Then the new thread: the small tools you would never have justified before -- the motion tuning panel, the review page -- and the skills you write so agents and teammates work the way you do. A tool used to need a business case; now it needs an afternoon. Paul Jun's \"Brand as Infrastructure\" lands here: he makes the team-scale argument, this is the same idea at the scale of one person."],
  ["A teacher", "100 words. Three.js and normal maps, learned on the fly, because they turned out to be the way to show a letterpressed invitation on the web. One plain sentence on what you actually learned, for someone who has never heard of a normal map. Keep the turn about it maybe being a coach."],
  ["Where I draw the line", "110 words. New. Hundreds of hand-drawn ivy leaves are a line: you could have generated them and did not. Say whether the line is about the output, the source, or the experience, and where it has moved this year. State it as yours, not as a rule for everyone. Charlota Blunarova published hers at blunarova.com/ai -- hers is about sourcing and disclosure, which shows there is more than one kind of line. One honest paragraph on the dissonance, left untidied."],
  ["1+1=3", "70 words. The most labour-intensive work to date, paired with what AI unlocked. This is the payoff, so it should land fast after the ethics section."],
  ["Rest, and the question", "90 words. \"Take the scenic route ... trust that there's productivity in rest.\" The by-hand part is what brought out the purest creative self, and it needed rest around it. Then the closing question, one-shot joke included -- it is the most you line in the piece."],
];

let n = 0;
const key = () => `k${(n += 1)}`;
const block = (style, text) => ({
  _type: "block",
  _key: key(),
  style,
  markDefs: [],
  children: [{ _type: "span", _key: key(), text, marks: [] }],
});

async function seedDraft() {
  const body = SECTIONS.flatMap(([heading, note]) => [
    block("h2", heading),
    block("normal", note),
  ]);

  await client.createOrReplace({
    _id: DRAFT_ID,
    _type: "blogPost",
    title: "Rubber duck, builder, teacher",
    slug: { _type: "slug", current: "rubber-duck-builder-teacher" },
    date: new Date().toISOString().slice(0, 10),
    summary: "AI didn't make the work easier. It kept more of it alive.",
    featured: false,
    body,
  });
  console.log(`✓ Draft ready: ${DRAFT_ID} (${SECTIONS.length} sections)`);
  console.log("  It is a draft, so the site cannot see it. Publish it in the");
  console.log("  Studio, then add its slug to content/published-posts.json.");
}

await setCover();
await seedDraft();
