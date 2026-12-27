"use client";
/* eslint-disable @next/next/no-img-element */

import { BlossomCarousel, type BlossomCarouselHandle } from "@blossom-carousel/react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import CarouselHeader, { type CarouselHeaderEdit } from "@/components/home/CarouselHeader";
import SlotFilm from "@/components/home/SlotFilm";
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
 * numbers. An image is not tied to a slot: it has a position along the path,
 * and wherever that falls between two slots it is drawn part-way between
 * them -- place, size and tilt.
 *
 * DRAGGING -- the path is driven by a scroller
 *
 * The stage sits in a native horizontal scroller that shows nothing moving:
 * the stage is stuck to its left edge, and behind it is a run of snap stops,
 * one for each place, a row's pitch (STEP) apart. How far the scroller has
 * been scrolled is how far along the path the images are. So everything
 * that can scroll it moves the work: the arrows, a trackpad, a finger -- and
 * a mouse drag, which is Blossom (@blossom-carousel/react) on the scroller,
 * with its momentum, and its snap to the nearest place when let go. A drag
 * that starts on an image does not follow its link; a click still does.
 *
 * On row one an image moves exactly as far as the pointer does. The path has
 * no end, and the scroller is made to seem to have none: it holds LAPS laps
 * of stops, and whenever it comes to rest outside the middle lap it is put
 * back a whole lap, which changes nothing that can be seen.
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
  /** One of the two rows, where an image stands on the row's baseline. */
  row?: boolean;
  /** The group of cuts this slot belongs to; rows have none. */
  cluster?: Cluster;
  /** Where the cut moves to, from its resting place, when its group opens. */
  open?: [number, number];
}

const tile = (x: number, y: number, h: number, z: number): Slot => ({
  x,
  y,
  w: 388,
  h,
  r: 0,
  z,
  row: true,
});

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
   runs through it. Those shapes are how the file draws its placeholders: an
   image keeps its own shape wherever it is (see `seat`), and what a slot
   gives it is a place, a width, and for a row the line to stand on. */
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

/* One place along the path, as a length of scroll: a row's pitch in the
   file's pixels (a 388 tile and its 16 gutter), so row one follows the
   pointer exactly. styles/home.css sets the stops this far apart. */
const STEP = 404;

/* The line down the stage (in the file's pixels) below which a drag is on
   row two: under the tallest tile of row one, over the tallest of row two. */
const ROW_TWO = 880;

/* Where the pointer really is, for a pointermove this component has handed
   to Blossom mirrored (see `mirror` below). */
const TRUE_X = new WeakMap<Event, number>();

/* Laps of the path the scroller holds, and the one it rests in. */
const LAPS = 3;
const HOME_LAP = 1;

/* Closer to a place than this and the scroller is on it. */
const ON_A_PLACE = 0.004;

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

/** A CSS aspect-ratio ("3 / 2") as a number: width over height. */
function shapeOf(ratio: string) {
  const [w, h] = ratio.split("/").map(Number);
  return w > 0 && h > 0 ? w / h : w > 0 ? w : 1;
}

/**
 * Where an image of a given shape sits in a slot. A slot gives a place and a
 * width; the height is the image's own, from its shape, so an image is the
 * same shape wherever on the path it is. In a row it stands on the row's
 * baseline -- the foot of the slot as the file draws it -- and anywhere else
 * it is centred on the slot.
 */
function seat(slot: Slot, shape: number) {
  const h = slot.w / shape;
  return { x: slot.x, y: slot.row ? slot.y + slot.h / 2 - h / 2 : slot.y, w: slot.w };
}

const mod = (n: number, m: number) => ((n % m) + m) % m;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const tidy = (n: number) => Math.round(n * 100) / 100;

export interface WorkZigzagProps {
  title: string;
  year?: string;
  tags?: string[];
  description?: string;
  /** What the header's button says, and what makes the header editable in
      edit mode: both go straight through to CarouselHeader. */
  cta?: string;
  edit?: CarouselHeaderEdit;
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
  cta,
  edit,
  href,
  images,
}: WorkZigzagProps) {
  const scroller = useRef<BlossomCarouselHandle>(null);
  const stage = useRef<HTMLUListElement>(null);
  /* How far along the path the images are, in places; whole when at rest. */
  const [along, setAlong] = useState(0);
  /* Being scrolled or dragged, or still gliding to a stop. */
  const [moving, setMoving] = useState(false);
  /* Where the arrows are sending it, so quick presses add up. */
  const goal = useRef<number | null>(null);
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
  const stops = count * LAPS;

  /* A place on the path, or one of the two places off it. Off the path, the
     first half of the queue is still waiting to come in and the second half
     has already left. */
  const slotAt = (place: number) =>
    place < SLOTS.length
      ? SLOTS[place]
      : place < SLOTS.length + (count - SLOTS.length) / 2
        ? WAITING
        : GONE;

  /* On a phone the stage is a plain scroller (see the stylesheet), and the
     arrows scroll it; everywhere else they send the path on by one place. */
  const step = (direction: 1 | -1) => {
    const el = stage.current;
    if (!el) return;
    if (getComputedStyle(el).overflowX !== "visible") {
      const first = el.firstElementChild as HTMLElement | null;
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      el.scrollBy({ left: direction * ((first?.offsetWidth ?? 0) + gap), behavior: "smooth" });
      return;
    }
    const track = scroller.current?.element;
    const pitch = (el.getBoundingClientRect().width / STAGE.w) * STEP;
    if (!track || !pitch) return;
    const from = goal.current ?? Math.round(track.scrollLeft / pitch);
    goal.current = Math.max(0, Math.min(from + direction, stops - 1));
    track.scrollTo({
      left: goal.current * pitch,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  /* Read the scroller: how far it has gone is how far along the path the
     images are. Layout effect, so it is at its resting place before the
     first paint. */
  useLayoutEffect(() => {
    const track = scroller.current?.element;
    const el = stage.current;
    if (!track || !el) return;

    const onPath = () => getComputedStyle(el).overflowX === "visible";
    const pitch = () => (el.getBoundingClientRect().width / STAGE.w) * STEP;

    /* The whole place it last came to rest on. */
    let place = HOME_LAP * count;
    let held = false;
    let rest = 0;
    /* Set while the scroller is being put somewhere by this code, so the
       scroll that follows is not taken for the visitor moving it. */
    let placing = false;

    const put = (to: number) => {
      const left = to * pitch();
      if (Math.abs(track.scrollLeft - left) < 0.5) return;
      placing = true;
      track.scrollTo({ left, behavior: "instant" });
    };

    /* Come to rest: note the place, and if it is outside the middle lap,
       go back a whole lap -- the same picture, with room either side again. */
    const settle = () => {
      window.clearTimeout(rest);
      if (held || !onPath()) return;
      const size = pitch();
      if (!size) return;
      const at = track.scrollLeft / size;
      /* Between two places: something is still bringing it to one. */
      if (Math.abs(at - Math.round(at)) > ON_A_PLACE * 4) {
        rest = window.setTimeout(settle, 160);
        return;
      }
      place = Math.round(at);
      const lap = Math.floor(place / count);
      if (lap !== HOME_LAP) {
        place += (HOME_LAP - lap) * count;
        put(place);
      }
      goal.current = null;
      setAlong(place);
      setMoving(false);
    };

    const onScroll = () => {
      if (!onPath()) return;
      const size = pitch();
      if (!size) return;
      setAlong(track.scrollLeft / size);
      if (placing) {
        placing = false;
        return;
      }
      setMoving(true);
      /* For browsers with no scrollend: no scroll for a moment is the end. */
      window.clearTimeout(rest);
      rest = window.setTimeout(settle, 160);
    };

    /* The path comes back along row two, so there the images move against
       the scroller: dragged as it stands, a tile would run away from the
       pointer. Blossom works a drag out from clientX and offers no way to
       turn one round, so a drag that starts on row two is handed to it
       mirrored about the point it started from -- every move, and so the
       throw at the end of it too. Capture, to get there before Blossom. */
    let mirror: number | null = null;
    const onDown = (event: PointerEvent) => {
      held = true;
      const rect = el.getBoundingClientRect();
      const y = ((event.clientY - rect.top) / rect.width) * STAGE.w;
      mirror = onPath() && event.pointerType === "mouse" && y > ROW_TWO ? event.clientX : null;
    };
    const onDrag = (event: PointerEvent) => {
      if (mirror === null) return;
      const x = event.clientX;
      TRUE_X.set(event, x);
      Object.defineProperty(event, "clientX", { value: 2 * mirror - x, configurable: true });
    };
    const onUp = () => {
      mirror = null;
      if (!held) return;
      held = false;
      window.clearTimeout(rest);
      rest = window.setTimeout(settle, 160);
    };

    /* The stops are a fraction of the stage apart, so when the stage changes
       size the place it was on is somewhere else: go to it. */
    const resize = new ResizeObserver(() => {
      if (onPath()) put(place);
    });

    if (onPath()) put(place);
    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("scrollend", settle);
    track.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onDrag, true);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    resize.observe(el);
    return () => {
      window.clearTimeout(rest);
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("scrollend", settle);
      track.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onDrag, true);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      resize.disconnect();
    };
  }, [count]);

  /* Close once the pointer is out of the open group's reach. Listening on the
     window, because that reach runs outside the stage's own box. */
  useEffect(() => {
    if (!open) return;
    const onMove = (event: PointerEvent) => {
      const el = stage.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const unit = rect.width / STAGE.w;
      const x = ((TRUE_X.get(event) ?? event.clientX) - rect.left) / unit;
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

  /* On a place, or as good as: draw it exactly there. */
  const near = Math.abs(along - Math.round(along)) < ON_A_PLACE;
  const where = near ? Math.round(along) : along;
  const still = near && !moving;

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
          cta={cta}
          edit={edit}
          href={href}
          onStep={step}
        />

        <BlossomCarousel ref={scroller} className="work-zigzag__scroller">
          <div className="work-zigzag__track" style={{ "--stops": stops } as CSSProperties}>
            <ul
              ref={stage}
              className="work-zigzag"
              data-moving={still ? undefined : ""}
              onPointerOver={(event) => {
                if (event.pointerType !== "mouse") return;
                const cluster = clusterOf(event.target);
                if (cluster) setOpen(cluster);
              }}
              onFocus={(event) => setOpen(clusterOf(event.target))}
              onBlur={() => setOpen(null)}
            >
              {items.map((image, index) => {
                /* Where this image is along the path, and the two places it
                   is between. */
                const at = mod(index - where + LEAD, count);
                const before = Math.floor(at) % count;
                const after = (before + 1) % count;
                const t = at - Math.floor(at);
                /* Its own shape, the whole way: only its place and its width
                   are the slots' to give. */
                const shape = shapeOf(image.ratio);
                const a = seat(slotAt(before), shape);
                const b = seat(slotAt(after), shape);
                const width = mix(a.w, b.w, t);
                /* Paint order, its group and its arrival belong to whichever
                   place it is nearer. */
                const place = t < 0.5 ? before : after;
                const slot = slotAt(place);
                const onPath = place < SLOTS.length;
                /* Coming on to the path or going off it, it fades as it goes. */
                const shown = mix(before < SLOTS.length ? 1 : 0, after < SLOTS.length ? 1 : 0, t);
                const media = !image.src ? null : image.video ? (
                  <SlotFilm src={image.video} poster={image.src} label={image.title} />
                ) : (
                  <img src={image.src} loading="lazy" decoding="async" draggable={false} alt={image.title ?? ""} />
                );
                return (
                  <li
                    key={image.id}
                    className="work-zigzag__item"
                    data-cluster={slot.cluster}
                    data-open={still && slot.cluster && slot.cluster === open ? "" : undefined}
                    data-hidden={shown > 0 ? undefined : ""}
                    data-waiting={onPath && filled !== null && place >= filled ? "" : undefined}
                    style={
                      {
                        "--x": tidy(mix(a.x, b.x, t)),
                        "--y": tidy(mix(a.y, b.y, t)),
                        "--w": tidy(width),
                        "--h": tidy(width / shape),
                        "--r": tidy(mix(slotAt(before).r, slotAt(after).r, t)),
                        "--z": slot.z,
                        "--o": tidy(shown),
                        "--ox": slot.open?.[0] ?? 0,
                        "--oy": slot.open?.[1] ?? 0,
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
                    {image.href && media ? (
                      <Link href={image.href} draggable={false}>
                        {media}
                      </Link>
                    ) : (
                      media
                    )}
                  </li>
                );
              })}
            </ul>

            {/* One stop for each place, lap after lap: what the scroller
                snaps to. Nothing to see or to read. */}
            {Array.from({ length: stops }, (_, i) => (
              <span
                key={i}
                className="work-zigzag__stop"
                style={{ "--i": i } as CSSProperties}
                aria-hidden="true"
              />
            ))}
          </div>
        </BlossomCarousel>
      </div>
    </section>
  );
}
