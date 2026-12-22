import { document, skillDigest, skillPath, SKILLS } from "@/lib/agents/discovery";

/*
 * The skills index (Agent Skills Discovery, v0.2.0): the skills this site
 * publishes for an agent to pick up, each with the digest of the file it
 * points at so a client can tell it got what was listed.
 */

export const dynamic = "force-static";

export function GET() {
  return document(
    {
      $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
      skills: SKILLS.map((skill) => ({
        name: skill.name,
        type: "skill-md",
        description: skill.description,
        url: skillPath(skill.name),
        digest: skillDigest(skill),
      })),
    },
    "application/json",
  );
}
