"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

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
 *   how it comes to rest  usually square or 1 degree off, and once in a
 *                         long while 2 -- the odds are in REST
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

/* How a dealt card lies once it has landed. Shares of all deals; the rest
   land square. Either direction is equally likely. */
const REST = {
  one: 0.5, //   1 degree off
  two: 0.04, //  2 degrees off: rare on purpose
};

/* How a dealt card travels. */
const ENTRY = {
  distance: 9, //     cqw from where it lands
  tilt: [4, 11], //   degrees off its resting angle, at the start
};

export type StackRatio = "4/5" | "3/2" | "16/9" | "1/1";

export interface StackImage {
  id: string;
  src: string;
  srcSet?: string;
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

/** One card on the table: which image, and how this deal of it went. */
interface Card {
  index: number;
  /** Degrees it rests at. */
  rest: number;
  /** Where it was dealt from; absent on the three the stack starts with. */
  entry?: { x: number; y: number; tilt: number };
}

const either = () => (Math.random() < 0.5 ? -1 : 1);

function deal(index: number): Card {
  const roll = Math.random();
  const off = roll < REST.two ? 2 : roll < REST.two + REST.one ? 1 : 0;
  const rest = off * either();
  const from = Math.random() * Math.PI * 2;
  const [least, most] = ENTRY.tilt;
  return {
    index,
    rest,
    entry: {
      x: Math.cos(from) * ENTRY.distance,
      y: Math.sin(from) * ENTRY.distance,
      tilt: rest + either() * (least + Math.random() * (most - least)),
    },
  };
}

export default function HeroStack({ images, className, style }: HeroStackProps) {
  const root = useRef<HTMLDivElement>(null);
  /* Bottom to top, plus the card on its way out underneath them. */
  const [table, setTable] = useState<{ cards: Card[]; leaving: Card | null }>(() => ({
    cards: images.slice(0, 3).map((_, index) => ({ index, rest: 0 })),
    leaving: null,
  }));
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
    if (upcoming) new Image().src = upcoming.src;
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
      const card = deal(draw());
      setTable(({ cards }) => ({ cards: [...cards.slice(1), card], leaving: cards[0] }));
      timer.current = window.setTimeout(() => {
        setTable(({ cards }) => ({ cards, leaving: null }));
        busy.current = false;
      }, TIMING.leave);
    },
    [draw, images.length],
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
                "--ox": image.ox ?? 0,
                "--oy": image.oy ?? 0,
                "--rest": `${card.rest}deg`,
                "--from-x": card.entry?.x.toFixed(2),
                "--from-y": card.entry?.y.toFixed(2),
                "--from-tilt": card.entry ? `${card.entry.tilt.toFixed(2)}deg` : undefined,
              } as CSSProperties
            }
          >
            <img
              src={image.src}
              srcSet={image.srcSet}
              sizes="(max-width: 767px) 120vw, 52vw"
              loading={card.index < 3 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              alt=""
            />
          </div>
        );
      })}
    </div>
  );
}
