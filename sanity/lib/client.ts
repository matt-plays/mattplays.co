import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "../env";

/*
 * The CDN is off, and has to be. Sanity's API CDN answers with
 * `max-age=60, stale-while-revalidate=15`: for a minute or so after a
 * publish it may still hand back what the document used to say. Every read
 * here is cached by Next and thrown away by tag the moment something is
 * published (app/api/edit/publish, app/api/revalidate), and the page is
 * drawn again from the very next read. If that read comes from the CDN it
 * can be the old document, and Next then keeps the old page until the next
 * publish -- the site says one thing and Sanity another, with nothing left
 * to correct it. The live API is always the document as it is.
 *
 * It costs almost nothing: Next's cache sits in front, so Sanity is asked
 * once per query per publish, not once per visitor.
 */
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
});

/*
 * Reading drafts, for looking at unfinished work on a machine rather than on
 * the site.
 *
 * Sanity keeps an unpublished document as a second one, `drafts.<id>`, and
 * the ordinary client never asks for those: the site sees published
 * documents only, which is why a draft case study can sit in the Studio for
 * as long as it takes without appearing in the work grid.
 *
 * The "drafts" perspective lays the drafts over the published documents --
 * a draft of something published replaces it, a draft of something new
 * appears alongside -- so the site renders exactly as it would the moment
 * everything was published. That is the thing worth looking at before
 * pressing Publish.
 *
 * Three conditions, all of them required:
 *
 *   - SANITY_PREVIEW_DRAFTS is set. Opt in per run, not a default.
 *   - a token is there to read them with. Drafts are not public; Viewer
 *     rights are enough, since nothing here writes.
 *   - this is not the production deployment. A flag set by accident in the
 *     project's environment variables would otherwise put unpublished work
 *     on mattplays.co, which is the one thing drafts exist to prevent.
 *     Vercel sets VERCEL_ENV itself, so this cannot be faked by the flag.
 *
 * The flag has to be there at build time as well as at run time. A build
 * without it prerenders every page from published content and `next start`
 * serves those files whatever the flag says afterwards: the pages that exist
 * stay frozen at the build, and the ones only a draft has -- a new case
 * study -- fail outright, static turned dynamic. So `npm run start:drafts`
 * builds first, with the flag, rather than trusting whatever build is lying
 * in .next.
 *
 * Caching is off at the call site (sanity/lib/fetch.ts) because a preview
 * that shows yesterday's draft is worse than no preview.
 */
const previewToken = process.env.SANITY_API_WRITE_TOKEN;

export const previewingDrafts =
  Boolean(process.env.SANITY_PREVIEW_DRAFTS) &&
  Boolean(previewToken) &&
  process.env.VERCEL_ENV !== "production";

export const draftsClient = previewingDrafts
  ? client.withConfig({
      useCdn: false,
      perspective: "drafts",
      token: previewToken,
      /* No stega: it hides the field each string came from inside the
         string itself, as invisible characters, for the Presentation tool
         to read. Nothing here runs Presentation, and this site measures and
         slices text -- LineReveal and WordReveal count letters -- so
         characters that are not really there are a way to break a reveal
         that only happens in preview. */
      stega: false,
    })
  : null;
