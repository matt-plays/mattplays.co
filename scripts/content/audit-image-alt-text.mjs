import { getCliClient } from "sanity/cli";
const client = getCliClient();

const projects = await client.fetch(`*[_type=="project"]{ "slug": slug.current, title, body }`);
let total = 0, withAlt = 0;
const perProject = [];
const walk = (node, hit) => {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) { node.forEach(n => walk(n, hit)); return; }
  if (node._type === "image") { hit.total++; if ((node.alt ?? "").trim()) hit.withAlt++; }
  Object.values(node).forEach(v => walk(v, hit));
};
for (const p of projects) {
  const hit = { total: 0, withAlt: 0 };
  walk(p.body, hit);
  total += hit.total; withAlt += hit.withAlt;
  perProject.push(`${String(hit.withAlt).padStart(3)}/${String(hit.total).padEnd(3)}  ${p.slug}`);
}
console.log("alt text on case-study body images\n");
perProject.sort().forEach(l => console.log(" ", l));
console.log(`\n  TOTAL ${withAlt}/${total} images have alt text`);

const posts = await client.fetch(`count(*[_type=="blogPost"])`);
console.log(`\n  blog posts in Sanity: ${posts}`);
