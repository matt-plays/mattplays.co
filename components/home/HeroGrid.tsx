"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { ms } from "@/components/cssTime";

/**
 * The 24-column grid behind the home hero (Grid, 2848:6427): a hairline down
 * each side of every column, from the rule under the nav to the rule under
 * the hero. It is the page's working drawing, and it is not on show. It is
 * something to come across: pick up a piece of the collage and it is there,
 * for as long as the piece is held.
 *
 * STORYBOARD
 *
 *   at rest   nothing
 *   on grab   a piece is picked up: the lines are drawn, each from the top
 *             down, spreading out from the column the pointer is in
 *   held      the whole grid stands
 *   on drop   it lingers a moment, then fades
 *
 * All of the motion is in styles/home.css (Hero grid), timed by custom
 * properties (--grid-*) that the tuning panel can change on the page. This
 * component only says when: it sets data-grid to "in" or "out" on the grid
 * and where the spread starts. It reads the same properties to know how long
 * each part lasts.
 *
 * A visitor who has asked for less motion gets the grid while they drag,
 * simply there, and then not.
 */

/** Fired on the window to show and put away the grid once (the tuner's Replay). */
export const HERO_GRID_REPLAY = "hero-grid:replay";
/** Fired on the hero's drag bounds by a piece as it is picked up and put down. */
export const PIECE_GRAB = "hero-piece:grab";
export const PIECE_DROP = "hero-piece:drop";

const COLUMNS = 24;

export default function HeroGrid() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const bounds = el.closest<HTMLElement>("[data-drag-bounds]");

    let timers: number[] = [];
    const clear = () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers = [];
    };
    const after = (wait: number, then: () => void) => {
      timers.push(window.setTimeout(then, wait));
    };
    const time = (name: string) => ms(getComputedStyle(el).getPropertyValue(name));

    /* `origin` is where across the grid the spread starts, 0 to 1. */
    const show = (origin: number) => {
      clear();
      el.style.setProperty("--grid-origin", origin.toFixed(3));
      el.dataset.grid = "in";
    };

    const hide = () => {
      clear();
      after(time("--grid-linger"), () => {
        el.dataset.grid = "out";
        after(time("--grid-out") + 60, () => {
          delete el.dataset.grid;
        });
      });
    };

    const grab = (event: Event) => {
      const box = el.getBoundingClientRect();
      const x = (event as CustomEvent<{ x: number }>).detail?.x ?? box.left + box.width / 2;
      show(Math.min(1, Math.max(0, (x - box.left) / (box.width || 1))));
    };

    /* For the tuning panel: as if something in the middle had been picked up
       and, once the grid was drawn, put down again. */
    const replay = () => {
      show(0.5);
      after(time("--grid-spread") * 0.5 + time("--grid-draw"), hide);
    };

    window.addEventListener(HERO_GRID_REPLAY, replay);
    bounds?.addEventListener(PIECE_GRAB, grab);
    bounds?.addEventListener(PIECE_DROP, hide);
    return () => {
      clear();
      window.removeEventListener(HERO_GRID_REPLAY, replay);
      bounds?.removeEventListener(PIECE_GRAB, grab);
      bounds?.removeEventListener(PIECE_DROP, hide);
    };
  }, []);

  return (
    <div ref={root} className="hero-grid" aria-hidden="true">
      {Array.from({ length: COLUMNS * 2 }, (_, i) => (
        <span
          key={i}
          className="hero-grid__line"
          /* Which column, and which side of it: 0 its left edge, 1 its right. */
          style={{ "--c": Math.floor(i / 2), "--side": i % 2 } as CSSProperties}
        />
      ))}
    </div>
  );
}
