"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { whenArrived } from "@/components/arrival";
import { ms } from "@/components/cssTime";
import { fitLetters } from "@/components/fitLetters";

/**
 * LineReveal -- a line of type that comes up a line at a time, each line as
 * an arc.
 *
 * STORYBOARD
 *
 *   before    the type's place is held, and empty
 *   (dots)    a line that asks for them: where each letter is about to stand,
 *             a tile of dots flickers through three densities, a beat ahead
 *             of the letter, and dissolves as it arrives
 *      0ms    line one: its first letter starts to rise from below its place
 *             and fade in
 *   +sweep    the letters after it follow, left to right, each starting a
 *             little later the further along the line it is -- so while the
 *             line is arriving its baseline is a curve, up at the left and
 *             still low at the right, and it levels out as the last letters
 *             land
 *   +line gap line two starts the same way, then line three
 *   the end   the type is plain text again
 *
 * Every number in that -- how far a letter rises, how far it is tipped, how
 * long the sweep along a line takes, how long each letter takes, the gap
 * between lines -- is a custom property (--lr-*), with its starting value in
 * styles/components.css (Line reveal). Change one there and every line on the
 * site follows; set one on an element and only what is inside it does.
 * components/MotionTuner.tsx is a panel for trying values on the page.
 *
 * A line here is a line as the browser broke it, which is not known until the
 * type is laid out, so this component finds them: it measures where every
 * letter landed and gives each one its line and how far along that line it
 * is. Those two numbers are all the stylesheet needs to time it.
 *
 * As in MatrixText, the type itself is in the page the whole time, unseen,
 * and the moving letters are laid over it and stood exactly on it
 * (fitLetters), so nothing shifts when they give way to it at the end.
 *
 * A line marked `autoplay` is sent hidden and plays as soon as the page is
 * running (the hero) -- on a first load, as soon as the nav has started to
 * arrive (components/arrival.ts). Any other is sent as plain text, is emptied once the
 * page is running, and plays the first time it scrolls into view. A visitor
 * who has asked for less motion gets the type, still; and if the script never
 * runs, a hidden line shows itself after a few seconds.
 */

/** Fired on the window to play every line again (the tuner's Replay). */
export const LINE_REVEAL_REPLAY = "line-reveal:replay";

export interface LineRevealProps {
  text: string;
  /** Play as soon as the page is running, without waiting to be scrolled to. */
  autoplay?: boolean;
  /** Before the first letter starts: milliseconds, or any CSS time -- a
      custom property, say, so the wait can be tuned with the rest. */
  delay?: number | string;
  /** Announce each letter with a tile of dots, in a tone of the page (the
      lead-in, in styles/components.css). The number is how many rows of dots
      stand in the capitals' height: fewer for small type, so they stay dots. */
  dots?: number;
  className?: string;
}

type State = "idle" | "wait" | "play" | "done";

/* How long to hold an autoplay line for its font before playing in whatever
   font there is. */
const FONT_WAIT = 400;

/**
 * Stand the letters on the type, and tell each one which line it is on and
 * how far along it. "How far" is a fraction of the whole block's width, not
 * of its own line's, so the sweep travels at one speed and a short line is
 * simply done sooner. Returns how many lines there are.
 */
function place(el: HTMLElement, text: string) {
  const line = el.querySelector(".line-reveal__text")?.firstChild;
  const boxes = el.querySelectorAll<HTMLElement>(".line-reveal__letter");
  if (!line || !boxes.length) return 1;

  const wants = fitLetters(line, boxes, text, (box) => box.querySelector(".line-reveal__glyph")?.firstChild);
  const width = el.getBoundingClientRect().width || 1;

  let lines = 0;
  let top = -Infinity;
  let left = 0;
  wants.forEach((want, i) => {
    /* More than half a letter lower than the line so far: a new line. */
    if (want.top > top + want.height / 2) {
      lines++;
      top = want.top;
      left = want.left;
    }
    boxes[i].style.setProperty("--line", String(lines - 1));
    boxes[i].style.setProperty("--x", ((want.left - left) / width).toFixed(3));
  });
  return Math.max(lines, 1);
}

export default function LineReveal({ text, autoplay = false, delay = 0, dots, className }: LineRevealProps) {
  const root = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<State>(autoplay ? "wait" : "idle");
  /* Counts replays: a new number gives the letters a fresh start. */
  const [run, setRun] = useState(0);
  /* Play as soon as the letters are placed, rather than wait to be seen. */
  const go = useRef(autoplay);
  const lines = useRef(1);

  /* A line that is not sent hidden: empty it, unless it has been read. */
  useLayoutEffect(() => {
    if (autoplay) return;
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    /* Already on screen when the page woke up: it has been read as it is, and
       taking it away to bring it back would be a flicker, not an entrance. */
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) return;
    setState("wait");
  }, [autoplay]);

  /* Waiting: place the letters, keep them placed, and play when it is time.
     The letters are only measured here, while they are standing still. */
  useLayoutEffect(() => {
    if (state !== "wait") return;
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setState("done");
      return;
    }

    let live = true;
    const fit = () => {
      lines.current = place(el, text);
    };
    const play = () => {
      if (!live) return;
      live = false;
      fit();
      setState("play");
    };

    fit();
    const resized = new ResizeObserver(fit);
    resized.observe(el);

    let held = 0;
    let unhook = () => {};
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) play();
      },
      { threshold: 0.6, rootMargin: "0px 0px -8% 0px" },
    );

    if (!go.current) {
      seen.observe(el);
      document.fonts?.ready.then(() => live && fit());
    } else {
      go.current = false;
      /* On a first load the nav comes first; after that there is no wait. */
      unhook = whenArrived(() => {
        if (!live) return;
        /* Its own font, if that is nearly here; otherwise the one there is. */
        if (!document.fonts || document.fonts.status === "loaded") play();
        else {
          held = window.setTimeout(play, FONT_WAIT);
          document.fonts.ready.then(play);
        }
      });
    }

    return () => {
      live = false;
      unhook();
      window.clearTimeout(held);
      resized.disconnect();
      seen.disconnect();
    };
  }, [state, run, text]);

  /* Playing: when the last letter of the last line has landed, go back to
     plain text. How long that is comes from the same properties the
     stylesheet times it with. */
  useEffect(() => {
    if (state !== "play") return;
    const el = root.current;
    if (!el) return;
    const style = getComputedStyle(el);
    const time = (name: string) => ms(style.getPropertyValue(name));
    /* The wait before the first letter may be written as a sum, which a
       custom property hands back as written; the first letter's own delay is
       the same wait, worked out. */
    const first = el.querySelector(".line-reveal__glyph");
    const wait = first ? ms(getComputedStyle(first).animationDelay.split(",")[0]) : 0;
    const total =
      wait +
      (lines.current - 1) * time("--lr-line-gap") +
      time("--lr-sweep") +
      Math.max(time("--lr-duration"), time("--lr-fade"));
    const finished = window.setTimeout(() => setState("done"), total + 80);
    return () => window.clearTimeout(finished);
  }, [state, run]);

  /* The tuner's Replay: start again from empty. */
  useEffect(() => {
    const replay = () => {
      go.current = true;
      setRun((n) => n + 1);
      setState("wait");
    };
    window.addEventListener(LINE_REVEAL_REPLAY, replay);
    return () => window.removeEventListener(LINE_REVEAL_REPLAY, replay);
  }, []);

  const cls = ["line-reveal", className].filter(Boolean).join(" ");

  if (state === "idle" || state === "done") {
    return (
      <span ref={root} className={cls}>
        {text}
      </span>
    );
  }

  return (
    <span
      ref={root}
      className={cls}
      data-state={state}
      data-autoplay={autoplay ? "" : undefined}
      data-dots={dots ? "" : undefined}
      style={
        {
          "--lr-delay": typeof delay === "number" ? `${delay}ms` : delay,
          ...(dots ? { "--matrix-rows": dots } : null),
        } as CSSProperties
      }
    >
      {/* The type, whole: what holds the space, and what is read. */}
      <span className="line-reveal__text">{text}</span>
      <span key={run} className="line-reveal__letters" aria-hidden="true">
        {text.split(/(\s+)/).map((word, w) =>
          /^\s+$/.test(word) || word === "" ? (
            word
          ) : (
            <span key={w} className="line-reveal__word">
              {[...word].map((letter, l) => (
                <span key={l} className="line-reveal__letter">
                  {dots ? <span className="line-reveal__dots" /> : null}
                  <span className="line-reveal__glyph">{letter}</span>
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
