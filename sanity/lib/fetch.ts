import type { QueryParams } from "next-sanity";
import { isEditing } from "@/lib/edit/session";
import { client, draftsClient, previewingDrafts } from "./client";
import { draftsReader } from "./editClient";
import { keepTogether } from "@/lib/keepTogether";

/**
 * Fetch wrapper that tags every request so the Sanity webhook
 * (app/api/revalidate) can invalidate exactly what changed.
 *
 * Under SANITY_PREVIEW_DRAFTS it reads drafts instead, and drops the cache
 * with them: the tags exist so a webhook can say when published content has
 * changed, and nothing tells the site when a draft has. Holding a draft for
 * even a minute makes the preview a picture of the last save rather than
 * this one. See sanity/lib/client.ts for what turns this on and what will
 * not.
 *
 * In edit mode it reads drafts too, for the same reason and with the same
 * rule about the cache: the page being edited has to show the last save.
 * That is decided per request, by a session (lib/edit/session.ts), and is
 * the one way drafts are read on the production deployment.
 */
export async function sanityFetch<T>({
  query,
  params = {},
  tags,
}: {
  query: string;
  params?: QueryParams;
  tags: string[];
}): Promise<T> {
  if (draftsReader && (await isEditing())) {
    return draftsReader.fetch<T>(query, params, { cache: "no-store" });
  }
  /* Read for the page from here on, not for editing: names that are two
     words are held on one line (lib/keepTogether.ts). */
  if (previewingDrafts && draftsClient) {
    return keepTogether(await draftsClient.fetch<T>(query, params, { next: { revalidate: 0 } }));
  }
  return keepTogether(
    await client.fetch<T>(query, params, {
      next: { tags },
    }),
  );
}
