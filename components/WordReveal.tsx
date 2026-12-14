"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ms } from "@/components/cssTime";

/**
 * WordReveal -- a passage that settles a letter at a time.
 *
 * STORYBOARD
 *
 *   before   nothing is there
 *      0ms   the passage comes up and in as one block, in the quiet colour
 *            (--foreground-blockquote-light) -- the headline's move, at the
 *            headline's curve, over --wr-lift-move. Its letters come up
 *            straight with it, one --wr-lift-step after another, so the
 *            baseline of an arriving line is an arc -- up at the left, still
 *            low at the right -- and levels as the line lands
 *   +lead    the passage has landed, all of it still the quiet colour, and
 *            only now does the ink start: the first letter takes the full
 *            colour
 *   +step    the next one does --wr-step later. The step is a fraction of
 *            the fade, so dozens of letters are part-way at any moment and
 *            what crosses the passage is a soft band, not a row of switches
 *   the end  the passage is straight, in the full colour, and stays there
 *
 * The moves are the headline's (components/LineReveal): the passage takes
 * the headline's rise and curve whole, and the letters' own tip and settle
 * are the same move a fraction of the size.
 *
 * The two passes are the point, and they are kept apart on purpose: the
 * passage lifts in the quiet colour, and the ink is written on afterwards
 * rather than carried in with the movement. Letters that rise and darken at
 * once read as one effect; letters that rise, settle, and are then written
 * over read as type being inked. A passage long enough to want this is
 * readable the whole way through, which is what makes the second pass safe:
 * nothing is withheld, only coloured.
 *
 * The letters stay in their spans after the wave has gone by (the state is
 * "done", which only drops the transitions). Splitting a line into spans
 * costs it the kerning between the pieces, so putting it back together
 * afterwards would shift the words a hair as it finished; this way the
 * passage is set the same from first paint to last.
 *
 * Each word is one nowrap span, so a line still breaks between words and
 * never inside one. The letters are inline, so the passage is one run of
 * text to a screen reader.
 *
 * The dials are on :root in styles/components.css (Word reveal), so one edit
 * there changes every passage and an element can set its own.
 *
 * It plays once, when it is well up the window rather than as it clears the
 * bottom edge -- a quote should be read where it sits, not caught in the
 * corner of the eye. A passage already on screen when the page woke up has
 * been read as it is, so it is left in the full colour; so is one a visitor
 * who has asked for less motion sees, and one the script never reached.
 */

type State = "idle" | "wait" | "play" | "done";

/** How far up the window the passage comes before it speaks. */
const SEEN = { threshold: 0.5, rootMargin: "0px 0px -32% 0px" };

export interface WordRevealProps {
  text: string;
  /** Before the first letter: milliseconds, or any CSS time. */
  delay?: number | string;
  className?: string;
}

export default function WordReveal({ text, delay = 0, className }: WordRevealProps) {
  const root = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<State>("idle");

  /* Splitting on the spaces keeps them: the words go in spans and the gaps
     stay text, so the line breaks exactly where it would have. */
  const parts = text.split(/(\s+)/).filter((part) => part !== "");
  const letters = parts.reduce((n, part) => (/^\s+$/.test(part) ? n : n + [...part].length), 0);

  /* Quiet it, unless it has already been read. */
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) return;
    setState("wait");
  }, []);

  /* Waiting: speak for it the first time it is properly on screen. */
  useEffect(() => {
    if (state !== "wait") return;
    const el = root.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setState("play");
    }, SEEN);
    seen.observe(el);
    return () => seen.disconnect();
  }, [state]);

  /* Playing: once the last letter has landed there is nothing left to time,
     so the transitions go. How long that is comes from the properties the
     stylesheet times it with -- the slower of the two moves decides. */
  useEffect(() => {
    if (state !== "play") return;
    const el = root.current;
    if (!el) return;
    const style = getComputedStyle(el);
    const time = (name: string) => ms(style.getPropertyValue(name));
    const steps = Math.max(letters - 1, 0);
    /* Three things are running, and the last of them to finish ends it: the
       block's own arrival, the letters' rise sweeping across it, and the ink
       sweeping across after --wr-lead. Which one that is depends on the
       dials and on how long the passage is, so take them all. */
    const total = Math.max(
      time("--wr-delay") + time("--wr-lift-move"),
      time("--wr-delay") + steps * time("--wr-lift-step") + time("--wr-move"),
      time("--wr-delay") + time("--wr-lead") + steps * time("--wr-step") + time("--wr-fade"),
    );
    const finished = window.setTimeout(() => setState("done"), total + 80);
    return () => window.clearTimeout(finished);
  }, [state, letters]);

  const cls = ["word-reveal", className].filter(Boolean).join(" ");

  if (state === "idle") {
    return (
      <span ref={root} className={cls}>
        {text}
      </span>
    );
  }

  let order = -1;
  return (
    <span
      ref={root}
      className={cls}
      data-state={state}
      style={{ "--wr-delay": typeof delay === "number" ? `${delay}ms` : delay } as CSSProperties}
    >
      {parts.map((part, i) =>
        /^\s+$/.test(part) ? (
          part
        ) : (
          <span key={i} className="word-reveal__word">
            {[...part].map((letter, j) => (
              <span key={j} className="word-reveal__letter" style={{ "--n": ++order } as CSSProperties}>
                {letter}
              </span>
            ))}
          </span>
        ),
      )}
    </span>
  );
}
