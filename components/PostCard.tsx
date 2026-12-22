import Link from "next/link";
import { readTimeFromCharacters } from "@/components/blog/readTime";
import { urlFor } from "@/sanity/lib/image";
import type { BlogPostCard } from "@/sanity/lib/types";

/**
 * A post on the blog index (.PostGridItem in the 2026 file, 2804:6079), in
 * the two ways the index sets one:
 *
 *   lead    the Editorial lead row: the picture across two thirds of the
 *           container and, on the last third, a stack with the title and the
 *           read time at the top and the excerpt at the foot of it
 *   grid    the tiles under it, three to a row: the picture, then the title
 *           and the read time on one line
 *
 * The picture is 16:9 in both, and it is the post's cover -- its own lead
 * image, or failing that the first image in its body (see the list query).
 *
 * The line under a tile is the file's Meta + Title: the title at the left,
 * the read time at the right, the two sitting on the same baseline. The file
 * sets that line to one line and clips it; here the title may take a second
 * line instead, because a title is what the row is for and a long one is
 * better wrapped than cut. The read time stays on the first line's baseline.
 *
 * The date is not on the index any more -- the file's tiles carry the read
 * time instead, which is what someone choosing between posts is actually
 * weighing. The post's own page still opens with its date.
 */

type Size = "lead" | "grid";

/** The picture's shape, in both sizes. */
const RATIO = 9 / 16;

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

function Visual({ post, size }: { post: BlogPostCard; size: Size }) {
  /* The lead picture is the only one drawn large enough to need 1600px. */
  const width = size === "lead" ? 1600 : 800;
  if (!post.cover?.asset) return <YearTile date={post.date} />;
  return (
    <div className="post-card__media">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urlFor(post.cover)
          .width(width)
          .height(Math.round(width * RATIO))
          .fit("crop")
          .auto("format")
          .url()}
        alt=""
        loading={size === "lead" ? "eager" : "lazy"}
        decoding="async"
      />
    </div>
  );
}

export default function PostCard({ post, size = "grid" }: { post: BlogPostCard; size?: Size }) {
  const minutes = readTimeFromCharacters(post.characters);

  if (size === "lead") {
    return (
      <Link href={`/blog/${post.slug}`} className="post-card post-card--lead">
        <Visual post={post} size="lead" />
        <div className="post-card__stack">
          <div className="post-card__head">
            <h2 className="site-title-lg post-card__title">{post.title}</h2>
            {minutes ? <p className="site-label post-card__meta">{minutes}</p> : null}
          </div>
          {post.excerpt ? (
            <p className="site-body-sm post-card__excerpt">{post.excerpt}</p>
          ) : null}
        </div>
      </Link>
    );
  }

  return (
    <Link href={`/blog/${post.slug}`} className="post-card post-card--grid">
      <Visual post={post} size="grid" />
      <div className="post-card__details">
        <h2 className="site-subhead post-card__title">{post.title}</h2>
        {minutes ? <p className="site-label post-card__meta">{minutes}</p> : null}
      </div>
    </Link>
  );
}
