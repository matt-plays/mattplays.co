import Link from "next/link";
import { formatPostDate } from "@/components/blog/postDate";
import { urlFor } from "@/sanity/lib/image";
import type { BlogPostCard } from "@/sanity/lib/types";

/**
 * A post on the blog index (.PostGridItem in the 2026 file), in the three
 * ways the index sets one:
 *
 *   lead    the large card: sixteen columns, a title in Site/Title/Medium
 *           and a line of excerpt
 *   side    the two stacked beside it: eight columns, a title in
 *           Site/Subhead and no excerpt
 *   grid    the rows underneath: eight columns, the same title and three
 *           lines of excerpt
 *
 * The picture is 3:2 in all three. It is the post's cover -- its own lead
 * image, or failing that the first image in its body (see the list query).
 */

type Size = "lead" | "side" | "grid";

/**
 * A post with no picture anywhere in it. Rather than leave a hole where the
 * image goes, which would break the row's rhythm and read as broken, the tile
 * carries the post's year: it keeps the shape and it is the post's own.
 */
function YearTile({ date }: { date?: string | null }) {
  const year = date?.slice(0, 4);
  return (
    <div className="post-card__media post-card__media--empty" aria-hidden="true">
      {year ? <span className="site-title-lg">{year}</span> : null}
    </div>
  );
}

export default function PostCard({ post, size = "grid" }: { post: BlogPostCard; size?: Size }) {
  /* The lead card is the only one drawn large enough to need 1600px. */
  const width = size === "lead" ? 1600 : 800;
  const dateLabel = formatPostDate(post.date);

  return (
    <Link href={`/blog/${post.slug}`} className={`post-card post-card--${size}`}>
      {post.cover?.asset ? (
        <div className="post-card__media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={urlFor(post.cover)
              .width(width)
              .height(Math.round((width * 2) / 3))
              .fit("crop")
              .auto("format")
              .url()}
            alt=""
            loading={size === "lead" ? "eager" : "lazy"}
            decoding="async"
          />
        </div>
      ) : (
        <YearTile date={post.date} />
      )}

      <div className="post-card__details">
        <div className="post-card__head">
          {dateLabel ? (
            <time dateTime={post.date ?? undefined} className="site-label post-card__date">
              {dateLabel}
            </time>
          ) : null}
          <h2 className={`${size === "lead" ? "site-title-md" : "site-subhead"} post-card__title`}>
            {post.title}
          </h2>
        </div>
        {post.excerpt && size !== "side" ? (
          <p className={`${size === "lead" ? "site-body-md" : "site-body-sm"} post-card__excerpt`}>
            {post.excerpt}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
