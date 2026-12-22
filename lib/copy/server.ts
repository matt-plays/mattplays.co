import { cache } from "react";
import { isEditing } from "@/lib/edit/session";
import { sanityFetch } from "@/sanity/lib/fetch";
import { CLIENT_KEYS, makeCopy, type Copy, type CopyValues } from "./core";
import { FIELDS, SITE_COPY_TYPE } from "./registry";

/**
 * The site's copy, for a server component:
 *
 *   const copy = await getCopy();
 *   <h2 {...copy.e("home_intro_headline")}>{copy.t("home_intro_headline")}</h2>
 *
 * One read of the Site copy document per request however many components
 * ask (`cache`), tagged so that publishing it -- from the page or from the
 * Studio -- marks the pages built from it stale (app/api/revalidate and
 * app/api/edit/publish both name a document's type as its tag). If Sanity
 * cannot be reached, or the document has never been made, every line is
 * its default and the site is exactly what it was before any of this.
 *
 * It does not make a page dynamic. The read is cached like every other read
 * of Sanity, and `isEditing` only looks at a cookie once draft mode says
 * there is something to look at (lib/edit/session.ts).
 */
const read = cache(async (): Promise<{ values: CopyValues | null; editing: boolean }> => {
  const editing = await isEditing();
  try {
    const values = await sanityFetch<CopyValues | null>({
      query: `*[_type == "${SITE_COPY_TYPE}"][0]`,
      tags: [SITE_COPY_TYPE],
    });
    return { values, editing };
  } catch {
    return { values: null, editing };
  }
});

export async function getCopy(): Promise<Copy> {
  const { values, editing } = await read();
  return makeCopy(values, editing);
}

/**
 * What the browser is handed for client components: only the fields they
 * read, and of those only the ones that differ from the default the bundle
 * already carries. On a site whose copy has not been changed that is
 * nothing at all.
 */
export async function getClientCopy(): Promise<{ values: CopyValues; editing: boolean }> {
  const { values, editing } = await read();
  const out: CopyValues = {};
  for (const key of CLIENT_KEYS) {
    const value = values?.[key];
    if (typeof value === "string" && value.trim() && value !== FIELDS[key].value) out[key] = value;
  }
  return { values: out, editing };
}
