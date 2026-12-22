"use client";

import { useEffect, useRef, useState } from "react";
import AnchorLink from "@/components/AnchorLink";
import type { PostHeading } from "@/components/blog/PostBody";

/**
 * The list of a post's sections that stands in its left margin
 * (.TextRow-ArticleNav, 2680:10060).
 *
 * It follows the reader down the post and says where they are: the section
 * being read is in the accent, with a longer tick, the way the one under the
 * pointer is. A section is the one being read from the moment its heading
 * comes up to a line a third of the way down the window, until the next one
 * does; before the first, none is.
 *
 * The margin it stands in is not always empty. An image or a quote is wider
 * than the copy and, on all but a very wide screen, runs under the list; the
 * list steps out of the way while one goes by and comes back after it.
 *
 * Without the script it is the plain list of links it is in the markup,
 * beside the top of the post (styles/editorial.css, the rails).
 */

/* How far down the window the reading line is. */
const LINE = 1 / 3;
/* How near a wide thing may come, above or below, before the list goes. */
const CLEAR = 24;

export default function PostNav({ headings }: { headings: PostHeading[] }) {
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [follow, setFollow] = useState(false);
  const [away, setAway] = useState(false);

  useEffect(() => {
    const el = nav.current;
    const article = el?.closest(".post__article");
    if (!el || !article) return;
    setFollow(true);

    const marks = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((mark): mark is HTMLElement => mark !== null);

    /* What could run under the list: found again whenever the layout moves. */
    let wide: Element[] = [];
    const survey = () => {
      const edge = el.getBoundingClientRect().right;
      wide = edge
        ? [...article.querySelectorAll(".post__body > *")].filter(
            (child) => child.getBoundingClientRect().left < edge,
          )
        : [];
    };

    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * LINE;
      let current: string | null = null;
      for (const mark of marks) {
        if (mark.getBoundingClientRect().top > line) break;
        current = mark.id;
      }
      /* A last section too short to reach the line is still the one read
         once the page has nowhere further to go. */
      const end = document.documentElement.scrollHeight - window.innerHeight;
      if (marks.length && end > 0 && window.scrollY >= end - 2) current = marks[marks.length - 1].id;
      setActive(current);

      const box = el.getBoundingClientRect();
      setAway(
        box.width > 0 &&
          wide.some((child) => {
            const other = child.getBoundingClientRect();
            return other.bottom > box.top - CLEAR && other.top < box.bottom + CLEAR;
          }),
      );
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    const resurvey = () => {
      survey();
      queue();
    };

    survey();
    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", resurvey);
    /* Images arriving change where everything is. */
    const watch = new ResizeObserver(resurvey);
    watch.observe(article);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", resurvey);
      watch.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [headings]);

  return (
    <nav
      ref={nav}
      className="post__rail-inner"
      aria-label="In this post"
      data-follow={follow ? "" : undefined}
      data-away={away ? "" : undefined}
      inert={away}
    >
      <ul className="post-nav">
        {headings.map((heading) => (
          <li key={heading.id}>
            <AnchorLink
              to={heading.id}
              className="site-label post-nav__link"
              current={heading.id === active}
            >
              <span className="post-nav__tick" aria-hidden="true" />
              <span className="post-nav__text">{heading.text}</span>
            </AnchorLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
