"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { fitLetters } from "@/components/fitLetters";

/**
 * MatrixText -- a line of type that loads in through dot-matrix tiles.
 *
 * The idea is the old terminal loader, where each letter spins through a few
 * block characters (░ ▒ ▓ █) before it lands. Here the blocks are not
 * characters: each one is a small grid of dots drawn in CSS, in a handful of
 * densities, cut to the letter's own width and cap height. The set is in
 * styles/components.css (Matrix text), and so is all of the motion.
 *
 * STORYBOARD
 *
 *   before    every letter's place is held, and empty
 *      0ms    the first letter's tile appears
 *   +stagger  each letter after it starts, left to right
 *   a letter  four tiles, one `step` each, getting denser -- then the letter
 *   the end   the line is plain text again
 *
 * This component only decides when. A line marked `autoplay` is sent from the
 * server already playing, so it runs on first paint without waiting for any
 * script (the hero). Any other line is sent as plain text, is emptied once
 * the page is running, and plays the first time it scrolls into view. If the
 * script never runs, or the visitor has asked for less motion, the line is
 * simply there: the handover at the end is in the stylesheet too.
 *
 * The line itself is in the page the whole time, unseen, set exactly as it
 * will be when it is done; the loading letters are laid over it. So the line
 * wraps where it will wrap and nothing moves under it -- and nothing moves
 * at the end either. A letter standing in a box of its own is not kerned
 * against its neighbours, which would leave it a fraction of a pixel from
 * where the finished line has it; fitLetters measures both and moves each
 * loading letter on to its place in the line, so the handover from one to
 * the other cannot be seen.
 */

/* How many tiles a letter goes through. The keyframes are cut in quarters. */
const FRAMES = 4;

/* Three orders through the tile set, so neighbours do not move in step. */
const ORDERS = 3;

export interface MatrixTextProps {
  text: string;
  /** Play on first paint, without waiting to be scrolled to. */
  autoplay?: boolean;
  /** Milliseconds before the first letter starts. */
  delay?: number;
  /** Milliseconds between one letter starting and the next. */
  stagger?: number;
  /** Milliseconds each tile is held. */
  step?: number;
  /** Rows of dots in the coarsest tile. Fewer for small type, so the dots
      stay dots. */
  rows?: number;
  className?: string;
}

type State = "idle" | "wait" | "play" | "done";

/** Which order a letter takes: scrambled from its place, so it is the same on
    the server and in the browser. */
function orderFor(place: number) {
  let x = Math.imul(place + 1, 0x9e3779b1) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 0x85ebca6b) >>> 0;
  x ^= x >>> 13;
  return (x >>> 0) % ORDERS;
}

export default function MatrixText({
  text,
  autoplay = false,
  delay = 0,
  stagger = 38,
  step = 55,
  rows = 8,
  className,
}: MatrixTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<State>(autoplay ? "play" : "idle");

  const letters = text.replace(/\s/g, "").length;
  const total = delay + Math.max(0, letters - 1) * stagger + FRAMES * step;

  /* A line that is not playing already: empty it, then wait to be seen. */
  useLayoutEffect(() => {
    if (autoplay) return;
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    /* Already on screen when the page woke up: it has been read as it is, and
       taking it away to bring it back would be a flicker, not a loader. */
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) return;

    setState("wait");
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState("play");
        seen.disconnect();
      },
      { threshold: 0.6, rootMargin: "0px 0px -8% 0px" },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, [autoplay]);

  /* Stand every loading letter exactly where the line underneath has it. */
  useLayoutEffect(() => {
    if (state !== "wait" && state !== "play") return;
    const el = root.current;
    const line = el?.querySelector(".matrix-text__text")?.firstChild;
    if (!el || !line) return;
    const boxes = el.querySelectorAll<HTMLElement>(".matrix-text__letter");

    const fit = () => fitLetters(line, boxes, text, (box) => box.lastElementChild?.firstChild);

    fit();
    /* Again when the line is a different size, or its font has arrived. */
    const resized = new ResizeObserver(fit);
    resized.observe(el);
    let live = true;
    document.fonts?.ready.then(() => {
      if (live) fit();
    });
    return () => {
      live = false;
      resized.disconnect();
    };
  }, [state, text]);

  /* When the last letter has landed, go back to plain text. */
  useEffect(() => {
    if (state !== "play") return;
    const finished = window.setTimeout(() => setState("done"), total + 120);
    return () => window.clearTimeout(finished);
  }, [state, total]);

  const cls = ["matrix-text", className].filter(Boolean).join(" ");

  if (state === "idle" || state === "done") {
    return (
      <span ref={root} className={cls}>
        {text}
      </span>
    );
  }

  let place = 0;
  const words = text.split(/(\s+)/);

  return (
    <span
      ref={root}
      className={cls}
      data-state={state}
      style={
        {
          "--matrix-delay": `${delay}ms`,
          "--matrix-stagger": `${stagger}ms`,
          "--matrix-step": `${step}ms`,
          "--matrix-rows": rows,
          "--matrix-letters": letters,
        } as CSSProperties
      }
    >
      {/* The line, whole: what holds the space, and what is read. */}
      <span className="matrix-text__text">{text}</span>
      <span className="matrix-text__tiles" aria-hidden="true">
        {words.map((word, w) =>
          /^\s+$/.test(word) || word === "" ? (
            word
          ) : (
            <span key={w} className="matrix-text__word">
              {[...word].map((letter, l) => {
                const i = place++;
                return (
                  <span
                    key={l}
                    className="matrix-text__letter"
                    data-order={orderFor(i)}
                    style={{ "--i": i } as CSSProperties}
                  >
                    <span className="matrix-text__tile" />
                    <span className="matrix-text__glyph">{letter}</span>
                  </span>
                );
              })}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
