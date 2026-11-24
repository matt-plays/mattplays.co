import LineReveal from "@/components/LineReveal";
import { urlFor } from "@/sanity/lib/image";
import Mark from "@/components/Mark";
import type { BlogPostDetail } from "@/sanity/lib/types";

/**
 * The top of a blog post (Hero/BlogPost, 3077:14527). It opens as every page
 * does -- the page header's row, with the post's title in Site/Display and
 * its summary as the subhead on the last six columns -- and under that, the
 * default section space down, the lead image across the whole container with
 * the byline beneath it: who wrote it and when on the left, how long it takes
 * to read on the right.
 *
 * Above the title, when the post first appeared somewhere else, is a note
 * saying where. It is not decoration: saying so is the honest version of the
 * rel=canonical the page also sends (see the post route).
 *
 * A post with no lead image of its own has none here: the imported posts open
 * with a picture in their body, and that one is left where it is.
 */

function OriginNote({ url, label }: { url: string; label?: string | null }) {
  /* Fall back to the address's host, so the note reads with only a URL set. */
  let host = label ?? null;
  if (!host) {
    try {
      host = new URL(url).hostname.replace(/^www\./, "");
    } catch {
      host = null;
    }
  }

  return (
    <p className="post-hero__note">
      <svg className="post-hero__note-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 9.25v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="10" cy="6.6" r="0.9" fill="currentColor" />
      </svg>
      <span className="site-label">
        {host ? (
          <>
            This post was originally shared on{" "}
            <a href={url} rel="canonical noopener noreferrer" target="_blank">
              {host}
            </a>
          </>
        ) : (
          <a href={url} rel="canonical noopener noreferrer" target="_blank">
            This post was originally shared elsewhere
          </a>
        )}
      </span>
    </p>
  );
}

export default function BlogPostHero({
  post,
  dateLabel,
  readTime,
  author = "Matt Plays",
}: {
  post: BlogPostDetail;
  dateLabel?: string | null;
  /** "6 min read". */
  readTime?: string | null;
  author?: string;
}) {
  const image = post.mainImage ?? post.thumbnail;

  return (
    <header className="page-header post-hero" data-hero="">
      <div className="container-width w-container">
        {post.canonicalUrl ? (
          <OriginNote url={post.canonicalUrl} label={post.canonicalLabel} />
        ) : null}

        <div className="page-header__row">
          <h1 className="site-display page-header__title">
            <LineReveal text={post.title ?? ""} autoplay delay="var(--hero-headline-delay)" />
          </h1>
          {post.summary ? (
            <p className="site-subhead page-header__subhead">{post.summary}</p>
          ) : null}
        </div>

        <div className="post-hero__media">
          {image?.asset ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={urlFor(image).width(3200).height(1800).fit("crop").auto("format").url()}
              alt={image.alt ?? ""}
              className="post-hero__image"
              fetchPriority="high"
              decoding="async"
            />
          ) : null}

          <div className="post-hero__byline">
            <p className="post-hero__author">
              {/* The mark stands in for the portrait the comp draws: it is what
                  the rest of the site already uses for Matt. */}
              <Mark className="post-hero__avatar" />
              <span className="site-label">Written by {author}</span>
              {dateLabel ? (
                <>
                  <span className="site-label post-hero__quiet" aria-hidden="true">
                    •
                  </span>
                  <time dateTime={post.date ?? undefined} className="site-label post-hero__quiet">
                    {dateLabel}
                  </time>
                </>
              ) : null}
            </p>
            {readTime ? <p className="site-label post-hero__quiet">{readTime}</p> : null}
          </div>
        </div>
      </div>
    </header>
  );
}
