"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ms } from "@/components/cssTime";

/**
 * WordReveal -- a passage that settles a letter at a time.
 *
 * STORYBOARD
 *
 *   before   the whole passage is there to read, in the quiet colour
 *            (--foreground-blockquote-light), sitting --wr-rise low and
 *            --wr-tilt tipped: the words are waiting, not missing
 *      0ms   the first letter comes up straight and takes the full colour
 *   +step    the next one starts --wr-step later. The step is a fraction of
 *            the fade, so dozens of letters are part-way at any moment and
 *            what crosses the passage is a soft band, not a row of switches.
 *            While a line is arriving its baseline is an arc, up at the left
 *            and still low at the right, and it levels as the line lands
 *   the end  the passage is straight, in the full colour, and stays there
 *
 * The moves are the headline's (components/LineReveal), quieter: the same
 * rise, the same tip hinged at the foot of the letter, the same settling
 * curve (--wr-settle is --lr-ease), the same sweep. What the headline does
 * not do is leave the words there to read first. That is this one's own, and
 * it is why the distances are a fraction of the headline's: a passage long
 * enough to want this -- a quote -- is readable the whole way through, which
 * is what makes it safe to leave quiet until it is scrolled to, and it would
 * be unreadable if it were really in flight.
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
    const last = Math.max(time("--wr-fade"), time("--wr-move"));
    const total = time("--wr-delay") + Math.max(letters - 1, 0) * time("--wr-step") + last;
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
