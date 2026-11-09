"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/*
 * SnakeGallery
 * ============================================================================
 * The home page's work, dealt out along a switchback.
 *
 * The shape
 * ---------
 * The wrapper is cut into `cols` lanes, and the path walks them: out to one
 * side, turn, back to the other, turn.
 *
 *     L  M  R
 *           R  M  L
 *                 L  M  R ...
 *
 * A card goes into the lane the path is in, directly under the last card in
 * that lane, tucked up under it by `tuck`. That is the whole of the vertical
 * rule, and it is why there are no holes: nothing is ever placed by a curve
 * that cannot know how tall the cards on it are. The S is in the order the
 * lanes are visited, not in a line the cards have to sit on.
 *
 * The turns
 * ---------
 * The card the path turns on is the outside of the bend, so it is dealt
 * bigger -- `out` percent of the wrapper wider, same ratio -- and the extra
 * hangs past the wrapper, where the page crops it. Its inner edge stays on
 * its lane, so nothing opens up beside it.
 *
 * `linger` is how round the bend is. Having turned, the path may deal one
 * more card into the same lane before it heads back, which is what makes a
 * switchback of it rather than a zig-zag: the path goes down the outside of
 * the bend and the return pass comes back up alongside. At 0 it never does
 * and turns on a point; at 1 it always does. In between it lingers only
 * while that lane is not already running ahead of the one beside it, which
 * keeps the lanes level -- the bigger turn cards would otherwise sink the
 * two outside lanes.
 *
 * `slope` leans each pass: every lane starts that much lower than the one to
 * its left.
 *
 * The end
 * -------
 * A path that simply stops leaves whichever lanes it was not in short, and
 * the pile ends on a hole a card or two deep. So the last `close` cards are
 * not dealt along the path: each goes to whichever lane is shortest, nearest
 * first, and none of them is a turn. The bottom comes out level to within
 * about one card, however many cards the filter leaves.
 *
 * The first card is never a turn. It sits flush with the wrapper's left edge
 * and the top of the stage, in line with the chips above it. The last card
 * dealt is on top the whole way through.
 *
 * The units
 * ---------
 * A card's size is exact, in two units: a share of the wrapper (cqw) and a
 * number of gutters (--space-xs, MPDS space-16). Where it sits is a plain
 * percentage of the wrapper, because the walk above is a numerical solve and
 * needs the gutter as a number -- it uses the gutter's size at the middle of
 * each band. So the stage scales as one picture: no ResizeObserver, nothing
 * measured, and the page stays statically rendered.
 *
 * The bands
 * ---------
 * Solved twice -- three across, and two across with nothing hanging off for
 * narrow screens -- and both solves ride on every card as custom properties.
 * A media query in snake.css picks one.
 *
 * ---------------------------------------------------------------------------
 * HOVER STORYBOARD
 *
 *     0ms   the pointer lands on a card, or it takes keyboard focus
 *     0ms   that card straightens (tilt -> 0deg), grows to `scale`, slides
 *           towards the middle of the frame and comes to the top of the pile
 *  `trail`  the card dealt before it and the card dealt after it part from
 *           it, opening the overlap to `open`. Nothing else moves.
 *  `speed`  settled. Everything is a spring: `bounce` is how far it
 *           overshoots on the way.
 *   leave   the same in reverse, with no trail; the card keeps its place on
 *           top until it is home.
 *
 * Only the picture inside a card moves. The link around it stays put, so
 * what the pointer is over never changes because of what it caused.
 * ---------------------------------------------------------------------------
 *
 * The panel
 * ---------
 * Every number above is a lever. Open the page with ?levers to get them.
 */

export interface SnakeTile {
  id: string;
  title: string;
  href: string;
  src: string;
  color?: string;
  categories: string[];
  /** CSS ratio string, e.g. "3 / 2". */
  ratio: string;
}

interface Knobs {
  /* -- Path -------------------------------------------------------------- */
  /** Cards across the wrapper. Sets how wide a card is. */
  cols: number;
  /** How far cards lie over each other, in gutters. Negative overlaps. */
  overlap: number;
  /** How much wider the card on a turn is, and so how far it hangs past
      the wrapper, in percent. */
  out: number;
  /** How far a card tucks under the one above it, in gutters. */
  tuck: number;
  /** How readily the path deals a second card into a turn: 0 never, 1 always. */
  linger: number;
  /** How much lower each lane starts than the one to its left, in percent. */
  slope: number;
  /** How many of the last cards are dealt to level the bottom rather than
      along the path. */
  close: number;
  /** How far a card may lie askew, in degrees. */
  tilt: number;
  /* -- Hover ------------------------------------------------------------- */
  /** What the overlap opens to beside a hovered card, in gutters. */
  open: number;
  /** How far a hovered card slides towards the middle, 0 to 1. */
  focus: number;
  /** How much a hovered card grows. */
  scale: number;
  /* -- Motion ------------------------------------------------------------ */
  /** How long the spring takes to settle, in ms. */
  speed: number;
  /** How far the spring overshoots, 0 to 1. */
  bounce: number;
  /** How long the neighbours wait before they follow, in ms. */
  trail: number;
}

const DEFAULTS: Knobs = {
  cols: 3,
  overlap: -1.5,
  out: 8,
  tuck: -1.5,
  linger: 0.75,
  slope: 0,
  close: 4,
  tilt: 1,
  open: 1,
  focus: 0.2,
  scale: 1.04,
  speed: 520,
  bounce: 0.3,
  trail: 40,
};

/* A length in the two units a card is sized in: cqw, and gutters. */
interface Len {
  c: number;
  g: number;
}

const len = (c = 0, g = 0): Len => ({ c, g });
const mul = (a: Len, k: number): Len => ({ c: a.c * k, g: a.g * k });

const GUTTER = "var(--space-xs)";

const trim = (n: number) => Number(n.toFixed(4));

function css(x: Len): string {
  const terms: string[] = [];
  if (x.c) terms.push(`${trim(x.c)} * 1cqw`);
  if (x.g) terms.push(`${trim(x.g)} * ${GUTTER}`);
  return terms.length ? `calc(${terms.join(" + ")})` : "0px";
}

/* One card, solved. Positions and hover travel are in percent of the wrapper;
   the size is exact. */
interface Placed {
  tile: SnakeTile;
  x: number;
  y: number;
  w: Len;
  h: Len;
  /** Where it goes when it is the one hovered. */
  focus: [number, number];
  /** Where it goes when the card before it is hovered: [x, y, gutters x, gutters y]. */
  after: Shift;
  /** And when the card after it is. */
  before: Shift;
}

/* A hover move: a slide in percent of the wrapper, plus a parting in gutters. */
type Shift = [number, number, number, number];

function ratioValue(ratio: string) {
  const [x, y] = ratio.split("/").map((n) => parseFloat(n.trim()));
  return !x || !y ? 1 : x / y;
}

/* FNV-1a, folded to 0..1. Tilt has to be the same on the server and in the
   browser, so it is read off the tile's id rather than rolled. */
function hashed(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/* Most cards lie straight; some are a step askew, a few are two. */
function tiltOf(id: string, max: number) {
  const pick = hashed(id);
  const sign = hashed(`${id}~`) < 0.5 ? -1 : 1;
  if (pick < 0.55) return 0;
  return sign * max * (pick < 0.93 ? 1 : 2);
}

interface Solved {
  placed: Placed[];
  height: string;
}

interface Box {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

/**
 * Deal the tiles along the switchback. `gutter` is one gutter as a percentage
 * of the wrapper, at the middle of the band being solved.
 */
function layout(tiles: SnakeTile[], k: Knobs, gutter: number): Solved {
  if (!tiles.length) return { placed: [], height: "0px" };

  const cols = Math.max(2, Math.round(k.cols));
  const overlap = k.overlap * gutter;
  const tuck = k.tuck * gutter;
  const num = (l: Len) => l.c + l.g * gutter;

  /* `cols` cards and the overlaps between them fill the wrapper exactly. */
  const w = len(100 / cols, (-(cols - 1) * k.overlap) / cols);
  const w0 = num(w);
  /* The card on a turn: wider by `out`, which is what hangs off. */
  const wide = len(w.c + k.out, w.g);
  /* One lane to the next. */
  const pitch = w0 + overlap;

  /* Where each lane starts, and where its last card ends. */
  const base = Array.from({ length: cols }, (_, c) => c * k.slope);
  const bottom: (number | null)[] = base.map(() => null);
  /* How far down a lane has got, from its own start. */
  const depth = (c: number) => (bottom[c] ?? base[c]) - base[c];

  const boxes: Box[] = [];
  const widths: Len[] = [];
  const heights: Len[] = [];

  /* Lanes within this much of each other, in cqw, count as level. */
  const EVEN = 0.5;

  let lane = 0;
  let dir = 1;
  /* Whether the last card was the second one dealt into a turn. */
  let dwelt = false;

  tiles.forEach((tile, i) => {
    /* The end of the pile: fill the shortest lane, nearest one first. */
    const closing = i > 0 && tiles.length - i <= k.close;
    if (closing) {
      const from = lane;
      for (let c = 0; c < cols; c++) {
        const gain = depth(lane) - depth(c);
        const nearer = Math.abs(c - from) < Math.abs(lane - from);
        if (gain > EVEN || (Math.abs(gain) <= EVEN && nearer)) lane = c;
      }
    }

    const turning = lane + dir < 0 || lane + dir >= cols;
    const turn = turning && !dwelt && !closing && i > 0;
    const width = turn ? wide : w;
    const height = mul(width, 1 / ratioValue(tile.ratio));
    const bw = num(width);
    const bh = num(height);

    /* Inner edge on the lane; on the left, that means starting `out` early. */
    const left = lane * pitch - (turn && lane === 0 ? k.out : 0);
    const last = bottom[lane];
    const y = last === null ? base[lane] : last + tuck;
    bottom[lane] = y + bh;

    boxes.push({ cx: left + bw / 2, cy: y + bh / 2, w: bw, h: bh });
    widths.push(width);
    heights.push(height);

    if (closing) return;

    if (!turning) {
      lane += dir;
      dwelt = false;
      return;
    }

    /* Turn round. Deal once more into this lane first if the path lingers
       and the lane is not already ahead of the one it is turning back to. */
    dir = -dir;
    const lead = depth(lane) - depth(lane + dir);
    const stay =
      !dwelt && (k.linger >= 1 || (k.linger > 0 && lead <= (k.linger - 0.5) * 2 * w0));
    if (stay) {
      dwelt = true;
    } else {
      lane += dir;
      dwelt = false;
    }
  });

  const top = Math.min(...boxes.map((b) => b.cy - b.h / 2));
  const spread = k.open - k.overlap;

  /* Where a card goes when it is the one hovered: towards the middle, and
     at least far enough to be wholly inside the wrapper. */
  const focusOf = (b: Box): [number, number] => {
    const pull = (50 - b.cx) * k.focus;
    // Measured at the size it grows to, so the grown card is what stays inside.
    const half = (b.w * Math.max(1, k.scale)) / 2;
    const left = b.cx - half;
    const right = b.cx + half;
    const inside = left < 0 ? -left : right > 100 ? 100 - right : 0;
    return [Math.abs(inside) > Math.abs(pull) ? inside : pull, 0];
  };

  /* Where a card goes when the one beside it in the deal is hovered: straight
     away from it, and along with it if it is coming this way. */
  const partFrom = (self: Box, lead: Box | undefined): Shift => {
    if (!lead) return [0, 0, 0, 0];
    const dx = self.cx - lead.cx;
    const dy = self.cy - lead.cy;
    const d = Math.hypot(dx, dy) || 1;
    const [fx, fy] = focusOf(lead);
    const follows = fx * dx + fy * dy > 0;
    return [follows ? fx : 0, follows ? fy : 0, (dx / d) * spread, (dy / d) * spread];
  };

  const placed: Placed[] = tiles.map((tile, i) => ({
    tile,
    x: boxes[i].cx - boxes[i].w / 2,
    y: boxes[i].cy - boxes[i].h / 2 - top,
    w: widths[i],
    h: heights[i],
    focus: focusOf(boxes[i]),
    after: partFrom(boxes[i], boxes[i - 1]),
    before: partFrom(boxes[i], boxes[i + 1]),
  }));

  let lowest = 0;
  placed.forEach((p, i) => {
    if (p.y + boxes[i].h > placed[lowest].y + boxes[lowest].h) lowest = i;
  });
  const height = css(len(placed[lowest].y + placed[lowest].h.c, placed[lowest].h.g));

  return { placed, height };
}

/**
 * A spring, written as a CSS linear() easing so the browser can run it on the
 * compositor. `bounce` 0 is critically damped; more overshoots further. The
 * curve always settles inside the duration it is given.
 */
function spring(bounce: number): string {
  const zeta = Math.min(0.98, Math.max(0.1, 1 - bounce));
  const decay = 6.5;
  const wd = (decay * Math.sqrt(1 - zeta * zeta)) / zeta;
  const SAMPLES = 48;
  const stops: number[] = [];
  for (let i = 0; i <= SAMPLES; i += 1) {
    const s = i / SAMPLES;
    const x = 1 - Math.exp(-decay * s) * (Math.cos(wd * s) + (decay / wd) * Math.sin(wd * s));
    stops.push(i === SAMPLES ? 1 : Number(x.toFixed(3)));
  }
  return `linear(${stops.join(", ")})`;
}

/*
 * The bands. `gutter` is --space-xs as a percentage of the wrapper at the
 * middle of the band: 16px of a 1280 wrapper, and 11px of a 358 one.
 */
const BANDS = [
  { key: "w", gutter: 1.25, tune: (k: Knobs): Knobs => k },
  { key: "n", gutter: 3.1, tune: (k: Knobs): Knobs => ({ ...k, cols: 2, out: 0, slope: 0 }) },
] as const;


/*
 * The panel, as data. Each lever names the knob it turns, the range it is
 * worth turning through, and how to say its value out loud. Gutters are read
 * out in pixels at 1440, where one gutter is 16.
 */
interface Lever {
  key: keyof Knobs;
  label: string;
  min: number;
  max: number;
  step: number;
  say: (v: number) => string;
}

const px = (v: number) => `${(v * 16).toFixed(0)}px at 1440`;
const fixed = (digits: number, unit = "") => (v: number) => `${v.toFixed(digits)}${unit}`;

const LEVERS: { title: string; levers: Lever[] }[] = [
  {
    title: "Path",
    levers: [
      { key: "cols", label: "Cards across", min: 2, max: 6, step: 1, say: fixed(0) },
      { key: "overlap", label: "Overlap", min: -4, max: 1, step: 0.125, say: px },
      { key: "out", label: "Turn hangs off", min: 0, max: 30, step: 0.5, say: fixed(1, "%") },
      { key: "tuck", label: "Tucks under", min: -4, max: 1, step: 0.125, say: px },
      { key: "linger", label: "Lingers in turns", min: 0, max: 1, step: 0.05, say: fixed(2) },
      { key: "slope", label: "Leans down", min: 0, max: 12, step: 0.5, say: fixed(1, "%") },
      { key: "close", label: "Levels the last", min: 0, max: 8, step: 1, say: fixed(0) },
      { key: "tilt", label: "Tilt", min: 0, max: 4, step: 0.25, say: fixed(2, "°") },
    ],
  },
  {
    title: "Hover",
    levers: [
      { key: "open", label: "Opens to", min: -2, max: 4, step: 0.125, say: px },
      { key: "focus", label: "Pull to centre", min: 0, max: 1, step: 0.05, say: (v) => `${(v * 100).toFixed(0)}%` },
      { key: "scale", label: "Grows to", min: 1, max: 1.2, step: 0.01, say: fixed(2, "×") },
    ],
  },
  {
    title: "Motion",
    levers: [
      { key: "speed", label: "Settle", min: 150, max: 1200, step: 10, say: fixed(0, "ms") },
      { key: "bounce", label: "Bounce", min: 0, max: 0.8, step: 0.05, say: fixed(2) },
      { key: "trail", label: "Neighbours trail", min: 0, max: 200, step: 5, say: fixed(0, "ms") },
    ],
  },
];

export default function SnakeGallery({ tiles }: { tiles: SnakeTile[] }) {
  const [knobs, setKnobs] = useState<Knobs>(DEFAULTS);
  const [filter, setFilter] = useState<string>("all");
  const [order, setOrder] = useState<string[]>(() => tiles.map((t) => t.id));
  const [panelOpen, setPanelOpen] = useState(false);

  /*
   * The levers are opt-in by query string, read here rather than through
   * useSearchParams: that hook would opt the whole home page out of static
   * rendering for the sake of a debugging panel.
   */
  const [levers, setLevers] = useState(false);
  useEffect(() => {
    setLevers(new URLSearchParams(window.location.search).has("levers"));
  }, []);

  const set = <K extends keyof Knobs>(key: K, value: Knobs[K]) =>
    setKnobs((prev) => ({ ...prev, [key]: value }));

  const categories = useMemo(() => {
    const seen = new Set<string>();
    for (const tile of tiles) for (const c of tile.categories) seen.add(c);
    return [...seen].sort();
  }, [tiles]);

  const visible = useMemo(() => {
    const byId = new Map(tiles.map((t) => [t.id, t]));
    return order
      .map((id) => byId.get(id))
      .filter((t): t is SnakeTile => !!t)
      .filter((t) => filter === "all" || t.categories.includes(filter));
  }, [tiles, order, filter]);

  /*
   * One solve per band. The wide one drives the markup -- it decides the
   * order cards are written in, which is the order they are dealt -- and the
   * narrow one is looked up by id to fill in its custom properties.
   */
  const bands = useMemo(
    () => BANDS.map((band) => layout(visible, band.tune(knobs), band.gutter)),
    [visible, knobs],
  );
  const placed = bands[0].placed;
  const narrow = useMemo(
    () => new Map(bands[1].placed.map((p) => [p.tile.id, p])),
    [bands],
  );

  /*
   * What the stylesheet needs to know that is not about any one card: how
   * tall each band's stage is, and the hover's scale and spring. The spring
   * is solved here and handed over as an easing, so the motion itself stays
   * a plain CSS transition.
   */
  const stageStyle = useMemo(() => {
    const style: Record<string, string> = {
      "--snake-scale": String(knobs.scale),
      "--snake-speed": `${knobs.speed}ms`,
      "--snake-trail": `${knobs.trail}ms`,
      "--snake-ease": spring(knobs.bounce),
    };
    bands.forEach((band, i) => {
      style[`--snake-h${BANDS[i].key}`] = band.height;
    });
    return style as CSSProperties;
  }, [bands, knobs.scale, knobs.speed, knobs.trail, knobs.bounce]);

  /*
   * Everything one card carries: its box in every band, the three places a
   * hover can send it -- as the card hovered (f), as the one dealt after it
   * (a), as the one dealt before it (b) -- and the degree or two it lies
   * askew. The tilt is keyed off the card's id, so it survives filtering and
   * shuffling: a card does not straighten up because something next to it
   * was filtered away.
   */
  const cardStyle = useCallback(
    (p: Placed, z: number) => {
      const style: Record<string, string> = {
        "--z": String(z),
        "--rot": `${tiltOf(p.tile.id, knobs.tilt)}deg`,
      };
      const write = (q: Placed, band: string) => {
        style[`--x${band}`] = `${trim(q.x)}cqw`;
        style[`--y${band}`] = `${trim(q.y)}cqw`;
        style[`--w${band}`] = css(q.w);
        style[`--h${band}`] = css(q.h);
        style[`--fx${band}`] = `${trim(q.focus[0])}cqw`;
        style[`--fy${band}`] = `${trim(q.focus[1])}cqw`;
        style[`--ax${band}`] = css(len(q.after[0], q.after[2]));
        style[`--ay${band}`] = css(len(q.after[1], q.after[3]));
        style[`--bx${band}`] = css(len(q.before[0], q.before[2]));
        style[`--by${band}`] = css(len(q.before[1], q.before[3]));
      };
      write(p, BANDS[0].key);
      write(narrow.get(p.tile.id) ?? p, BANDS[1].key);
      return style as CSSProperties;
    },
    [narrow, knobs.tilt],
  );


  const shuffle = useCallback(() => {
    setOrder((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  }, []);

  /*
   * FLIP. Card positions are inline styles, so changing a filter or a lever
   * moves them instantly; this plays the move back as the animation it should
   * have been. Positions are kept relative to the stage rather than the
   * viewport, so scrolling between two renders cannot be mistaken for a move.
   */
  const stageRef = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<string, { x: number; y: number; w: number; h: number }>());

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const origin = stage.getBoundingClientRect();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    for (const node of stage.querySelectorAll<HTMLElement>("[data-tile]")) {
      const id = node.dataset.tile as string;
      const box = node.getBoundingClientRect();
      const now = { x: box.left - origin.left, y: box.top - origin.top, w: box.width, h: box.height };
      const was = previous.current.get(id);
      previous.current.set(id, now);
      if (reduced) continue;

      if (!was) {
        node.animate(
          [{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "none" }],
          { duration: 260, easing: "ease-out" },
        );
        continue;
      }
      const dx = was.x - now.x;
      const dy = was.y - now.y;
      /* A card that becomes a turn, or stops being one, changes size too. */
      const sx = now.w ? was.w / now.w : 1;
      const sy = now.h ? was.h / now.h : 1;
      const still = Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5;
      if (still && Math.abs(sx - 1) < 0.005 && Math.abs(sy - 1) < 0.005) continue;
      node.animate(
        [
          { transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
          { transformOrigin: "0 0", transform: "translate(0px, 0px) scale(1, 1)" },
        ],
        { duration: 460, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      );
    }

    // Cards that filtering removed should not claim their old spot if they
    // come back somewhere else later.
    const live = new Set(placed.map((p) => p.tile.id));
    for (const id of [...previous.current.keys()]) {
      if (!live.has(id)) previous.current.delete(id);
    }
  }, [placed]);

  /** Running position in the deal, which is the only thing z-order needs. */
  let dealt = 0;

  return (
    <section className="snake">
      <div className="container-width w-container">
        <div className="snake__bar">
          <div className="snake__chips" role="group" aria-label="Filter work">
            <button
              type="button"
              className="snake__chip"
              aria-pressed={filter === "all"}
              onClick={() => setFilter("all")}
            >
              Show all
            </button>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className="snake__chip"
                aria-pressed={filter === category}
                onClick={() => setFilter(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <div className="snake__bar-end">
            <p className="mono size-sm snake__count" aria-live="polite">
              {visible.length} of {tiles.length}
            </p>
            <button type="button" className="snake__chip" onClick={shuffle}>
              Shuffle
            </button>
          </div>
        </div>
      </div>

      {/*
        The stage is the box every proportion above is stated against -- 1cqw
        is one percent of it. The outside of each turn hangs past it on
        purpose, and the section clips what does.
      */}
      <div className="container-width w-container">
        <div className="snake__stage" ref={stageRef} style={stageStyle}>
          {placed.map((p) => (
            /*
              Two boxes per card, and they do different jobs. The link is the
              hit area: it sits where the card was dealt and never moves, so a
              card cannot slide out from under the pointer that moved it. The
              card inside is the picture, and it is the thing that travels.

              They are flat siblings in deal order because the hover reads
              that order straight off the markup: the card after this one is
              `+`, the card before it is `:has(+ :hover)`.
            */
            <Link
              key={p.tile.id}
              data-tile={p.tile.id}
              href={p.tile.href}
              className="snake__tile hide-underline"
              style={cardStyle(p, ++dealt)}
            >
              <span className="snake__card elevation-base">
                <img src={p.tile.src} alt="" loading="lazy" decoding="async" />
                <span className="mono size-sm snake__caption">{p.tile.title}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>

      {levers ? (
        <div className="snake__panel" data-open={panelOpen ? "" : undefined}>
          <button
            type="button"
            className="snake__panel-toggle"
            onClick={() => setPanelOpen((open) => !open)}
            aria-expanded={panelOpen}
          >
            {panelOpen ? "Close" : "Levers"}
          </button>
          {panelOpen ? (
            <div className="snake__panel-body">
              {LEVERS.map((group) => (
                <fieldset className="snake__group" key={group.title}>
                  <legend>{group.title}</legend>
                  {group.levers.map((lever) => (
                    <label className="snake__knob" key={lever.key}>
                      <span>
                        {lever.label} <b>{lever.say(knobs[lever.key])}</b>
                      </span>
                      <input
                        type="range"
                        min={lever.min}
                        max={lever.max}
                        step={lever.step}
                        value={knobs[lever.key]}
                        onChange={(e) => set(lever.key, Number(e.target.value))}
                      />
                    </label>
                  ))}
                </fieldset>
              ))}

              <p className="snake__note">
                Overlap and Opens to are gutters &mdash; <code>--space-xs</code>,
                MPDS space-16, 11&ndash;16px. Pitch is card widths. Phones deal
                two across and keep everything on the page.
              </p>

              <button
                type="button"
                className="snake__reset"
                onClick={() => setKnobs(DEFAULTS)}
              >
                Reset
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
