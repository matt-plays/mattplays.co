import { createClient } from "@sanity/client";
import fs from "node:fs";
const env = fs.readFileSync(".env.local", "utf8");
const token = env.match(/^SANITY_API_WRITE_TOKEN=(.*)$/m)[1].trim().replace(/^["']|["']$/g, "");
const c = createClient({ projectId: "nexjv4lx", dataset: "production", apiVersion: "2026-07-15", useCdn: false, token, perspective: "raw" });
const doc = await c.getDocument(process.argv[2]);
doc.body.forEach((b, i) => {
  const bits = [String(i).padStart(2), b._key, b._type.padEnd(15)];
  if (b.overline !== undefined) bits.push(JSON.stringify(b.overline ?? "—"));
  if (b.layout) bits.push(b.layout.padEnd(13));
  if (b.items) bits.push(`${b.items.length} item(s)` + (b.items.some((i2) => i2.bordered) ? " BORDERED" : ""));
  if (b._type === "videoLoop") bits.push((b.bordered ? "BORDERED " : "") + "| " + (b.poster?.alt ?? "—").slice(0, 46));
  if (b.items?.[0]?.alt) bits.push("| " + b.items[0].alt.slice(0, 46));
  console.log(bits.join("  "));
});
