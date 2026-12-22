import { document } from "@/lib/agents/discovery";
import { SITE } from "@/lib/markdown/pages";

/*
 * The markdown edition, described in OpenAPI, for the API catalog to point
 * at. It describes what middleware.ts and app/md already do: any page, with
 * `.md` on its path, comes back as markdown.
 */

export const dynamic = "force-static";

const markdown = (description: string) => ({
  description,
  content: { "text/markdown": { schema: { type: "string" } } },
});

export function GET() {
  return document(
    {
      openapi: "3.1.0",
      info: {
        title: `${SITE.name} — markdown edition`,
        version: "1.0.0",
        summary: "Every page of mattplays.co as markdown.",
        description: `${SITE.description} Read-only, no sign-in. Any page can also be requested at its own URL with \`Accept: text/markdown\`.`,
      },
      servers: [{ url: SITE.url }],
      paths: {
        "/llms.txt": {
          get: {
            operationId: "listPages",
            summary: "List every page that has a markdown edition",
            responses: {
              "200": {
                description: "The index, as markdown in a text/plain body.",
                content: { "text/plain": { schema: { type: "string" } } },
              },
            },
          },
        },
        "/index.md": {
          get: {
            operationId: "readHome",
            summary: "Read the home page as markdown",
            responses: { "200": markdown("The home page.") },
          },
        },
        "/{page}.md": {
          get: {
            operationId: "readPage",
            summary: "Read a main page as markdown",
            parameters: [
              {
                name: "page",
                in: "path",
                required: true,
                schema: { type: "string", enum: ["work", "about", "blog", "changelog", "contact"] },
              },
            ],
            responses: { "200": markdown("The page."), "404": markdown("No such page.") },
          },
        },
        "/work/{slug}.md": {
          get: {
            operationId: "readProject",
            summary: "Read a case study as markdown",
            parameters: [
              {
                name: "slug",
                in: "path",
                required: true,
                description: "A project's slug, as listed in /llms.txt.",
                schema: { type: "string" },
              },
            ],
            responses: { "200": markdown("The case study."), "404": markdown("No such project.") },
          },
        },
        "/blog/{slug}.md": {
          get: {
            operationId: "readPost",
            summary: "Read a blog post as markdown",
            parameters: [
              {
                name: "slug",
                in: "path",
                required: true,
                description: "A post's slug, as listed in /llms.txt.",
                schema: { type: "string" },
              },
            ],
            responses: { "200": markdown("The post."), "404": markdown("No such post.") },
          },
        },
      },
    },
    "application/vnd.oai.openapi+json;version=3.1",
  );
}
