"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

/**
 * The stack of images at the centre of the home hero (2685:2484).
 *
 * At rest it is the three the design draws. Every few seconds it turns over,
 * and there are two ways it can do that -- both are here so they can be
 * compared on the page, and whichever loses is one branch to delete.
 *
 * FLASH STORYBOARD                       DEAL STORYBOARD
 *
 *     0ms  front image blinks out:           0ms  a new image arrives on top:
 *          on / off / on / off                    from below, tilted, oversize
 *   360ms  it is gone; the one behind        0ms  the one at the bottom of the
 *          is now the front and steps             stack starts to fade
 *          forward (scale .955 -> 1)        420ms  that one is gone
 *   360ms  a new image slides in at the     760ms  the new one has settled
 *          BACK of the stack, unseen
 *   880ms  settled
 *
 * So Flash runs the stack like a deck being cut -- what was hidden comes
 * forward -- and Deal runs it like cards being laid down. Either way three
 * are on the table at once.
 *
 * It only runs while the hero is on screen and the tab is in front, and not
 * at all for a visitor who has asked for reduced motion.
 */

const TIMING = {
  hold: 4200, //  a card sits at the front this long
  flash: 360, //  the blink (two flashes: stays under three a second)
  leave: 420, //  Deal: the bottom card fading out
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

type Mode = "flash" | "deal";

export interface HeroStackProps {
  /** Bottom to top. The first three are what the stack shows at rest. */
  images: StackImage[];
  className?: string;
  style?: CSSProperties;
}

export default function HeroStack({ images, className, style }: HeroStackProps) {
  const root = useRef<HTMLDivElement>(null);
  /* Indices into `images`, bottom to top. */
  const [cards, setCards] = useState<number[]>(() => images.slice(0, 3).map((_, i) => i));
  const [leaving, setLeaving] = useState<number | null>(null);
  const [flashing, setFlashing] = useState(false);
  /* Which card last changed place, and how -- drives the entrance styles. */
  const [arrival, setArrival] = useState<{ front: number; under: number } | null>(null);
  const [mode, setMode] = useState<Mode>("flash");
  const [onScreen, setOnScreen] = useState(false);
  const [awake, setAwake] = useState(true);
  const [panel, setPanel] = useState(false);
  const next = useRef(3);
  const busy = useRef(false);
  const timers = useRef<number[]>([]);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  /* Take the next image off the pile, and warm the one after it. */
  const draw = useCallback(() => {
    const index = next.current % images.length;
    next.current = index + 1;
    const upcoming = images[next.current % images.length];
    if (upcoming) new Image().src = upcoming.src;
    return index;
  }, [images]);

  const advance = useCallback(() => {
    if (busy.current || images.length < 4) return;
    busy.current = true;
    const incoming = draw();

    if (mode === "flash") {
      /* Clear the last entrance first: a card still marked as having stepped
         forward would keep that animation and never blink. */
      setArrival(null);
      setFlashing(true);
      later(() => {
        setFlashing(false);
        setCards((c) => {
          setArrival({ front: c[c.length - 2], under: incoming });
          return [incoming, ...c.slice(0, -1)];
        });
        busy.current = false;
      }, TIMING.flash);
      return;
    }

    setCards((c) => {
      setLeaving(c[0]);
      setArrival({ front: incoming, under: -1 });
      return [...c.slice(1), incoming];
    });
    later(() => {
      setLeaving(null);
      busy.current = false;
    }, TIMING.leave);
  }, [draw, images.length, later, mode]);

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

  /* ?stack=deal picks the option; the switch shows in development, or on any
     build with ?levers, the same way the gallery's panel does. */
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const asked = query.get("stack");
    if (asked === "flash" || asked === "deal") setMode(asked);
    setPanel(query.has("levers") || query.has("stack") || process.env.NODE_ENV === "development");
  }, []);

  useEffect(() => {
    if (!onScreen || !awake) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(advance, TIMING.hold);
    return () => window.clearInterval(id);
  }, [advance, awake, onScreen]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, []);

  const shown = leaving === null ? cards : [leaving, ...cards];
  const front = cards[cards.length - 1];

  return (
    <div
      ref={root}
      className={["hero-stack", className].filter(Boolean).join(" ")}
      style={style}
      data-mode={mode}
    >
      {shown.map((index, layer) => {
        const image = images[index];
        const entered =
          arrival && mode === "deal" && arrival.front === index
            ? "deal"
            : arrival && mode === "flash" && arrival.front === index
              ? "forward"
              : arrival && arrival.under === index
                ? "under"
                : undefined;
        return (
          <div
            key={image.id}
            className="hero-stack__card"
            data-ratio={image.ratio}
            data-enter={entered}
            data-flash={flashing && index === front ? "" : undefined}
            data-leaving={index === leaving ? "" : undefined}
            style={
              {
                zIndex: layer,
                "--ox": image.ox ?? 0,
                "--oy": image.oy ?? 0,
              } as CSSProperties
            }
          >
            <img
              src={image.src}
              srcSet={image.srcSet}
              sizes="(max-width: 767px) 120vw, 52vw"
              loading={index < 3 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              alt=""
            />
          </div>
        );
      })}

      {panel
        ? createPortal(
            <div className="hero-stack__panel" role="group" aria-label="Hero stack animation">
              <span className="mono size-2xs">Stack</span>
              {(["flash", "deal"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  className="hero-stack__option"
                  aria-pressed={mode === option}
                  onClick={() => setMode(option)}
                >
                  {option === "flash" ? "Flash out" : "Deal on top"}
                </button>
              ))}
              <button type="button" className="hero-stack__option" onClick={advance}>
                Next
              </button>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
