import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import { getCopy } from "@/lib/copy/server";
import PreFooter from "@/components/PreFooter";
import ChangelogEntry from "@/components/ChangelogEntry";
import { sanityFetch } from "@/sanity/lib/fetch";
import { allChangelogQuery } from "@/sanity/lib/queries";
import type { ChangelogEntry as ChangelogEntryData } from "@/sanity/lib/types";

// Matches the exported changelog.html <title>; the export carries no meta
// description, so the inherited one is cleared to mirror it exactly.
export const metadata: Metadata = {
  title: "Changelog",
  description: null,
};

/**
 * The changelog, from the 2026 design (3082:7226): the page header, then one
 * ChangelogEntry after another (components/ChangelogEntry.tsx), and the ring.
 */
export default async function ChangelogPage() {
  const entries = await sanityFetch<ChangelogEntryData[]>({
    query: allChangelogQuery,
    tags: ["changelogEntry"],
  });

  const copy = await getCopy();

  return (
    <main className="changelog">
      <PageHeader title={copy.editing ? copy.span("changelog_title") : copy.t("changelog_title")} />

      {entries.length > 0 ? (
        <div className="changelog__list">
          {entries.map((entry) => (
            <ChangelogEntry key={entry._id} entry={entry} />
          ))}
        </div>
      ) : (
        <div className="container-width w-container">
          <p className="site-body-md" {...copy.e("changelog_empty")}>
            {copy.t("changelog_empty")}
          </p>
        </div>
      )}

      <PreFooter />
    </main>
  );
}
