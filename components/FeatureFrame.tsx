"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type AnimationEvent, type PointerEvent } from "react";

/**
 * The picture frame of a feature piece (components/FeatureRow), and the way
 * it goes through the piece's pictures.
 *
 * SCRUB -- with a mouse
 *
 *   The frame is divided into as many equal columns as the piece has
 *   pictures. The column the pointer is in says which picture shows: the
 *   first at the left edge, the last at the right. Moving across the frame
 *   goes through them, each change a short fade. When the pointer leaves,
 *   the frame goes back to the first picture.
 *
 * ROTATE -- where there is no pointer to scrub with
 *
 *   On a touch screen, while the frame is on screen, and on a link that has
 *   the keyboard's focus, the pictures turn by themselves instead: one every
 *   HOLD, on a slower fade, round to the first again. The pieces start
 *   `stagger` apart so they do not all turn together. Off screen, or once
 *   the focus has gone, the frame is back on its first picture.
 *
 * WIPE -- neither, until the picture has arrived
 *
 *   The picture comes in by a wipe (components/WipeGroup). From the frame
 *   waiting empty until the wipe's block has gone, the frame stays on its
 *   first picture: the pointer does nothing and the pictures do not turn.
 *
 * The pictures after the first lie over it in order, unseen. Showing the
 * n-th shows every one up to it, so a change is always one layer fading over
 * or off the one beneath, never two half-seen at once. They are lazy, so
 * they are fetched when the row comes near the screen and not before.
 *
 * A piece with one picture has nothing to go through and stays as it is. A
 * visitor who has asked for less motion gets the scrub without the fade, and
 * no turning. The fades are in styles/sections.css.
 */

/** How long each picture stays when the pictures turn by themselves. */
const HOLD = 6000;
/** The first turn on a touch screen: after the wipe has brought the picture in. */
const FIRST_TURN = 3000;
/** The first turn under the keyboard's focus. */
const FIRST_TURN_FOCUS = 1000;

export interface FeatureFrameProps {
  /** Omitted, the frame is drawn empty. */
  src?: string;
  alt?: string;
  /** The pictures after the first, in the order they are gone through. */
  more?: string[];
  /** How long after its turn would start this piece waits, in ms. */
  stagger?: number;
}

export default function FeatureFrame({ src, alt = "", more = [], stagger = 0 }: FeatureFrameProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [turning, setTurning] = useState(false);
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
      setTurning(false);
      setActive(0);
    };
    const start = (wait: number) => {
      if (timer !== undefined) return;
      setTurning(true);
      const turn = () => {
        if (!wiping()) setActive((i) => (i + 1) % count);
        timer = window.setTimeout(turn, HOLD);
      };
      timer = window.setTimeout(turn, wait);
    };

    /* No pointer that can hover: turn while the frame is on screen. */
    if (window.matchMedia("(hover: none)").matches) {
      const seen = new IntersectionObserver(
        ([entry]) => (entry.isIntersecting ? start(FIRST_TURN + stagger) : stop()),
        { threshold: 0.15 },
      );
      seen.observe(el);
      return () => {
        seen.disconnect();
        stop();
      };
    }

    /* A pointer, but the keyboard is what is on the piece. */
    const link = el.closest("a");
    if (!link) return;
    const onFocus = () => {
      if (link.matches(":focus-visible")) start(FIRST_TURN_FOCUS);
    };
    link.addEventListener("focus", onFocus);
    link.addEventListener("blur", stop);
    return () => {
      link.removeEventListener("focus", onFocus);
      link.removeEventListener("blur", stop);
      stop();
    };
  }, [count, stagger]);

  const scrub = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch" || count < 2 || wiping()) return;
    const box = event.currentTarget.getBoundingClientRect();
    const column = Math.floor(((event.clientX - box.left) / box.width) * count);
    setActive(Math.min(count - 1, Math.max(0, column)));
  };

  const rest = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    setActive(0);
  };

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
      data-turning={turning ? "" : undefined}
      onPointerMove={scrub}
      onPointerLeave={rest}
      onAnimationStart={wipeStart}
      onAnimationEnd={wipeEnd}
    >
      {src ? <img src={src} alt={alt} loading="lazy" decoding="async" /> : null}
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
