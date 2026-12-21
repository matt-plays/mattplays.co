"use client";

import { useEffect, useRef } from "react";

/**
 * The six-image strip from the 2026 About page (2807:5952), kept as its own
 * component rather than an ImageSection layout because it pans horizontally
 * as the page scrolls and has to measure itself to do it.
 *
 * In the file the six stand on one line, a gutter apart: they are different
 * heights and it is their feet that are level (the frame is bottom-aligned).
 * The strip is wider than the viewport and centred, so it overflows equally
 * on both sides; this component measures that total overflow into
 * `--strip-overflow` and the CSS pans the strip from its left edge to its
 * right edge across the section's trip through the viewport. Browsers without
 * `animation-timeline` support (and users preferring reduced motion) get a
 * static centred row. See `.infostrip-*` in styles/custom-embeds.css.
 *
 * WIDTH
 * Every photo is a third of the wrapper, less the two gutters between the
 * three of them -- which at the file's 1600 container is 522.67, exactly the
 * eight columns the file draws them on. Said as a third rather than as eight
 * columns on purpose: the grid coarsens to twelve columns at tablet and six
 * at mobile, so "eight columns" means two thirds of the page down there and
 * half of it further down still, and the row would swell as the window got
 * smaller. A third is a third at every width. Two of these used to be ten
 * columns across and stood a head above the rest; the file has levelled them.
 *
 * TWO SETS
 * The file holds two versions of the strip (2807:5952 and 3747:27515): the
 * same six shapes, a different photograph in each. Rather than pick one, the
 * page runs both -- one photo at a time turns over to its counterpart, so the
 * row is almost always a mixture and you come to notice, without being told,
 * that there is more here than six pictures. See `turning` below for how the
 * turns are spaced.
 */

/**
 * The six, in the order they stand. `a` and `b` are the same slot in the two
 * versions of the file's strip, and so are the same shape; `ratio` is that
 * shape, which is what holds the row's feet level before the photos arrive.
 */
const PHOTOS = [
  { a: "/images/Info-PhotoRow-a-01.webp", b: "/images/Info-PhotoRow-b-01.webp", ratio: "3 / 4" },
  { a: "/images/Info-PhotoRow-a-02.webp", b: "/images/Info-PhotoRow-b-02.webp", ratio: "3 / 2" },
  { a: "/images/Info-PhotoRow-a-03.webp", b: "/images/Info-PhotoRow-b-03.webp", ratio: "1 / 1" },
  { a: "/images/Info-PhotoRow-a-04.webp", b: "/images/Info-PhotoRow-b-04.webp", ratio: "4 / 3" },
  { a: "/images/Info-PhotoRow-a-05.webp", b: "/images/Info-PhotoRow-b-05.webp", ratio: "1 / 1" },
  { a: "/images/Info-PhotoRow-a-06.webp", b: "/images/Info-PhotoRow-b-06.webp", ratio: "4 / 3" },
];

/*
 * TURNING
 *
 * One photo turns at a time, and the row never turns two at once: a row that
 * changes all together is a slideshow, and a slideshow announces itself. One
 * at a time, with the others holding still, is something you catch out of the
 * corner of your eye and then wait for.
 *
 *   every   how long between turns, and how much that wait is allowed to
 *           wander either side of itself. A fixed wait is a metronome, and
 *           a metronome is the other way a thing announces itself
 *   fade    how long the one underneath takes to come through
 *   rest    how many turns must go by before a photo may turn again, so the
 *           same one does not flicker back and forth while the rest sit
 *
 * Adjacent photos are kept from turning one after the other as well, since
 * two neighbours going in a row reads as a wave crossing the strip rather
 * than as the strip breathing.
 */
const TURN = { every: 2600, wander: 1100, rest: 3 };

/** A whole number in [0, n). */
const upTo = (n: number) => Math.floor(Math.random() * n);

export default function InfoPhotoStrip() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const strip = stripRef.current;
    if (!section || !strip) return;

    const update = () => {
      const first = strip.firstElementChild?.getBoundingClientRect();
      const last = strip.lastElementChild?.getBoundingClientRect();
      // Rigid translation keeps (last.right - first.left) invariant, so this
      // is safe to measure mid-animation.
      const contentWidth = first && last ? last.right - first.left : 0;
      const overflow = Math.max(0, contentWidth - section.clientWidth);
      strip.style.setProperty("--strip-overflow", `${overflow}px`);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(section);
    ro.observe(strip);
    return () => ro.disconnect();
  }, []);

  /*
   * The turning. It is all done here rather than in state because nothing
   * about it belongs to React: a turn is one attribute on one element, and
   * re-rendering the row six times a minute to move it would be the long way
   * round to the same frame.
   */
  useEffect(() => {
    const section = sectionRef.current;
    const strip = stripRef.current;
    if (!section || !strip) return;

    /* Asked for less motion: the strip stands as the first version of it,
       which is what the markup already is. */
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (calm.matches) return;

    const items = [...strip.children] as HTMLElement[];
    if (items.length < 2) return;

    /* How many turns ago each one last went, counted up from the start so
       that the opening few turns are spread out too. */
    const lastTurn = items.map(() => -TURN.rest);
    let turns = 0;
    let previous = -2;
    let timer = 0;
    let watching = false;

    const next = () => {
      const spread = TURN.wander * (Math.random() * 2 - 1);
      timer = window.setTimeout(turn, Math.max(600, TURN.every + spread));
    };

    const turn = () => {
      const free = items
        .map((_, i) => i)
        .filter((i) => turns - lastTurn[i] >= TURN.rest && Math.abs(i - previous) !== 1);
      /* Everything is resting or next to the last one: let the rest rule go
         and only keep the neighbours apart, so a short row still turns. */
      const pool = free.length
        ? free
        : items.map((_, i) => i).filter((i) => Math.abs(i - previous) !== 1);
      const at = pool[upTo(pool.length)] ?? upTo(items.length);

      items[at].dataset.showing = items[at].dataset.showing === "b" ? "a" : "b";
      lastTurn[at] = turns;
      previous = at;
      turns += 1;
      next();
    };

    /* Only while it can be seen. A strip turning over in a part of the page
       nobody is looking at is work for nothing, and it would also mean the
       first thing a reader sees on arriving is a photo mid-fade. */
    const watch = new IntersectionObserver(
      ([seen]) => {
        if (seen.isIntersecting === watching) return;
        watching = seen.isIntersecting;
        if (watching) next();
        else window.clearTimeout(timer);
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    watch.observe(section);

    return () => {
      watch.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      ref={sectionRef}
      className="section-padding isphotorow infostrip-section image-section image-section--strip"
    >
      <div className="container-width w-container">
        <div ref={stripRef} className="image-section__strip infostrip-strip">
          {PHOTOS.map((photo) => (
            <div
              key={photo.a}
              className="image-section__item infostrip-photo"
              data-showing="a"
              style={{ aspectRatio: photo.ratio }}
            >
              {/* Both versions are in the page from the start, one over the
                  other; a turn is which of the two is lit. Fetching the
                  second only when it was wanted would mean a photo fading
                  into nothing while the file came down the wire. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.a} loading="lazy" decoding="async" alt="" data-version="a" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.b} loading="lazy" decoding="async" alt="" data-version="b" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
