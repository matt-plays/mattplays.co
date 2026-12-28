import { imageBorderClass } from "@/components/ImageBorder";
import RichText from "@/components/RichText";
import { urlFor } from "@/sanity/lib/image";
import type { ChangelogEntry as ChangelogEntryData } from "@/sanity/lib/types";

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
 * ChangelogEntry -- one entry of the changelog (Figma 3813:40296).
 *
 * Its title and date on the first eight columns; on the other sixteen its
 * picture, then its copy in Site/Body/Medium, with what changed as a checked
 * list (components/CheckList.tsx) where an entry's bullets used to be.
 */
export default function ChangelogEntry({ entry }: { entry: ChangelogEntryData }) {
  const { image } = entry;

  return (
    /* The id makes the entry a target for /changelog#<slug>, which is what
       the feed's items point at. */
    <article id={entry.slug ?? undefined} className="changelog-entry">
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
              {image?.asset ? (
                <div
                  className={["changelog-entry__image", imageBorderClass(image.bordered)]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={image.alt ?? ""}
                    loading="lazy"
                    decoding="async"
                    src={urlFor(image).width(2130).auto("format").url()}
                    srcSet={`${urlFor(image).width(800).auto("format").url()} 800w, ${urlFor(image).width(1280).auto("format").url()} 1280w, ${urlFor(image).width(2130).auto("format").url()} 2130w`}
                    sizes="(max-width: 1024px) 100vw, 66vw"
                  />
                </div>
              ) : null}
              {entry.body?.length ? (
                <div className="site-body-md changelog-entry__body">
                  <RichText value={entry.body} variant="checked" />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
