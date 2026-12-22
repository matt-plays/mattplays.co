"use client";

import { useEffect, useState } from "react";

/**
 * The list on /blog/review: every post, with a switch for whether it is
 * published.
 *
 * A switch saves as it is thrown, to content/published-posts.json by way of
 * app/api/blog-published. The list shown is the file's: it is read again when
 * the page opens, and every save answers with the file as it now stands, so
 * what is ticked here is always what is in the file.
 */

export interface ReviewPost {
  slug: string;
  title: string;
  date: string | null;
  year: string | null;
  excerpt: string | null;
  thumb: string | null;
  words: number;
  images: number;
  videos: number;
}

type Filter = "all" | "published" | "unpublished";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "unpublished", label: "Not published" },
];

const ENDPOINT = "/api/blog-published";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export default function PostReview({ posts, initial }: { posts: ReviewPost[]; initial: string[] }) {
  const [published, setPublished] = useState(() => new Set(initial));
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState<string | null>(null);

  /* The file may have moved on since this page was rendered. */
  useEffect(() => {
    fetch(ENDPOINT)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { slugs?: string[] } | null) => {
        if (data?.slugs) setPublished(new Set(data.slugs));
      })
      .catch(() => {});
  }, []);

  const toggle = async (slug: string, on: boolean) => {
    setError(null);
    /* Shown at once; put right by the answer, or put back if there is none. */
    setPublished((now) => {
      const next = new Set(now);
      if (on) next.add(slug);
      else next.delete(slug);
      return next;
    });
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, published: on }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const data: { slugs: string[] } = await response.json();
      setPublished(new Set(data.slugs));
    } catch {
      setPublished((now) => {
        const next = new Set(now);
        if (on) next.delete(slug);
        else next.add(slug);
        return next;
      });
      setError("That did not save. Is the development server still running?");
    }
  };

  const shown = posts.filter((post) =>
    filter === "all" ? true : published.has(post.slug) === (filter === "published"),
  );

  return (
    <>
      <div className="post-review__head">
        <p className="site-subhead post-review__count">
          {published.size} of {posts.length} published
        </p>
        <p className="site-label post-review__note">
          Saved to content/published-posts.json as you go. Commit it to publish.
        </p>
        <div className="post-review__filters">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="site-label post-review__filter"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {error ? (
          <p className="site-label post-review__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <ul className="post-review__list">
        {shown.map((post) => {
          const on = published.has(post.slug);
          const id = `review-${post.slug}`;
          return (
            <li key={post.slug} className="post-review__row" data-published={on ? "" : undefined}>
              <input
                id={id}
                type="checkbox"
                className="post-review__check"
                checked={on}
                onChange={(event) => toggle(post.slug, event.target.checked)}
              />
              <label htmlFor={id} className="post-review__thumb">
                {post.thumb ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={post.thumb} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className="site-label">{post.year}</span>
                )}
              </label>
              <label htmlFor={id} className="post-review__text">
                <span className="site-subhead post-review__title">{post.title}</span>
                <span className="site-label post-review__meta">
                  {[
                    post.date,
                    post.words ? `about ${count(post.words, "word")}` : "no text",
                    post.images ? count(post.images, "image") : null,
                    post.videos ? count(post.videos, "video") : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                {post.excerpt ? (
                  <span className="site-body-sm post-review__excerpt">{post.excerpt}</span>
                ) : null}
              </label>
              <a
                href={`/blog/${post.slug}`}
                target="_blank"
                rel="noreferrer"
                className="site-label post-review__open"
              >
                Read
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}
