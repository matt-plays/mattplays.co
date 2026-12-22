import { client } from "./client";

/**
 * The two clients edit mode needs, and nothing else may use.
 *
 * `draftsReader` is what a page is drawn from while it is being edited: the
 * drafts laid over the published documents, so what is on the page is what
 * was last saved, not what was last published. It is the same view
 * `npm run dev:drafts` gives (sanity/lib/client.ts), reached a different
 * way: that one is a flag on a machine and is refused on production; this
 * one is a session, checked per request (lib/edit/session.ts), and is the
 * only way a draft is ever rendered on mattplays.co -- to the one person
 * holding the secret, and never into a cache.
 *
 * `writer` reads and writes documents as they are stored, drafts and
 * published side by side, which is what saving and publishing work on.
 *
 * Both carry the write token. Server only.
 */
const token = process.env.SANITY_API_WRITE_TOKEN;

export const draftsReader = token
  ? client.withConfig({ useCdn: false, perspective: "drafts", token, stega: false })
  : null;

export const writer = token
  ? client.withConfig({ useCdn: false, perspective: "raw", token, stega: false })
  : null;
