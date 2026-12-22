"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/*
 * WebMCP: the site's tools, offered to an agent working in the visitor's own
 * browser.
 *
 * They are the two the MCP server has (lib/agents/mcp.ts) -- list the pages,
 * read one as markdown -- and a third only a browser can do: take the
 * visitor to a page. The first two fetch the markdown edition from this
 * origin; nothing is sent anywhere else.
 *
 * The API is still settling, so there are two ways in: `window.toolManager`,
 * which is what the spec now says, and `document.modelContext`, which is
 * what Chrome ships. A browser with neither is the usual case, and nothing
 * happens in it. Draws nothing.
 */

interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: object;
  outputSchema: object;
  annotations: { readOnlyHint: boolean };
  execute: (input: { path?: string }) => Promise<unknown>;
}

type Register = (tool: object, options?: { signal: AbortSignal }) => unknown;

const text = (body: string, isError = false) => ({
  content: [{ type: "text", text: body }],
  ...(isError ? { isError: true } : {}),
});

/** A path on this site, whatever was handed over; null if it leads elsewhere. */
function localPath(input: unknown): string | null {
  if (typeof input !== "string" || !input.trim()) return null;
  try {
    const url = new URL(input.trim(), window.location.origin);
    if (url.origin !== window.location.origin) return null;
    return url.pathname.replace(/\.md$/, "").replace(/\/+$/, "") || "/";
  } catch {
    return null;
  }
}

const pathSchema = (description: string) => ({
  type: "object",
  properties: { path: { type: "string", description } },
  required: ["path"],
});
const outputSchema = { type: "object" };

export default function WebMCP() {
  const router = useRouter();

  useEffect(() => {
    const tools: Tool[] = [
      {
        name: "list_pages",
        title: "List pages",
        description:
          "List every page on mattplays.co that can be read: the main pages, each project under Work, and each blog post, with a line on what each is.",
        inputSchema: { type: "object", properties: {} },
        outputSchema,
        annotations: { readOnlyHint: true },
        execute: async () => {
          const res = await fetch("/llms.txt");
          return res.ok ? text(await res.text()) : text("The list of pages could not be read.", true);
        },
      },
      {
        name: "read_page",
        title: "Read a page",
        description:
          "Read one page of mattplays.co as markdown, with its title and canonical URL in the front matter.",
        inputSchema: pathSchema("The page's path, such as /about or /work."),
        outputSchema,
        annotations: { readOnlyHint: true },
        execute: async ({ path }) => {
          const page = localPath(path);
          if (!page) return text("read_page needs a `path` on this site, such as /about.", true);
          const res = await fetch(page === "/" ? "/index.md" : `${page}.md`);
          return text(await res.text(), !res.ok);
        },
      },
      {
        name: "open_page",
        title: "Open a page",
        description:
          "Take the visitor to a page of mattplays.co in this tab, such as /work, /about or /contact.",
        inputSchema: pathSchema("The page's path, such as /contact."),
        outputSchema,
        annotations: { readOnlyHint: false },
        execute: async ({ path }) => {
          const page = localPath(path);
          if (!page) return text("open_page needs a `path` on this site, such as /work.", true);
          router.push(page);
          return text(`Opened ${page}.`);
        },
      },
    ];

    const controller = new AbortController();
    const options = { signal: controller.signal };
    const manager = (window as { toolManager?: { registerTool?: Register } }).toolManager;
    const context = (document as { modelContext?: { registerTool?: Register } }).modelContext;

    for (const tool of tools) {
      try {
        let registered: unknown;
        if (manager?.registerTool) {
          const { name, execute, ...naturalLanguageProperties } = tool;
          registered = manager.registerTool({ name, naturalLanguageProperties, execute }, options);
        } else if (context?.registerTool) {
          const { outputSchema: _unused, ...flat } = tool;
          void _unused;
          registered = context.registerTool(flat, options);
        }
        // registerTool answers with a promise; a refusal is not the page's problem.
        if (registered instanceof Promise) registered.catch(() => {});
      } catch {
        /* a tool this browser will not take is simply not offered */
      }
    }

    return () => controller.abort();
  }, [router]);

  return null;
}
