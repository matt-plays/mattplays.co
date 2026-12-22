"use client";

import { useEffect, useRef } from "react";

/**
 * The lens that rides under the pointer on the contribution graph.
 *
 * A day near the pointer grows, and its neighbours slide out of the way to
 * make room. Two things hold for every frame of it:
 *
 *   - a day stays a square. The only thing done to its shape is a uniform
 *     scale; nothing is stretched, re-rounded or turned.
 *   - the gap between two neighbouring days is the same width it always was.
 *     This is why the days are re-packed rather than simply scaled where they
 *     stand: scaling in place eats the gap on both sides and the grid closes
 *     up under the pointer. Here each day is pushed out by the sum of how
 *     much every day before it in its row has grown, so the gaps are carried
 *     along rather than consumed.
 *
 * The maths is done against the grid at rest. The elements are never measured
 * once the loop is running -- a transform is written to them and nothing is
 * read back -- so a frame costs no layout.
 */

export interface LensConfig {
  /**
   * The lens's two radii, in cell pitches (pitch = cell + gap).
   *
   * Two rather than one because the grid is 53 across and 7 down: a round
   * lens wide enough to be worth having reaches past the top and bottom of
   * the grid, and every row it touches grows, which is what pushes the whole
   * thing down. Narrowing the vertical radius takes rows out of it, so there
   * is less to push -- and it does that without touching the packing, so the
   * gaps stay exactly what they were.
   */
  reachX: number;
  reachY: number;
  /**
   * How far outside the grid the pointer is felt, in the same cell pitches.
   * The lens does not wait for the pointer to arrive: it comes up as the
   * pointer closes on the grid and is already there when it crosses the
   * edge, which is the difference between a thing that greets you and a
   * thing that switches on. 0 turns that off.
   */
  approach: number;
  /** What a day at the very centre of the lens grows to. */
  swell: number;
  /** Per second, how fast the lens centre chases the pointer. */
  follow: number;
  /** Per second, how fast the lens comes up on enter and goes on leave. */
  fadeIn: number;
  fadeOut: number;
  /**
   * 0 is the lens. 1 is the ripple instead: nothing rides under the pointer,
   * and the only thing the graph does is take a drop where the pointer came
   * in, and another where it left -- a few rings spreading from that point
   * and dying away, as on water.
   */
  mode: number;
  /** How fast the rings travel, in cell pitches per second. */
  rippleSpeed: number;
  /** Crest to crest, in cell pitches. Small, so the rings read as rings:
      the grid is seven days tall, and a wide one is a bar across it. */
  rippleWidth: number;
  /** How far from the drop the rings get before they are gone, in cell
      pitches. This is what keeps it a drop and not a sweep of the graph. */
  rippleReach: number;
  /** How many rings a drop sends, each lower than the one ahead of it. */
  rippleRings: number;
}

/* Off, for now: a lens of no height. The day under the pointer steps
   forward, its tooltip comes up, and nothing else on the graph moves. The
   lens Matt set on the panel -- wide, shallow, keeping up with the pointer
   -- is the Graph tab's "Lens" preset, numbers and all, for when it comes
   back. */
export const LENS: LensConfig = {
  reachX: 0.5,
  reachY: 0.5,
  approach: 0,
  swell: 1,
  follow: 20,
  fadeIn: 14,
  fadeOut: 8,
  mode: 0,
  rippleSpeed: 12,
  rippleWidth: 2.5,
  rippleReach: 14,
  rippleRings: 3,
};

/*
 * The same numbers as custom properties, so the panel can turn them on the
 * page (components/MotionTuner, the Graph tab). Unset, each falls back to
 * the value above, which is what the site plays.
 */
const PROPS: Record<keyof LensConfig, string> = {
  reachX: "--heat-reach-x",
  reachY: "--heat-reach-y",
  approach: "--heat-approach",
  swell: "--heat-swell-scale",
  follow: "--heat-follow",
  fadeIn: "--heat-fade-in",
  fadeOut: "--heat-fade-out",
  mode: "--heat-mode",
  rippleSpeed: "--heat-ripple-speed",
  rippleWidth: "--heat-ripple-width",
  rippleReach: "--heat-ripple-reach",
  rippleRings: "--heat-ripple-rings",
};

function readConfig(el: Element): LensConfig {
  const style = getComputedStyle(el);
  const out = { ...LENS };
  for (const key of Object.keys(PROPS) as (keyof LensConfig)[]) {
    const raw = style.getPropertyValue(PROPS[key]).trim();
    const n = raw ? Number.parseFloat(raw) : NaN;
    if (Number.isFinite(n)) out[key] = n;
  }
  return out;
}

/** The grid as it rests: what the maths is done against. */
interface Rest {
  left: number;
  top: number;
  width: number;
  height: number;
  cell: number;
  gap: number;
  pitch: number;
  cols: number;
  rows: number;
}

/** What the lens is doing to the day under the pointer, for the tooltip. */
export interface LensAt {
  /** How far the day has been moved from where it rests. */
  dx: number;
  dy: number;
  /** How much bigger it is, in px. */
  delta: number;
}

/** Dispatch on window when the numbers above have been changed on the page. */
export const HEAT_RETUNE = "heat-lens:retune";

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export function useHeatLens({
  wrap,
  grid,
  weeks,
  onFrame,
}: {
  wrap: React.RefObject<HTMLElement | null>;
  grid: React.RefObject<HTMLElement | null>;
  weeks: string[];
  /** Called each frame with the lens's effect on a given day. */
  onFrame: (at: LensAt | null) => void;
}) {
  /* The callback changes identity every render; the loop reads the latest
     through a ref so it never has to be torn down and set up again. */
  const latest = useRef(onFrame);
  latest.current = onFrame;

  const hovered = useRef<{ week: number; day: number } | null>(null);
  /** Set by the pointer handlers; read by the loop. */
  const target = useRef<{ week: number; day: number } | null>(null);

  useEffect(() => {
    const box = wrap.current;
    const sheet = grid.current;
    if (!box || !sheet) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");

    const cells: (HTMLElement | null)[][] = [];
    let rest: Rest | null = null;
    let cfg: LensConfig = { ...LENS };

    /* Where the pointer is, where the lens is, and how much of it there is. */
    const p = { x: 0, y: 0 };
    const s = { x: 0, y: 0 };
    let amp = 0;
    let want = 0;
    let inside = false;
    let frame = 0;
    let last = 0;

    /* The ripples under way: where each began, in the grid's own pixels, and
       when. And whether the pointer is over the grid, which is the only
       thing that starts one. */
    const ripples: { x: number; y: number; t: number }[] = [];
    let within = false;
    /* How long a ripple takes to stand up where it begins, in seconds, so
       the day under the pointer swells rather than jumps. */
    const RISE = 0.12;

    /* Measured on pointer events and on resize -- never inside the loop. */
    const measure = () => {
      const outer = sheet.getBoundingClientRect();
      const first = sheet.children[0]?.children[0] as HTMLElement | undefined;
      const week = sheet.children[0] as HTMLElement | undefined;
      if (!first || !week) return null;
      const one = first.getBoundingClientRect();
      const col = week.getBoundingClientRect();
      /* The day is read from its column rather than from itself: the day may
         be mid-transform when this runs, its column never is. */
      const cell = col.width;
      const second = sheet.children[1] as HTMLElement | undefined;
      const gap = second ? second.getBoundingClientRect().left - col.right : cell * 0.1;
      return {
        left: outer.left,
        top: outer.top,
        width: outer.width,
        height: outer.height,
        cell,
        gap,
        pitch: cell + gap,
        cols: sheet.children.length,
        rows: Math.max(...weeks.map((w) => w.length)),
        _one: one,
      } as Rest & { _one: DOMRect };
    };

    const buildCells = () => {
      cells.length = 0;
      for (let c = 0; c < sheet.children.length; c++) {
        const col: (HTMLElement | null)[] = [];
        const week = sheet.children[c] as HTMLElement;
        for (let r = 0; r < 7; r++) col.push((week.children[r] as HTMLElement) ?? null);
        cells.push(col);
      }
    };

    const clearAll = () => {
      for (const col of cells) for (const el of col) if (el) el.style.transform = "";
      box.removeAttribute("data-lens");
      (box.parentElement ?? box).style.removeProperty("--heat-swell");
      latest.current(null);
    };

    /* One frame. Everything here is arithmetic and writes; nothing reads the
       document, so no layout is forced. */
    const step = (now: number) => {
      frame = 0;
      if (!rest) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;

      const chase = 1 - Math.exp(-dt * cfg.follow);
      s.x += (p.x - s.x) * chase;
      s.y += (p.y - s.y) * chase;
      const fade = 1 - Math.exp(-dt * (want > amp ? cfg.fadeIn : cfg.fadeOut));
      amp += (want - amp) * fade;

      const { cell, gap, pitch, cols, rows } = rest;
      const rippling = cfg.mode >= 0.5;
      /* A drop is done once its last ring has run out of reach. */
      const far = Math.max(cfg.rippleReach * pitch, 0.0001);
      const band = Math.max(cfg.rippleWidth * pitch, 0.0001);
      const rings = Math.max(1, Math.round(cfg.rippleRings));
      for (let i = ripples.length - 1; i >= 0; i--) {
        const reached = ((now - ripples[i].t) / 1000) * cfg.rippleSpeed * pitch;
        if (reached - rings * band > far) ripples.splice(i, 1);
      }
      const Rx = Math.max(cfg.reachX * pitch, 0.0001);
      const Ry = Math.max(cfg.reachY * pitch, 0.0001);
      const grow = cell * (cfg.swell - 1);

      /* How much each day has grown. Indexed [col][row], as the DOM is. */
      const delta: number[][] = [];
      for (let c = 0; c < cols; c++) {
        const col: number[] = [];
        const cx = gap / 2 + c * pitch + cell / 2;
        for (let r = 0; r < rows; r++) {
          const cy = gap / 2 + r * pitch + cell / 2;
          /* The distance in lens radii rather than in pixels, so the lens
             can be an ellipse: 1 is its edge whichever way out you go. */
          const d = Math.hypot((cx - s.x) / Rx, (cy - s.y) / Ry);
          let dd = 0;
          if (d < 1 && amp > 0.0001) {
            const t = 1 - d;
            dd = grow * (t * t * (3 - 2 * t)) * amp;
          }
          /* A drop is a short train of rings about one point. Where a day
             sits in the train is its distance behind the leading crest, in
             ring widths: whole numbers are crests, halves the still water
             between. Each ring is lower than the one ahead, and all of them
             sink with distance from the drop until, at reach, there is
             nothing left -- so near the drop the rings are plainly round,
             and they never get far enough to flatten into bars. */
          for (const ripple of ripples) {
            const age = Math.max(0, (now - ripple.t) / 1000);
            const reached = age * cfg.rippleSpeed * pitch;
            const from = Math.hypot(cx - ripple.x, cy - ripple.y);
            if (from >= far) continue;
            const behind = (reached - from) / band;
            if (behind <= -0.5 || behind >= rings - 0.5) continue;
            const ring = Math.round(behind);
            const crest = 0.5 * (1 + Math.cos(2 * Math.PI * (behind - ring)));
            const near = 1 - from / far;
            dd += grow * crest * 0.55 ** ring * near * near * Math.min(1, age / RISE);
          }
          col.push(Math.min(dd, grow));
        }
        delta.push(col);
      }

      /* The point under the pointer must not move, so every offset is taken
         relative to how much has grown before the lens's own fractional
         position in that row or column. */
      /* A ripple has no pointer to hold still, and two of them have two
         origins, so the ripple packs about the middle of the grid: the
         graph breathes where it stands rather than leaning one way. */
      const fc = rippling ? cols / 2 : clamp((s.x + gap / 2) / pitch, 0, cols);
      const c0 = Math.min(Math.floor(fc), cols - 1);
      const fr = rippling ? rows / 2 : clamp((s.y + gap / 2) / pitch, 0, rows);
      const r0 = Math.min(Math.floor(fr), rows - 1);

      /* Across each row: the offset is everything grown to the left, plus
         half of this day's own growth. */
      const ox: number[][] = [];
      for (let c = 0; c < cols; c++) ox.push(new Array(rows).fill(0));
      for (let r = 0; r < rows; r++) {
        let run = 0;
        const before: number[] = [];
        for (let c = 0; c < cols; c++) {
          before.push(run);
          run += delta[c][r];
        }
        const anchor = before[c0] + delta[c0][r] * (fc - c0);
        for (let c = 0; c < cols; c++) ox[c][r] = before[c] + delta[c][r] / 2 - anchor;
      }

      /* And the same down each column. */
      const oy: number[][] = [];
      for (let c = 0; c < cols; c++) {
        const before: number[] = [];
        let run = 0;
        for (let r = 0; r < rows; r++) {
          before.push(run);
          run += delta[c][r];
        }
        const anchor = before[r0] + delta[c][r0] * (fr - r0);
        oy.push(before.map((b, r) => b + delta[c][r] / 2 - anchor));
      }

      let lowest = 0;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const el = cells[c]?.[r];
          if (!el) continue;
          const dd = delta[c][r];
          if (dd <= 0.01 && Math.abs(ox[c][r]) < 0.01 && Math.abs(oy[c][r]) < 0.01) {
            if (el.style.transform) el.style.transform = "";
            continue;
          }
          el.style.transform = `translate(${ox[c][r].toFixed(2)}px, ${oy[c][r].toFixed(2)}px) scale(${(1 + dd / cell).toFixed(4)})`;
          if (r === rows - 1) lowest = Math.max(lowest, oy[c][r] + dd / 2);
        }
      }

      /* What the bottom row has done to the foot of the graph, for whatever
         sits under it to get out of the way of (styles/home.css). It goes on
         the parent, not on the graph: the line that reads it is the graph's
         sibling, and a custom property travels down, not across. */
      (box.parentElement ?? box).style.setProperty("--heat-swell", `${lowest.toFixed(2)}px`);

      const on = target.current;
      if (on) {
        const dd = delta[on.week]?.[on.day] ?? 0;
        latest.current({ dx: ox[on.week]?.[on.day] ?? 0, dy: oy[on.week]?.[on.day] ?? 0, delta: dd });
      } else {
        latest.current(null);
      }

      /* Keep going while the pointer is in, or while the lens is still on its
         way out. Then stop: a still grid costs nothing. */
      const moving = Math.abs(p.x - s.x) > 0.1 || Math.abs(p.y - s.y) > 0.1;
      if (ripples.length || (!rippling && (inside || moving)) || amp > 0.001) {
        frame = requestAnimationFrame(step);
      } else {
        amp = 0;
        clearAll();
      }
    };

    const run = () => {
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(step);
      }
    };

    const active = () => fine.matches && !still.matches;

    /*
     * How much lens the pointer is asking for, from how far outside the grid
     * it is. Inside, all of it. Outside, it falls away over `approach` cell
     * pitches on the same smoothstep the lens itself uses, so there is no
     * edge to cross: by the time the pointer reaches the grid the lens is
     * already up, and what it does on arrival is carry on rather than begin.
     */
    const asked = () => {
      if (!rest) return 0;
      const over = Math.max(0, -p.x, p.x - rest.width);
      const under = Math.max(0, -p.y, p.y - rest.height);
      if (!over && !under) return 1;
      const reachOut = cfg.approach * rest.pitch;
      if (reachOut <= 0) return 0;
      const away = Math.hypot(over, under) / reachOut;
      if (away >= 1) return 0;
      const t = 1 - away;
      return t * t * (3 - 2 * t);
    };

    /* Start a ripple where the pointer is, held to the grid: one that
       begins on the way out begins at the edge it went out by. */
    const ripple = () => {
      if (!rest) return;
      ripples.push({
        x: clamp(p.x, 0, rest.width),
        y: clamp(p.y, 0, rest.height),
        t: performance.now(),
      });
      run();
    };

    /*
     * The ripple's whole behaviour: has the pointer crossed the grid's edge
     * since it was last looked at? In either direction that is one ripple.
     * It also puts the lens away, in case the mode was changed mid-hover.
     */
    const cross = () => {
      if (!rest) return;
      const now = p.x >= 0 && p.x <= rest.width && p.y >= 0 && p.y <= rest.height;
      const was = within;
      within = now;
      if (cfg.mode < 0.5) return;
      want = 0;
      inside = false;
      box.removeAttribute("data-lens");
      if (now !== was) ripple();
      else if (amp > 0.001) run();
    };

    /* The pointer is followed on the window, not on the grid: the lens has
       to know the pointer is coming before it gets here. */
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !active()) return;
      if (!rest) {
        const m = measure();
        if (!m) return;
        rest = m;
        cfg = readConfig(sheet);
        buildCells();
      }
      const was = want;
      p.x = event.clientX - rest.left;
      p.y = event.clientY - rest.top;
      cross();
      if (cfg.mode >= 0.5) return;
      want = asked();
      /* Coming in from nothing: put the lens where the pointer is rather
         than let it fly in from wherever it was left. */
      if (was <= 0 && want > 0 && amp <= 0.001) {
        s.x = p.x;
        s.y = p.y;
      }
      inside = want > 0;
      /* Only a lens with some height takes the hovered day's size over from
         the stylesheet. With none, the day's own step forward is all there
         is, and it is left to make it. */
      if (inside && cfg.swell > 1) box.setAttribute("data-lens", "");
      else box.removeAttribute("data-lens");
      if (want > 0 || amp > 0.001) run();
    };

    const onLeave = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      inside = false;
      want = 0;
      /* Out of the window from over the grid is a way of leaving it too. */
      if (cfg.mode >= 0.5 && within && active()) ripple();
      within = false;
      run();
    };

    const onResize = () => {
      const m = measure();
      if (m) rest = m;
      cfg = readConfig(sheet);
    };

    /* Scrolling moves the grid under a pointer that has not moved, so where
       the pointer is relative to the grid changes without a pointer event. */
    const onScroll = () => {
      if (!rest) return;
      const m = measure();
      if (m) {
        p.x += rest.left - m.left;
        p.y += rest.top - m.top;
        s.x += rest.left - m.left;
        s.y += rest.top - m.top;
        rest = m;
      }
      cross();
      if (cfg.mode >= 0.5) return;
      want = asked();
      inside = want > 0;
      if (want > 0 || amp > 0.001) run();
    };

    /* The panel has turned a dial. Read them again now rather than wait for
       the pointer to leave and come back. */
    const onRetune = () => {
      cfg = readConfig(sheet);
      if (cfg.mode >= 0.5) {
        /* Nothing plays in this mode until an edge is crossed, so the panel
           shows what it has just been set to: one ripple, from wherever the
           pointer last was -- or the left edge, if it has not been here. */
        if (!active()) return;
        if (!rest) {
          const m = measure();
          if (!m) return;
          rest = m;
          buildCells();
          p.x = 0;
          p.y = m.height / 2;
        }
        want = 0;
        inside = false;
        box.removeAttribute("data-lens");
        ripple();
        return;
      }
      if (inside) run();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    /* The pointer leaving the document entirely; inside it, distance alone
       decides and there is nothing to leave. */
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener(HEAT_RETUNE, onRetune);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(HEAT_RETUNE, onRetune);
      if (frame) cancelAnimationFrame(frame);
      clearAll();
    };
  }, [wrap, grid, weeks]);

  return { hovered, target };
}
