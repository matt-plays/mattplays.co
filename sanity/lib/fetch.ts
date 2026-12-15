import type { QueryParams } from "next-sanity";
import { client, draftsClient, previewingDrafts } from "./client";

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
  if (previewingDrafts && draftsClient) {
    return draftsClient.fetch<T>(query, params, { next: { revalidate: 0 } });
  }
  return client.fetch<T>(query, params, {
    next: { tags },
  });
}
