"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * The status line's sentence, on one line whatever its length.
 *
 * It never wraps. Where it fits it is just the sentence; where it is longer
 * than the room it has -- a long artist under a six-column portrait -- it
 * runs as a ticker: the sentence, a full stop and a space, the sentence again, moving left at
 * a steady pace, so the end of one is followed by the start of the next and
 * there is no jump when it comes round.
 *
 * Whether it fits is measured, because nothing in CSS can ask "is this text
 * wider than its box": the window's width against one copy of the sentence,
 * again whenever either changes size. The pace is set from the same
 * measurement, as a duration, so a long sentence does not go by faster than
 * a short one.
 *
 * The second copy is only there while it runs, and is hidden from a screen
 * reader, which is read the sentence once. With less motion asked for it
 * does not run at all: the line is cut with an ellipsis (styles/
 * components.css), and the whole of it is in the line's `title`.
 */

/** Pixels a second. Slow enough to read on the way past. */
const PACE = 32;

export default function StatusTicker({ children }: { children: ReactNode }) {
  const windowRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [run, setRun] = useState<{ seconds: number } | null>(null);

  useEffect(() => {
    const win = windowRef.current;
    const text = textRef.current;
    if (!win || !text) return;
    const measure = () => {
      /* One copy as it stands: the bare sentence at rest, and with its full
         stop and space while it runs, which is the distance of one turn.
         Running, it is a few pixels wider, so it goes back to rest a little
         later than it started; it cannot flicker between the two. */
      const turn = text.getBoundingClientRect().width;
      const fits = turn <= win.clientWidth + 0.5;
      setRun((was) => {
        if (fits) return null;
        const seconds = Math.round((turn / PACE) * 10) / 10;
        return was && was.seconds === seconds ? was : { seconds };
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(win);
    observer.observe(text);
    return () => observer.disconnect();
  }, []);

  return (
    <span
      ref={windowRef}
      className="status-line__window"
      data-ticker={run ? "" : undefined}
      style={run ? ({ "--ticker-seconds": `${run.seconds}s` } as CSSProperties) : undefined}
    >
      <span className="status-line__track">
        <span ref={textRef} className="status-line__text">
          {children}
        </span>
        {run ? (
          <span className="status-line__text" aria-hidden="true">
            {children}
          </span>
        ) : null}
      </span>
    </span>
  );
}
