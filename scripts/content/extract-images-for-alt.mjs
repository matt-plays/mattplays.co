/*
 * Pulls every image in a case-study body out of Sanity with a patch path, a
 * URL and whatever words sit nearest it, so alt text can be drafted against
 * the picture and written back to exactly the right field.
 */
import { writeFileSync } from "node:fs";
import { getCliClient } from "sanity/cli";

const client = getCliClient();
const { projectId, dataset } = client.config();
const cdn = (ref) => {
  const m = /^image-([0-9a-f]+)-(\d+x\d+)-(\w+)$/.exec(ref ?? "");
  if (!m) return null;
  return `https://cdn.sanity.io/images/${projectId}/${dataset}/${m[1]}-${m[2]}.${m[3]}`;
};

const plain = (blocks) =>
  (blocks ?? [])
    .filter((b) => b._type === "block")
    .map((b) => (b.children ?? []).map((c) => c.text ?? "").join(""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

const projects = await client.fetch(
  `*[_type=="project"]|order(slug.current asc){_id, "slug": slug.current, title, description, roles, body}`,
);

const rows = [];
for (const p of projects) {
  let nearest = "";
  for (const block of p.body ?? []) {
    if (block._type === "quote") { nearest = block.text ?? nearest; continue; }

    const collect = (image, path) => {
      const url = cdn(image?.asset?._ref);
      if (!url) return;
      rows.push({
        id: `${p.slug}#${rows.filter((r) => r.slug === p.slug).length + 1}`,
        docId: p._id,
        slug: p.slug,
        project: p.title,
        projectDescription: p.description ?? "",
        path,
        url,
        currentAlt: image.alt ?? null,
        context: nearest.slice(0, 220),
        block: block._type,
        layout: block.layout ?? block.variant ?? null,
      });
    };

    if (block._type === "textSection") {
      nearest = [block.overline, plain(block.body)].filter(Boolean).join(" — ");
    }
    if (block._type === "creditGrid") {
      nearest = [block.overline, plain(block.intro)].filter(Boolean).join(" — ");
    }

    // A video's poster frame is the only picture of it anyone gets.
    if (block.poster?.asset?._ref) {
      collect(block.poster, `body[_key=="${block._key}"].poster.alt`);
    }

    if (block._type === "mediaGrid") {
      (block.items ?? []).forEach((item) => {
        if (item._type === "image") {
          collect(item, `body[_key=="${block._key}"].items[_key=="${item._key}"].alt`);
        }
        if (item.poster?.asset?._ref) {
          collect(item.poster, `body[_key=="${block._key}"].items[_key=="${item._key}"].poster.alt`);
        }
      });
    }
    // Images set inside a rich-text body, between the paragraphs.
    for (const [field, blocks] of [["body", block.body], ["intro", block.intro]]) {
      (blocks ?? []).forEach((inner) => {
        if (inner?._type === "image") {
          collect(inner, `body[_key=="${block._key}"].${field}[_key=="${inner._key}"].alt`);
        }
      });
    }
    if (block._type === "siteCompSection") {
      (block.media ?? []).forEach((item) => {
        collect(item, `body[_key=="${block._key}"].media[_key=="${item._key}"].alt`);
      });
    }
  }
}

writeFileSync("content/image-alt-draft.json", JSON.stringify(rows, null, 2) + "\n");
console.log(`${rows.length} images across ${projects.length} projects`);
const byProject = {};
rows.forEach((r) => { byProject[r.slug] = (byProject[r.slug] ?? 0) + 1; });
Object.entries(byProject).forEach(([s, n]) => console.log(`  ${String(n).padStart(3)}  ${s}`));
