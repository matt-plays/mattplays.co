import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import { getCopy } from "@/lib/copy/server";
import PreFooter from "@/components/PreFooter";
import RichText from "@/components/RichText";
import { sanityFetch } from "@/sanity/lib/fetch";
import { urlFor } from "@/sanity/lib/image";
import { allChangelogQuery } from "@/sanity/lib/queries";
import type { ChangelogEntry } from "@/sanity/lib/types";

// Matches the exported changelog.html <title>; the export carries no meta
// description, so the inherited one is cleared to mirror it exactly.
export const metadata: Metadata = {
  title: "Changelog",
  description: null,
};

/** "2025-01-27" -> "January 27, 2025" (the format the live site renders). */
function formatDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * The changelog, from the 2026 design (3082:7226): the page header, then one
 * ChangelogEntry after another -- title and date on the first eight columns,
 * the image and the copy on the other sixteen -- and the ring.
 */
export default async function ChangelogPage() {
  const entries = await sanityFetch<ChangelogEntry[]>({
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
            /* The id makes the entry a target for /changelog#<slug>, which is
               what the feed's items point at. */
            <article key={entry._id} id={entry.slug ?? undefined} className="changelog-entry">
              <div className="container-width w-container">
                <div className="changelog-entry__inner">
                  <div className="changelog-entry__grid">
                    <header className="changelog-entry__label">
                      <h2 className="site-title-sm changelog-entry__title">{entry.title}</h2>
                      {entry.date ? (
                        <time dateTime={entry.date} className="site-label changelog-entry__date">
                          {formatDate(entry.date)}
                        </time>
                      ) : null}
                    </header>
                    <div className="changelog-entry__content">
                      {entry.image?.asset ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          alt={entry.image.alt ?? ""}
                          loading="lazy"
                          decoding="async"
                          src={urlFor(entry.image).width(2130).auto("format").url()}
                          srcSet={`${urlFor(entry.image).width(800).auto("format").url()} 800w, ${urlFor(entry.image).width(1280).auto("format").url()} 1280w, ${urlFor(entry.image).width(2130).auto("format").url()} 2130w`}
                          sizes="(max-width: 1024px) 100vw, 66vw"
                          className="changelog-entry__image"
                        />
                      ) : null}
                      {entry.body?.length ? (
                        <div className="site-body-md changelog-entry__body">
                          <RichText value={entry.body} />
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </article>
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
