"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type AnimationEvent } from "react";
import SlotFilm from "@/components/home/SlotFilm";

/**
 * The picture frame of a feature piece (components/FeatureRow), and the way
 * it goes through the piece's pictures.
 *
 * ROTATE
 *
 *   While the frame is on screen the pictures turn by themselves: one every
 *   HOLD, each change a half-second fade, round to the first again. The
 *   pieces start `stagger` apart so they do not all turn together. Off
 *   screen, the frame is back on its first picture and still.
 *
 * WIPE -- not until the picture has arrived
 *
 *   The picture comes in by a wipe (components/WipeGroup). From the frame
 *   waiting empty until the wipe's block has gone, the frame stays on its
 *   first picture and does not turn.
 *
 * The pictures after the first lie over it in order, unseen. Showing the
 * n-th shows every one up to it, so a change is always one layer fading over
 * or off the one beneath, never two half-seen at once. They are lazy, so
 * they are fetched when the row comes near the screen and not before.
 *
 * A piece with one picture has nothing to go through and stays as it is. A
 * visitor who has asked for less motion is left on the first picture. The
 * fades are in styles/sections.css.
 */

/** How long each picture stays. */
const HOLD = 6000;
/** The first turn: after the wipe has brought the picture in. */
const FIRST_TURN = 3000;

export interface FeatureFrameProps {
  /** Omitted, the frame is drawn empty. */
  src?: string;
  /** For a slot that is a video in the file: it plays where the picture
      would be, with the picture as its poster (components/home/SlotFilm).
      The pictures after it turn over it as they always do. */
  video?: string;
  alt?: string;
  /** The pictures after the first, in the order they are gone through. */
  more?: string[];
  /** How long after its turn would start this piece waits, in ms. */
  stagger?: number;
}

export default function FeatureFrame({ src, video, alt = "", more = [], stagger = 0 }: FeatureFrameProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const count = src ? more.length + 1 : 0;

  /* The wipe has finished here. Until it has, a frame in a group that wipes
     (one that carries data-wipe) is left alone. */
  const arrived = useRef(false);
  const wiping = () => {
    const group = ref.current?.closest<HTMLElement>("[data-wipe]");
    return Boolean(group) && !arrived.current;
  };

  useEffect(() => {
    const el = ref.current;
    if (!el || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timer: number | undefined;
    const stop = () => {
      window.clearTimeout(timer);
      timer = undefined;
      setActive(0);
    };
    const start = () => {
      if (timer !== undefined) return;
      const turn = () => {
        if (!wiping()) setActive((i) => (i + 1) % count);
        timer = window.setTimeout(turn, HOLD);
      };
      timer = window.setTimeout(turn, FIRST_TURN + stagger);
    };

    const seen = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? start() : stop()),
      { threshold: 0.15 },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      stop();
    };
  }, [count, stagger]);

  /* The wipe's two moves, heard from the block as they start and end. A
     replay starts it again, so the frame goes back to its first picture. */
  const wipeStart = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName !== "feature-wipe-in") return;
    arrived.current = false;
    setActive(0);
  };
  const wipeEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName === "feature-wipe-out") arrived.current = true;
  };

  return (
    <div
      ref={ref}
      className="feature-item__image"
      onAnimationStart={wipeStart}
      onAnimationEnd={wipeEnd}
    >
      {src && video ? <SlotFilm src={video} poster={src} label={alt || undefined} /> : null}
      {src && !video ? <img src={src} alt={alt} loading="lazy" decoding="async" /> : null}
      {src
        ? more.map((picture, i) => (
            <img
              key={picture}
              className="feature-item__more"
              data-on={i < active ? "" : undefined}
              src={picture}
              alt=""
              loading="lazy"
              decoding="async"
            />
          ))
        : null}
      <span className="feature-item__wipe" aria-hidden="true" />
    </div>
  );
}
