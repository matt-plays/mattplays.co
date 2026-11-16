"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import CarouselHeader from "@/components/home/CarouselHeader";
import type { CarouselImage } from "@/components/home/WorkCarousel";

/**
 * Carousel, Zig Zag (3003:9459) -- the same header as the row layout, over
 * two rows of four that the images travel as one path:
 *
 *   in from the top left -> along row one -> round the right-hand turn ->
 *   back along row two -> out at the bottom left
 *
 * The four in each row stand straight on a shared baseline. The seven that
 * lead in, turn and lead out are "cuts": a little larger, a degree or two off
 * square, overlapping each other and running off the page.
 *
 * Every place on that path is a slot, written once below as the file's
 * numbers. An image is not tied to a slot -- the arrows move every image one
 * place along, and because each <li> keeps its image and only its numbers
 * change, the browser animates it to its new place, size and tilt.
 *
 * Paint order belongs to the slot, never to the image or to what is hovered:
 * a cut that is covered stays covered. Hovering a cut straightens its whole
 * group and moves the pieces apart instead.
 *
 * ARRIVAL STORYBOARD -- the images come in along the path, in two sweeps
 *
 *   first sight    the first seven arrive as one movement, left to right:
 *                  the lead-in, row one, and the first piece of the turn,
 *                  which is the tease of what runs off to the right
 *   further down   the other eight follow as a second movement: the rest of
 *                  the turn, row two from right to left, and the lead-out
 *
 * Each sweep has a line on the stage (ARRIVAL.lines); when the page has been
 * scrolled far enough for that line to come up to ARRIVAL.sight of the way
 * down the window, the sweep goes. Within a sweep each image starts
 * ARRIVAL.stagger after the one before it, arrives from the direction the
 * path reaches it by, a short way off (FROM), and eases to a stop -- no
 * overshoot; the spring is kept for the hover.
 *
 * Places only ever fill; scrolling back up does not empty them. None of this
 * runs for a visitor who has asked for reduced motion, or on a phone, where
 * the stage is a plain row; and the page is sent with every image in place,
 * so nothing is hidden if the script never runs.
 */

type Cluster = "in" | "turn" | "out";

interface Slot {
  /** Centre, in the file's pixels from the top left of the stage (1600 wide). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees clockwise. */
  r: number;
  /** Paint order. The file's layer order, bottom to top. */
  z: number;
  /** The group of cuts this slot belongs to; rows have none. */
  cluster?: Cluster;
  /** Where the cut moves to, from its resting place, when its group opens. */
  open?: [number, number];
}

const tile = (x: number, y: number, h: number, z: number): Slot => ({ x, y, w: 388, h, r: 0, z });

const cut = (
  cluster: Cluster,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  z: number,
  open: [number, number],
): Slot => ({ x, y, w, h, r, z, cluster, open });

/** The stage is the two rows: 1600 wide, this tall, in the file's pixels. */
const STAGE = { w: 1600, h: 1243 };

/* In path order. Rows are 3:2, 3:4, 1:1, 4:3 and then 1:1, 4:3, 3:4, 1:1 left
   to right; row two is listed right to left because that is the way the path
   runs through it. */
const SLOTS: Slot[] = [
  cut("in", -417.59, 3.07, 432, 432, -2, 4, [-8, -48]),
  cut("in", -193.52, 288.67, 432, 288, -1, 3, [-40, 44]),

  tile(194, 388, 258.67, 1),
  tile(598, 258.67, 517.33, 1),
  tile(1002, 323.33, 388, 1),
  tile(1406, 371.83, 291, 1),

  cut("turn", 1772.65, 445.34, 388, 258.67, 1, 2, [38, -90]),
  cut("turn", 1919, 704.67, 432, 540, 2, 5, [48, -10]),
  cut("turn", 1729.41, 913.07, 432, 432, 2, 6, [-70, 120]),

  tile(1406, 1048.67, 388, 7),
  tile(1002, 984, 517.33, 7),
  tile(598, 1097.17, 291, 7),
  tile(194, 1048.67, 388, 7),

  cut("out", -146.27, 1146.68, 388, 388, 0.9, 8, [-64, -40]),
  cut("out", -219.14, 1357.67, 388, 258.67, -2, 9, [-20, 90]),
];

/* The image that opens the carousel stands first in row one, not in the
   lead-in: that many slots come before it. */
const LEAD = 2;

const ARRIVAL = {
  /* How many places each sweep fills up to, and the line down the stage (in
     the file's pixels) that sets it off: row one coming into view, then row
     two about to. */
  upTo: [7, 15],
  lines: [140, 700],
  stagger: 70, //  ms between one image and the next within a sweep
  travel: 800, //  ms each image takes to arrive
  sight: 0.82, //  how far down the window a sweep's line must come
};

/* Where each place's image arrives from, relative to where it lands: back
   along the path, in the file's pixels. In path order, like SLOTS. */
const FROM: [number, number][] = [
  [-160, -70],
  [-140, -30],

  [-96, 0],
  [-96, 0],
  [-96, 0],
  [-96, 0],

  [-120, -20],
  [-50, -130],
  [90, -110],

  [96, 0],
  [96, 0],
  [96, 0],
  [96, 0],

  [120, -20],
  [70, -110],
];

/* Off the path, unseen. An image waits at WAITING to come in at the bottom
   left and goes to GONE after leaving at the top left. */
const GONE: Slot = { x: -760, y: -260, w: 432, h: 432, r: -5, z: 0 };
const WAITING: Slot = { x: -520, y: 1620, w: 388, h: 258.67, r: -5, z: 0 };

/* Fewer images than this and one would have to cross the whole stage to get
   from one end of the path to the other; empty tiles make up the number. */
const FEWEST = SLOTS.length + 2;

/*
 * Each group's reach: everything its cuts cover, resting or open. While a
 * group is open the pointer only has to stay inside this for it to stay open,
 * so a cut that has moved out from under the pointer does not snap back.
 */
const REACH = (["in", "turn", "out"] as const).reduce(
  (reach, cluster) => {
    const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    for (const slot of SLOTS) {
      if (slot.cluster !== cluster) continue;
      for (const [dx, dy] of [[0, 0], slot.open ?? [0, 0]]) {
        /* A tilted piece reaches a little past its straight box. */
        const pad = 12;
        box.left = Math.min(box.left, slot.x + dx - slot.w / 2 - pad);
        box.right = Math.max(box.right, slot.x + dx + slot.w / 2 + pad);
        box.top = Math.min(box.top, slot.y + dy - slot.h / 2 - pad);
        box.bottom = Math.max(box.bottom, slot.y + dy + slot.h / 2 + pad);
      }
    }
    reach[cluster] = box;
    return reach;
  },
  {} as Record<Cluster, { left: number; top: number; right: number; bottom: number }>,
);

const mod = (n: number, m: number) => ((n % m) + m) % m;

export interface WorkZigzagProps {
  title: string;
  year?: string;
  tags?: string[];
  description?: string;
  href: string;
  images: CarouselImage[];
  /** An id for the section, so it can be linked to from elsewhere. */
  id?: string;
}

export default function WorkZigzag({
  id,
  title,
  year,
  tags = [],
  description,
  href,
  images,
}: WorkZigzagProps) {
  const stage = useRef<HTMLUListElement>(null);
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<Cluster | null>(null);
  /* How many places along the path have filled. Null until the script has
     taken over: the page is sent, and first painted, with all of them full. */
  const [filled, setFilled] = useState<number | null>(null);
  /* The place the sweep now under way started from; null between sweeps. */
  const [sweepFrom, setSweepFrom] = useState<number | null>(null);

  const items: CarouselImage[] =
    images.length >= FEWEST
      ? images
      : [
          ...images,
          ...Array.from({ length: FEWEST - images.length }, (_, i) => ({
            id: `empty-${i}`,
            ratio: "1 / 1",
          })),
        ];
  const count = items.length;

  /* On a phone the stage is a plain scroller (see the stylesheet), and the
     arrows scroll it; everywhere else they deal the images along the path. */
  const step = (direction: 1 | -1) => {
    const el = stage.current;
    if (el && getComputedStyle(el).overflowX !== "visible") {
      const first = el.firstElementChild as HTMLElement | null;
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      el.scrollBy({ left: direction * ((first?.offsetWidth ?? 0) + gap), behavior: "smooth" });
      return;
    }
    setOffset((current) => current + direction);
  };

  /* Close once the pointer is out of the open group's reach. Listening on the
     window, because that reach runs outside the stage's own box. */
  useEffect(() => {
    if (!open) return;
    const onMove = (event: PointerEvent) => {
      const el = stage.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const unit = rect.width / STAGE.w;
      const x = (event.clientX - rect.left) / unit;
      const y = (event.clientY - rect.top) / unit;
      const reach = REACH[open];
      if (x < reach.left || x > reach.right || y < reach.top || y > reach.bottom) {
        /* Only close the group this listener was set up for: the pointer may
           have just gone straight onto a cut in another one, which has
           already asked to open. */
        setOpen((current) => (current === open ? null : current));
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [open]);

  /* Fill places as the page is scrolled. Layout effect, so the first frame
     after the script takes over already has the unfilled places empty. */
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (getComputedStyle(el).overflowX !== "visible") return;

    let reached = -1;
    let settle = 0;

    /* Run straight from the scroll event rather than on the next frame: it is
       one read of the stage's box, and a page that is not being painted (a
       background tab) still fills its places. */
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const unit = rect.width / STAGE.w;
      /* How far down the stage the sight line is, in the file's pixels. */
      const line = (window.innerHeight * ARRIVAL.sight - rect.top) / unit;
      let count = 0;
      ARRIVAL.lines.forEach((at, sweep) => {
        if (line > at) count = ARRIVAL.upTo[sweep];
      });
      if (count <= reached) return;
      /* A sweep is only played when it is seen arriving, not when the page
         opens already past it. One long scroll can set off both at once; they
         then run as a single sweep from wherever the path had got to. */
      if (reached >= 0) {
        setSweepFrom(reached);
        window.clearTimeout(settle);
        settle = window.setTimeout(
          () => setSweepFrom(null),
          (count - reached) * ARRIVAL.stagger + ARRIVAL.travel + 100,
        );
      }
      reached = count;
      setFilled(count);
    };

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      window.clearTimeout(settle);
    };
  }, []);

  const clusterOf = (target: EventTarget | null) =>
    ((target as Element | null)?.closest<HTMLElement>("[data-cluster]")?.dataset.cluster as
      | Cluster
      | undefined) ?? null;

  return (
    <section id={id} className="work-carousel work-carousel--zigzag">
      <div className="container-width w-container work-carousel__frame">
        <CarouselHeader
          title={title}
          year={year}
          tags={tags}
          description={description}
          href={href}
          onStep={step}
        />

        <ul
          ref={stage}
          className="work-zigzag"
          onPointerOver={(event) => {
            if (event.pointerType !== "mouse") return;
            const cluster = clusterOf(event.target);
            if (cluster) setOpen(cluster);
          }}
          onFocus={(event) => setOpen(clusterOf(event.target))}
          onBlur={() => setOpen(null)}
        >
          {items.map((image, index) => {
            const place = mod(index - offset + LEAD, count);
            const onPath = place < SLOTS.length;
            /* Off the path, the first half of the queue is still waiting to
               come in and the second half has already left. */
            const slot = onPath
              ? SLOTS[place]
              : place < SLOTS.length + (count - SLOTS.length) / 2
                ? WAITING
                : GONE;
            const media = image.src ? (
              <img src={image.src} loading="lazy" decoding="async" draggable={false} alt={image.title ?? ""} />
            ) : null;
            return (
              <li
                key={image.id}
                className="work-zigzag__item"
                data-cluster={slot.cluster}
                data-open={slot.cluster && slot.cluster === open ? "" : undefined}
                data-hidden={onPath ? undefined : ""}
                data-waiting={onPath && filled !== null && place >= filled ? "" : undefined}
                style={
                  {
                    "--x": slot.x,
                    "--y": slot.y,
                    "--w": slot.w,
                    "--h": slot.h,
                    "--r": slot.r,
                    "--z": slot.z,
                    "--ox": slot.open?.[0] ?? 0,
                    "--oy": slot.open?.[1] ?? 0,
                    "--place": Math.min(place, SLOTS.length),
                    "--from-x": onPath ? FROM[place][0] : 0,
                    "--from-y": onPath ? FROM[place][1] : 0,
                    /* Only while its sweep is under way: afterwards the
                       same properties go back to the hover's timing. */
                    ...(sweepFrom !== null && place >= sweepFrom && place < (filled ?? 0)
                      ? {
                          "--arrive-after": `${(place - sweepFrom) * ARRIVAL.stagger}ms`,
                          "--move": `${ARRIVAL.travel}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                        }
                      : null),
                    "--ratio": image.ratio,
                  } as CSSProperties
                }
              >
                {image.href && media ? <Link href={image.href}>{media}</Link> : media}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
