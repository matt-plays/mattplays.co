"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import SlotFilm from "@/components/home/SlotFilm";

/**
 * The stack of images at the centre of the home hero (2685:2484).
 *
 * At rest it is the three the design draws, square to the page. Every few
 * seconds a new image is dealt on top, like a card being laid down, and the
 * one at the bottom drops away -- so three are on the table at once.
 *
 * DEAL STORYBOARD
 *
 *     0ms  a new image arrives on top: from a little way off in some
 *          direction, tilted, slightly oversize, and springs into place
 *     0ms  the one at the bottom of the stack starts to fade
 *   420ms  that one is gone
 *   760ms  the new one has settled
 *
 * No two deals are the same. Each card is given, as it is dealt:
 *
 *   where it comes from   any direction, ENTRY.distance away
 *   how it is tilted      ENTRY.tilt degrees either way, on the way in
 *   how it comes to rest  square, or clearly turned -- never nearly square
 *
 * HOW A CARD LIES -- and why it is never "nearly"
 *
 * Two cards that are almost the same angle, or almost the same size, read as
 * a mistake: their edges run alongside each other a hair apart, or meet in a
 * sliver. So a card is dealt to lie one of two ways, and is checked against
 * the cards it will be lying on before it is let go (LIE below):
 *
 *   square   at 0 degrees and its own size. Only if no card under it is
 *            square with an edge close to one of its own.
 *   turned   2.5 to 4 degrees either way and 3% larger, after the file's
 *            own example (image 1798: turned, 537 on a 522 stack, 30
 *            lower). Only if every card under it is at least 2.5 degrees
 *            away from it.
 *
 * Either way it is put down a little off centre, a different way each time,
 * and that is most of what keeps edges apart: square is the commoner lie,
 * so the stack is mostly straight, and it is where a card sits rather than
 * how far it is turned that separates it from the one below.
 *
 * A few lies are tried; the first that is clear of every card staying on the
 * table is used, and if none is, the one furthest in angle from them.
 *
 * These are rolled in the browser at the moment of the deal, never on the
 * server, so the page that is sent and the page that hydrates always agree.
 *
 * It only runs while the hero is on screen and the tab is in front, and not
 * at all for a visitor who has asked for reduced motion.
 *
 * A click (or Enter / Space with the stack in focus) deals the next card
 * there and then, and starts the wait for the automatic one over again -- so
 * the stack can be gone through by hand, as fast as it is clicked. That works
 * for a reduced-motion visitor too; the stylesheet just lands the card
 * without the travel.
 */

const TIMING = {
  hold: 4200, //  a card sits on top this long
  leave: 420, //  the bottom card fading out
};

/* How a dealt card lies once it has landed. See the note above. */
const LIE = {
  square: 0.6, //       share of tries that are square rather than turned
  turn: [2.5, 4], //    degrees a turned card lies at, either way
  apart: 2.5, //        degrees two cards must differ by, unless they are parallel
  clear: 3, //          % of the stack's width two parallel edges must be apart
  grow: 1.03, //        how much larger a turned card is
  across: [1, 5], //    % of the stack's width a card sits off centre, either way
  down: [1.5, 5], //    % of the stack's height it sits off centre, up or down
  tries: 40, //         lies to try before settling for the least bad
};

/* A card's width as a share of the stack's, and its shape (width / height),
   by ratio. The widths are the stylesheet's --card-w. */
const WIDTH: Record<StackRatio, number> = { "4/5": 100, "3/2": 142.3, "16/9": 142.5, "1/1": 112 };
const SHAPE: Record<StackRatio, number> = { "4/5": 4 / 5, "3/2": 3 / 2, "16/9": 16 / 9, "1/1": 1 };

/* How a dealt card travels. */
const ENTRY = {
  distance: 9, //     cqw from where it lands
  tilt: [4, 11], //   degrees off its resting angle, at the start
};

export type StackRatio = "4/5" | "3/2" | "16/9" | "1/1";

export interface StackImage {
  id: string;
  /** Omitted, the card is dealt empty: a bare box on the subtle surface. */
  src?: string;
  srcSet?: string;
  /** The slot is a video in the file: this plays, and `src` is its poster. */
  video?: string;
  ratio: StackRatio;
  /** Nudge off centre, as a percentage of the stack's width / height. */
  ox?: number;
  oy?: number;
}

export interface HeroStackProps {
  /** Bottom to top. The first three are what the stack shows at rest. */
  images: StackImage[];
  className?: string;
  style?: CSSProperties;
}

/** How a card lies: its angle, its size, and how far off its centre. */
interface Lie {
  /** Degrees it rests at. */
  rest: number;
  /** Its size against its shape's own. */
  scale: number;
  /** Off centre, as a percentage of the stack's width / height. */
  nx: number;
  ny: number;
}

/** One card on the table: which image, and how this deal of it went. */
interface Card extends Lie {
  index: number;
  /** Where it was dealt from; absent on the three the stack starts with. */
  entry?: { x: number; y: number; tilt: number };
}

const SQUARE: Lie = { rest: 0, scale: 1, nx: 0, ny: 0 };

const either = () => (Math.random() < 0.5 ? -1 : 1);
const between = ([least, most]: number[]) => least + Math.random() * (most - least);

/** A card's four edges, in percent of the stack's width, from its centre. */
function edges(image: StackImage, lie: Lie) {
  const w = WIDTH[image.ratio] * lie.scale;
  const h = w / SHAPE[image.ratio];
  const x = (image.ox ?? 0) + lie.nx;
  /* The stack is 4:5, so a percent of its height is 1.25 of its width. */
  const y = ((image.oy ?? 0) + lie.ny) * 1.25;
  return [x - w / 2, x + w / 2, y - h / 2, y + h / 2];
}

/** Would these two, lying like this, make a tangent? */
function tangent(a: [StackImage, Lie], b: [StackImage, Lie]) {
  const turn = Math.abs(a[1].rest - b[1].rest);
  if (turn >= LIE.apart) return false;
  /* Nearly the same angle and not the same: the worst of both. */
  if (turn > 0.01) return true;
  /* Parallel: fine, as long as no edge runs close alongside its opposite
     number. */
  const one = edges(...a);
  const other = edges(...b);
  return one.some((edge, i) => Math.abs(edge - other[i]) < LIE.clear);
}

/** A way for a new card to lie that is clear of the cards it will lie on. */
function lieOn(image: StackImage, under: [StackImage, Lie][]): Lie {
  let fallback: Lie = SQUARE;
  let widest = -1;
  for (let attempt = 0; attempt < LIE.tries; attempt++) {
    /* Square is in the running on every try, not just the first: when the
       two cards underneath lean opposite ways it is the only lie clear of
       both. */
    const square = Math.random() < LIE.square;
    const lie: Lie = {
      rest: square ? 0 : either() * between(LIE.turn),
      scale: square ? 1 : LIE.grow,
      nx: either() * between(LIE.across),
      ny: either() * between(LIE.down),
    };
    if (!under.some((card) => tangent([image, lie], card))) return lie;
    /* Not clear: remember it if it is at least the furthest turned from them. */
    const gap = Math.min(...under.map(([, other]) => Math.abs(lie.rest - other.rest)));
    if (gap > widest) {
      widest = gap;
      fallback = lie;
    }
  }
  return fallback;
}

function deal(index: number, images: StackImage[], staying: Card[]): Card {
  const lie = lieOn(
    images[index],
    staying.map((card) => [images[card.index], card]),
  );
  const from = Math.random() * Math.PI * 2;
  return {
    index,
    ...lie,
    entry: {
      x: Math.cos(from) * ENTRY.distance,
      y: Math.sin(from) * ENTRY.distance,
      tilt: lie.rest + either() * between(ENTRY.tilt),
    },
  };
}

export default function HeroStack({ images, className, style }: HeroStackProps) {
  const root = useRef<HTMLDivElement>(null);
  /* Bottom to top, plus the card on its way out underneath them. */
  const [table, setTable] = useState<{ cards: Card[]; leaving: Card | null }>(() => ({
    cards: images.slice(0, 3).map((_, index) => ({ index, ...SQUARE })),
    leaving: null,
  }));
  /* The cards on the table as of the last deal, for the next one to be
     checked against without waiting for a render. */
  const onTable = useRef(table.cards);
  const [onScreen, setOnScreen] = useState(false);
  const [awake, setAwake] = useState(true);
  /* Counts the deals made by hand; each one restarts the automatic wait. */
  const [byHand, setByHand] = useState(0);
  const next = useRef(3);
  const busy = useRef(false);
  const timer = useRef(0);

  /* Take the next image off the pile, and warm the one after it. */
  const draw = useCallback(() => {
    const index = next.current % images.length;
    next.current = index + 1;
    const upcoming = images[next.current % images.length];
    if (upcoming?.src) new Image().src = upcoming.src;
    return index;
  }, [images]);

  /*
   * `now` is a deal that will not wait: if a card is still fading out from
   * the last one it is taken off the table at once, so every click lands.
   * The automatic deal passes nothing and simply skips a beat instead.
   */
  const advance = useCallback(
    (now = false) => {
      if (images.length < 4) return;
      if (busy.current && !now) return;
      window.clearTimeout(timer.current);
      busy.current = true;
      const [leaving, ...staying] = onTable.current;
      const cards = [...staying, deal(draw(), images, staying)];
      onTable.current = cards;
      setTable({ cards, leaving });
      timer.current = window.setTimeout(() => {
        setTable(({ cards }) => ({ cards, leaving: null }));
        busy.current = false;
      }, TIMING.leave);
    },
    [draw, images],
  );

  const dealByHand = useCallback(() => {
    advance(true);
    setByHand((count) => count + 1);
  }, [advance]);

  /* On screen, tab in front. */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      threshold: 0.25,
    });
    io.observe(el);
    const visibility = () => setAwake(!document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    if (!onScreen || !awake) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => advance(), TIMING.hold);
    return () => window.clearInterval(id);
    /* byHand is here so that a deal made by hand starts the wait again. */
  }, [advance, awake, onScreen, byHand]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const shown = table.leaving ? [table.leaving, ...table.cards] : table.cards;

  return (
    <div
      ref={root}
      className={["hero-stack", className].filter(Boolean).join(" ")}
      style={style}
      role="button"
      tabIndex={0}
      aria-label="Show the next image"
      onClick={dealByHand}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        dealByHand();
      }}
    >
      {shown.map((card, layer) => {
        const image = images[card.index];
        return (
          <div
            key={image.id}
            className="hero-stack__card"
            data-ratio={image.ratio}
            data-dealt={card.entry ? "" : undefined}
            data-leaving={card === table.leaving ? "" : undefined}
            style={
              {
                zIndex: layer,
                "--ox": ((image.ox ?? 0) + card.nx).toFixed(2),
                "--oy": ((image.oy ?? 0) + card.ny).toFixed(2),
                "--rest": `${card.rest.toFixed(2)}deg`,
                "--card-scale": card.scale,
                "--from-x": card.entry?.x.toFixed(2),
                "--from-y": card.entry?.y.toFixed(2),
                "--from-tilt": card.entry ? `${card.entry.tilt.toFixed(2)}deg` : undefined,
              } as CSSProperties
            }
          >
            {image.video ? (
              <SlotFilm src={image.video} poster={image.src} />
            ) : image.src ? (
              <img
                src={image.src}
                srcSet={image.srcSet}
                sizes="(max-width: 767px) 120vw, 52vw"
                loading={card.index < 3 ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
                alt=""
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
