"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { PIECE_DROP, PIECE_GRAB } from "@/components/home/HeroGrid";

/**
 * One piece of the home hero's collage that a visitor can pick up and move.
 *
 * DRAG STORYBOARD
 *
 *   press     the piece lifts (scale 1.02) and follows the pointer 1:1
 *   move      it stays under the pointer, held inside the hero's bounds
 *   release   it settles where it is, carrying a little of its speed
 *   2x click  it glides back to where the design placed it
 *
 * It never changes layer. The pieces are stacked by their order in the DOM,
 * which is the order the design paints them in, and dragging only ever writes
 * an offset -- so the mountain slides under the image stack and over the
 * quote exactly as it sits at rest.
 *
 * The offset is kept in container units (cqw), not pixels, so a piece that
 * has been moved keeps its place in the composition when the window resizes.
 *
 * It tells the hero when it is picked up and when it is put down, which is
 * what shows the column grid while something is being moved
 * (components/home/HeroGrid). While it is held it also wears its held state:
 * its own outline, traced and tinted (styles/home.css).
 */

const THROW = {
  friction: 0.9, //   share of speed kept per frame after release
  topSpeed: 1.2, //   cqw per frame; a flick carries about 12cqw at most
  stopBelow: 0.02, // cqw per frame; under this the piece is at rest
  staleAfter: 80, //  ms without movement before release = set down, not thrown
};
const FRAME = 1000 / 60;

export interface HeroPieceProps {
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export default function HeroPiece({ className, style, children }: HeroPieceProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const bounds = el.closest<HTMLElement>("[data-drag-bounds]");
    const frame = el.closest<HTMLElement>("[data-drag-frame]");
    if (!bounds || !frame) return;

    let dx = 0; // offset, in cqw of the frame
    let dy = 0;
    let vx = 0;
    let vy = 0;
    let unit = 1; // pixels per cqw, measured at press
    let limits = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    let pointer: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let lastAt = 0;
    let raf = 0;

    const write = () => {
      el.style.setProperty("--dx", dx.toFixed(3));
      el.style.setProperty("--dy", dy.toFixed(3));
    };

    const clamp = () => {
      dx = Math.min(limits.maxX, Math.max(limits.minX, dx));
      dy = Math.min(limits.maxY, Math.max(limits.minY, dy));
    };

    /* The piece's centre has to stay inside the hero, so it can be pushed
       most of the way off an edge but never lost. */
    const measure = () => {
      unit = frame.getBoundingClientRect().width / 100 || 1;
      const area = bounds.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const cx = box.left + box.width / 2 - dx * unit;
      const cy = box.top + box.height / 2 - dy * unit;
      limits = {
        minX: (area.left - cx) / unit,
        maxX: (area.right - cx) / unit,
        minY: (area.top - cy) / unit,
        maxY: (area.bottom - cy) / unit,
      };
    };

    const coast = () => {
      vx *= THROW.friction;
      vy *= THROW.friction;
      dx += vx;
      dy += vy;
      clamp();
      write();
      raf = Math.hypot(vx, vy) > THROW.stopBelow ? requestAnimationFrame(coast) : 0;
    };

    const down = (event: PointerEvent) => {
      if (event.button !== 0 || pointer !== null) return;
      cancelAnimationFrame(raf);
      pointer = event.pointerId;
      el.setPointerCapture(pointer);
      el.removeAttribute("data-returning");
      el.setAttribute("data-dragging", "");
      bounds.dispatchEvent(new CustomEvent(PIECE_GRAB, { detail: { x: event.clientX } }));
      measure();
      lastX = event.clientX;
      lastY = event.clientY;
      lastAt = event.timeStamp;
      vx = 0;
      vy = 0;
    };

    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      const stepX = (event.clientX - lastX) / unit;
      const stepY = (event.clientY - lastY) / unit;
      /* Speed per frame, not per event: pointer events do not arrive on the
         frame clock. Smoothed, so one jittery sample does not decide the
         throw, and capped, so a hard flick cannot fling a piece away. */
      const frames = Math.max(1, event.timeStamp - lastAt) / FRAME;
      const cap = (v: number) => Math.min(THROW.topSpeed, Math.max(-THROW.topSpeed, v));
      vx = cap(vx * 0.6 + (stepX / frames) * 0.4);
      vy = cap(vy * 0.6 + (stepY / frames) * 0.4);
      lastX = event.clientX;
      lastY = event.clientY;
      lastAt = event.timeStamp;
      dx += stepX;
      dy += stepY;
      clamp();
      write();
    };

    const up = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      el.removeAttribute("data-dragging");
      bounds.dispatchEvent(new CustomEvent(PIECE_DROP));
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const held = event.timeStamp - lastAt > THROW.staleAfter;
      if (!still && !held && Math.hypot(vx, vy) > THROW.stopBelow) raf = requestAnimationFrame(coast);
    };

    const home = () => {
      cancelAnimationFrame(raf);
      dx = 0;
      dy = 0;
      el.setAttribute("data-returning", "");
      write();
    };

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("dblclick", home);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("dblclick", home);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={["home-hero__piece", "home-hero__piece--drag", className].filter(Boolean).join(" ")}
      style={style}
      aria-hidden="true"
    >
      {children}
      {/* The held state's tint: the piece's own shape, washed over. */}
      <span className="home-hero__halo" />
    </div>
  );
}
