"use client";

import { useEffect, useRef } from "react";

/**
 * The palette in the home hero (pallette-graphic, 3036:11567): six dabs of
 * paint in a row, drawn by hand, so each is the file's own outline and
 * colour and none of them is a circle.
 *
 * At rest it is exactly that drawing. Under the pointer the dabs come up to
 * meet it: the one it is over swells a little, the ones either side of it
 * swell less, and the ones beyond those hardly at all. A dab that has come up
 * is also no longer quite the shape it was drawn -- its outline leans toward
 * the pointer and goes on shifting, slowly, for as long as it is up.
 *
 * POINTER STORYBOARD
 *
 *   enter    the dabs near the pointer start to swell, each on its own spring
 *   move     the swell follows the pointer along the row. The near dabs answer
 *            first and the far ones a little later, so a pass across the row
 *            goes through it as a wave
 *   stay     the dabs that are up keep changing shape: two slow turns of a
 *            soft bulge round the outline, and a lean toward the pointer
 *   leave    every dab goes back to the file's outline, the far ones last
 *
 * How far up a dab is, 0 to 1, is the one number all of this hangs on: the
 * swell, the lean and the shifting are each that number times a small share
 * of the dab's size. So at 0 the outline is the file's, to the point.
 *
 * Only a mouse does this. A finger on the piece is picking it up
 * (components/home/HeroPiece), and while it is held -- by anything -- the
 * dabs stay as they are. A visitor who has asked for less motion gets the
 * drawing, still.
 *
 * The held state's wash is drawn here too, as the same outlines filled in, so
 * it is always the shape the dabs are.
 */

const VIEW = { w: 321, h: 39 };

/* The file's dabs, left to right. */
const DABS = [
  {
    fill: "#F47D67",
    d: "M13.1445 37.8725C8.53549 38.2777 4.0109 35.9817 1.9512 31.8454C-7.1655 13.5107 17.8885 -11.594 31.2091 7.29782C42.5881 23.4209 28.0013 36.5726 13.1445 37.8725Z",
  },
  {
    fill: "#FAAF6A",
    d: "M56.4689 26.5118C53.3963 20.586 57.8702 -0.703212 79.4633 3.36554C89.1033 5.172 96.211 15.7913 93.189 25.8703C88.867 40.2544 63.6441 40.457 56.4689 26.5118Z",
  },
  {
    fill: "#474C36",
    d: "M114.927 11.2839C126.745 -8.62093 154.805 3.65286 150.381 24.0304C144.658 50.4182 108.748 37.334 114.927 11.2839Z",
  },
  {
    fill: "#0D5560",
    d: "M208.272 16.2798C213.286 32.1327 174.219 51.3959 171.299 22.4082C170.015 9.71236 178.693 -0.130301 191.761 1.25409C203.291 2.46965 201.772 5.72803 208.272 16.2798Z",
  },
  {
    fill: "#66344D",
    d: "M234.292 36.3541C215.974 14.4572 250.482 -16.8942 262.672 11.0131C273.375 35.4593 241.484 42.6345 234.292 36.3541Z",
  },
  {
    fill: "#CB912B",
    d: "M293.743 36.6577C289.675 34.6317 287.075 30.5123 286.332 26.0215C284.964 17.7996 283.715 11.3673 289.337 5.99853C295.668 -0.0623902 305.561 0.325914 311.301 4.19207C333.131 18.897 309.225 44.39 293.743 36.6577Z",
  },
];

/* What a dab that is all the way up does, as shares of its own size. */
const SHAPE = {
  swell: 0.17, //  how much bigger it is
  lean: 0.09, //   how far the side nearest the pointer comes out
  drift: 0.085, // how far the slow bulges move the outline
  turn: 1.5, //    how fast the bulges go round, in radians a second
};

/* How far the pointer reaches along the row, in the drawing's pixels. The
   dabs are about 57 apart, so the next one along comes up a bit under half
   way and the one after that barely moves. */
const REACH = 62;
const SPACING = 57;

/* How a dab chases how far up it should be. A little under-damped, so it
   arrives with a small overshoot. Dabs further from the pointer are softer by
   `lag` for each place away, which is what makes the wave. */
const SPRING = { stiffness: 170, damping: 19, lag: 0.45 };

/* Close enough to stop. */
const REST = 0.002;

/* A bend sharper than this, in radians, is a corner the hand meant. */
const CORNER = 0.09;

type Point = { x: number; y: number };

/** A path of one M and a run of Cs, as its points in order. */
function read(d: string): Point[] {
  const n = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const points: Point[] = [];
  for (let i = 0; i + 1 < n.length; i += 2) points.push({ x: n[i], y: n[i + 1] });
  return points;
}

/** The middle of the shape the points draw: its outline, sampled. */
function middle(points: Point[]): Point {
  let x = 0;
  let y = 0;
  let count = 0;
  for (let i = 0; i + 3 < points.length; i += 3) {
    const [a, b, c, d] = [points[i], points[i + 1], points[i + 2], points[i + 3]];
    for (let step = 0; step < 8; step++) {
      const t = step / 8;
      const u = 1 - t;
      x += u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x;
      y += u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y;
      count++;
    }
  }
  return { x: x / count, y: y / count };
}

/**
 * The places where the outline runs straight through a point, without a
 * corner: the point, and the handle either side of it. Pushing an outline in
 * and out moves the two handles by slightly different amounts, which would
 * put a small corner where the hand drew none, so these are straightened
 * again after every push. The path ends on the point it started from.
 */
function smoothJoins(points: Point[]) {
  const end = points.length - 1;
  const joins: { at: number[]; before: number; after: number }[] = [];
  for (let n = 0; n < end; n += 3) {
    const before = n === 0 ? end - 1 : n - 1;
    const after = n + 1;
    const a = points[n];
    const into = Math.atan2(a.y - points[before].y, a.x - points[before].x);
    const out = Math.atan2(points[after].y - a.y, points[after].x - a.x);
    const bend = Math.abs(Math.atan2(Math.sin(out - into), Math.cos(out - into)));
    if (bend < CORNER) joins.push({ at: n === 0 ? [0, end] : [n], before, after });
  }
  return joins;
}

/* Each dab as a middle, and every point of its outline as a direction and a
   distance out from there -- which is what there is to push in and out. */
const SHAPES = DABS.map((dab, i) => {
  const points = read(dab.d);
  const c = middle(points);
  const spokes = points.map((p) => ({
    angle: Math.atan2(p.y - c.y, p.x - c.x),
    reach: Math.hypot(p.x - c.x, p.y - c.y),
  }));
  const size = spokes.reduce((sum, s) => sum + s.reach, 0) / spokes.length;
  /* Where its bulges start from, so no two dabs move alike. */
  return { c, spokes, size, joins: smoothJoins(points), seed: i * 2.4 + 0.7 };
});

export default function HeroPalette() {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current;
    const piece = el?.parentElement;
    if (!el || !piece) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const paints = Array.from(el.querySelectorAll<SVGPathElement>(".hero-palette__dab"));
    const washes = Array.from(el.querySelectorAll<SVGPathElement>(".hero-palette__wash"));

    const up = SHAPES.map(() => 0); //    how far up each dab is
    const speed = SHAPES.map(() => 0);
    const away = SHAPES.map(() => 0); //  how far the pointer was from each
    const toward = SHAPES.map(() => 0); // and in which direction
    const at: Point = { x: 0, y: 0 };
    let inside = false;
    let clock = 0;
    let frame = 0;
    let last = 0;

    const draw = (i: number) => {
      const shape = SHAPES[i];
      const level = up[i];
      const lean = SHAPE.lean * Math.min(1, away[i] / shape.size);
      const points = shape.spokes.map((spoke) => {
        const bulge =
          0.6 * Math.sin(2 * spoke.angle + shape.seed + clock * SHAPE.turn) +
          0.4 * Math.sin(3 * spoke.angle - shape.seed * 1.7 - clock * SHAPE.turn * 0.62);
        const out =
          1 + level * (SHAPE.swell + lean * Math.cos(spoke.angle - toward[i]) + SHAPE.drift * bulge);
        return {
          x: shape.c.x + Math.cos(spoke.angle) * spoke.reach * out,
          y: shape.c.y + Math.sin(spoke.angle) * spoke.reach * out,
        };
      });
      /* Straight through where the hand went straight through. */
      for (const join of shape.joins) {
        const a = points[join.at[0]];
        const b = points[join.before];
        const c = points[join.after];
        const into = Math.hypot(a.x - b.x, a.y - b.y);
        const out = Math.hypot(c.x - a.x, c.y - a.y);
        if (!into || !out) continue;
        const x = (a.x - b.x) / into + (c.x - a.x) / out;
        const y = (a.y - b.y) / into + (c.y - a.y) / out;
        const along = Math.hypot(x, y);
        if (!along) continue;
        points[join.before] = { x: a.x - (x / along) * into, y: a.y - (y / along) * into };
        points[join.after] = { x: a.x + (x / along) * out, y: a.y + (y / along) * out };
      }
      let d = "";
      points.forEach((point, n) => {
        const at = `${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
        d += n === 0 ? `M${at}` : `${n % 3 === 1 ? "C" : " "}${at}`;
      });
      d += "Z";
      paints[i]?.setAttribute("d", d);
      washes[i]?.setAttribute("d", d);
    };

    const tick = (now: number) => {
      const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
      last = now;
      /* Held: wait as it is, and pick up again when it is put down. */
      if (piece.hasAttribute("data-dragging")) {
        frame = requestAnimationFrame(tick);
        return;
      }
      clock += dt;
      let moving = inside;
      SHAPES.forEach((shape, i) => {
        if (inside) {
          away[i] = Math.hypot(at.x - shape.c.x, at.y - shape.c.y);
          toward[i] = Math.atan2(at.y - shape.c.y, at.x - shape.c.x);
        }
        const want = inside ? Math.exp(-((away[i] / REACH) ** 2)) : 0;
        const soft = 1 + SPRING.lag * Math.min(4, away[i] / SPACING);
        const pull = (SPRING.stiffness / soft) * (want - up[i]);
        const drag = (SPRING.damping / Math.sqrt(soft)) * speed[i];
        speed[i] += (pull - drag) * dt;
        up[i] += speed[i] * dt;
        if (Math.abs(want - up[i]) > REST || Math.abs(speed[i]) > REST) moving = true;
        else if (!inside) up[i] = 0;
        draw(i);
      });
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    const go = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const follow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || piece.hasAttribute("data-dragging")) return;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) return;
      at.x = ((event.clientX - box.left) / box.width) * VIEW.w;
      at.y = ((event.clientY - box.top) / box.height) * VIEW.h;
      inside = true;
      go();
    };

    const settle = () => {
      if (piece.hasAttribute("data-dragging")) return;
      inside = false;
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
  return (
    <svg
      ref={svg}
      className="hero-palette"
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {DABS.map((dab) => (
        <path key={dab.fill} className="hero-palette__dab" d={dab.d} fill={dab.fill} />
      ))}
      {DABS.map((dab) => (
        <path key={`wash-${dab.fill}`} className="hero-palette__wash" d={dab.d} />
      ))}
    </svg>
  );
}
