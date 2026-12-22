"use client";

import { useEffect, useRef } from "react";

/**
 * The run of ovals in the home hero (Frame 10 in the file): seven ellipses
 * of one height, standing shoulder to shoulder, whose widths are the
 * Fibonacci numbers 1, 2, 3, 5, 8, 13, 21 -- so the last is a full circle and
 * the first a sliver.
 *
 * At rest it is exactly that. Under the pointer the run is re-dealt round
 * wherever the pointer is: the oval there takes the full width, and the ones
 * either side of it fall away by the same numbers, 13, 8, 5 and so on. With
 * the pointer at the far left the whole run is reversed, the circle first;
 * part-way along it is a swell with the pointer at its crest. The run keeps
 * its length throughout: the widths are always shared out of the same 53.
 *
 * POINTER STORYBOARD
 *
 *   enter    nothing jumps: each oval starts for its new width on a spring
 *   move     the crest follows the pointer. The ovals nearest it answer
 *            first and the far ones a little later and a little slower, so a
 *            quick move runs out along the row as a ripple
 *   leave    the row goes back to the file's order the same way
 *
 * Only a mouse does this. A finger on the piece is picking it up
 * (components/home/HeroPiece), and while it is held -- by anything -- the
 * ovals stay as they are. A visitor who has asked for less motion gets the
 * drawing, still.
 *
 * The held state's wash is drawn here too, as the same ovals filled in, so it
 * is always the shape the outlines are.
 */

/* The file's widths, in units; `UNIT` is one of them in the drawing's own
   pixels, and the drawing is `LENGTH` by `HEIGHT` with half a stroke round
   it. */
const FIB = [1, 2, 3, 5, 8, 13, 21];
const TOTAL = FIB.reduce((sum, n) => sum + n, 0);
const UNIT = 10.32016;
const STROKE = 1.03202;
const RY = 108.362;
const VIEW = { w: TOTAL * UNIT + STROKE, h: RY * 2 + STROKE };
const LAST = FIB.length - 1;

/* How each oval's width chases what it should be. A little under-damped, so
   it arrives with the smallest overshoot. Ovals further from the crest are
   softer by `lag` for each place away, which is what makes the ripple. */
const SPRING = { stiffness: 190, damping: 21, lag: 0.3 };

/* Close enough to stop: units of width, and of width per second. */
const REST = 0.004;

/** The Fibonacci run read at any point along it, not only the whole ones. */
function fibAt(place: number) {
  const at = Math.min(LAST, Math.max(0, place));
  const low = Math.floor(at);
  const high = Math.min(LAST, low + 1);
  return FIB[low] + (FIB[high] - FIB[low]) * (at - low);
}

/** The widths with the crest at `focus` (0 to 6), before they are shared out. */
const dealt = (focus: number) => FIB.map((_, i) => fibAt(LAST - Math.abs(i - focus)));

export default function HeroOvals() {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current;
    const piece = el?.parentElement;
    if (!el || !piece) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const outlines = Array.from(el.querySelectorAll<SVGEllipseElement>(".hero-ovals__line"));
    const washes = Array.from(el.querySelectorAll<SVGEllipseElement>(".hero-ovals__wash"));

    let focus = LAST;
    const width = [...FIB] as number[];
    const speed = FIB.map(() => 0);
    let frame = 0;
    let last = 0;

    const draw = () => {
      /* Shared out of the same total, so the row never changes length. */
      const sum = width.reduce((a, b) => a + Math.max(0.05, b), 0);
      let x = STROKE / 2;
      width.forEach((raw, i) => {
        const w = (Math.max(0.05, raw) / sum) * TOTAL * UNIT;
        const cx = (x + w / 2).toFixed(3);
        const rx = (w / 2).toFixed(3);
        for (const set of [outlines, washes]) {
          set[i]?.setAttribute("cx", cx);
          set[i]?.setAttribute("rx", rx);
        }
        x += w;
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
      last = now;
      const want = dealt(focus);
      let moving = false;
      for (let i = 0; i < width.length; i++) {
        const soft = 1 + SPRING.lag * Math.abs(i - focus);
        const pull = (SPRING.stiffness / soft) * (want[i] - width[i]);
        const drag = (SPRING.damping / Math.sqrt(soft)) * speed[i];
        speed[i] += (pull - drag) * dt;
        width[i] += speed[i] * dt;
        if (Math.abs(want[i] - width[i]) > REST || Math.abs(speed[i]) > REST) moving = true;
      }
      draw();
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    const go = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    /*
     * Where along the row the pointer is, as where the crest should be. The
     * crest's own centre can only be between a fifth and four fifths of the
     * way along (a circle's half-width in from either end), so that is the
     * stretch that is read: at rest the circle is already under a pointer
     * that comes in over it.
     */
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || piece.hasAttribute("data-dragging")) return;
      const box = el.getBoundingClientRect();
      if (!box.width) return;
      const along = (event.clientX - box.left) / box.width;
      const half = FIB[LAST] / 2 / TOTAL;
      focus = Math.min(1, Math.max(0, (along - half) / (1 - 2 * half))) * LAST;
      go();
    };

    const settle = () => {
      if (piece.hasAttribute("data-dragging")) return;
      focus = LAST;
      go();
    };

    piece.addEventListener("pointermove", follow);
    piece.addEventListener("pointerenter", follow);
    piece.addEventListener("pointerleave", settle);
    return () => {
      cancelAnimationFrame(frame);
      piece.removeEventListener("pointermove", follow);
      piece.removeEventListener("pointerenter", follow);
      piece.removeEventListener("pointerleave", settle);
    };
  }, []);

  /* The file's drawing, as it is sent: what is seen before the page runs. */
  let x = STROKE / 2;
  const ovals = FIB.map((n) => {
    const w = n * UNIT;
    const oval = { cx: x + w / 2, rx: w / 2 };
    x += w;
    return oval;
  });

  return (
    <svg
      ref={svg}
      className="hero-ovals"
      viewBox={`0 0 ${VIEW.w.toFixed(3)} ${VIEW.h.toFixed(3)}`}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {ovals.map((oval, i) => (
        <ellipse key={`wash-${i}`} className="hero-ovals__wash" cx={oval.cx} cy={VIEW.h / 2} rx={oval.rx} ry={RY} />
      ))}
      {ovals.map((oval, i) => (
        <ellipse
          key={`line-${i}`}
          className="hero-ovals__line"
          cx={oval.cx}
          cy={VIEW.h / 2}
          rx={oval.rx}
          ry={RY}
          strokeWidth={STROKE}
        />
      ))}
    </svg>
  );
}
