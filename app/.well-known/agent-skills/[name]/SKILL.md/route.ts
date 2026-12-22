import { document, SKILLS } from "@/lib/agents/discovery";

/* One skill, as the file the index lists (and digests). */

export const dynamic = "force-static";

export function generateStaticParams() {
  return SKILLS.map(({ name }) => ({ name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const skill = SKILLS.find((s) => s.name === name);
  if (!skill) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain" } });
  return document(skill.body, "text/markdown; charset=utf-8");
}
