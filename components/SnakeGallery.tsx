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
 * The home page's work, dealt out along an S.
 *
 * The deal
 * --------
 * The wrapper is cut into `across` columns with a `gap` between them, and
 * the cards are dealt across and back: left to right, then right to left.
 *
 *     1  2  3
 *     6  5  4
 *     7  8  9 ...
 *
 * Each card goes directly under the last one in its column, `gap` below it.
 * That alone is a tidy grid: every space between two cards is the same gap,
 * across and down, and nothing is left empty.
 *
 * The S
 * -----
 * `curve` is how much of an S is drawn into that grid. The card a row turns
 * on -- 4, 7 -- stays where the grid put it, tight under the end of the row
 * above. The rest of its row drops away below it, by up to DROP of a card,
 * and lines up along the top. So the turning card is left standing in a band
 * of open page with the row above on one side of it and its own row on the
 * other, and those bands alternate sides down the page:
 *
 *     1  2  3
 *           4
 *     6  5
 *     7
 *        8  9 ...
 *
 * The turning card also slides `out` past the wrapper, which rounds the
 * corner. At 0 there is no S and the grid is all there is; at 1 the rows are
 * fully apart. Everything in between is a straight blend of the two.
 *
 * `gap` may be negative, and then the cards overlap instead: the same deal,
 * as a pile. The last card dealt is on top the whole way through.
 *
 * The first card sits at the wrapper's left edge and the top of the stage,
 * in line with the chips above it, and the turning card is never the first.
 *
 * The units
 * ---------
 * A card's size is exact, in two units: a share of the wrapper (cqw) and a
 * number of gutters (--space-xs, MPDS space-16). Where it sits is a plain
 * percentage of the wrapper, because the deal above is a numerical solve and
 * needs the gutter as a number -- it uses the gutter's size at the middle of
 * each band. So the stage scales as one picture: no ResizeObserver, nothing
 * measured, and the page stays statically rendered.
 *
 * The bands
 * ---------
 * Solved twice -- `across` wide, and two across with half the S and nothing
 * past the wrapper for narrow screens -- and both solves ride on every card
 * as custom properties. A media query in snake.css picks one.
 *
 * ---------------------------------------------------------------------------
 * HOVER STORYBOARD
 *
 *     0ms   the pointer lands on a card, or it takes keyboard focus
 *     0ms   that card straightens (tilt -> 0deg), grows to `scale`, slides
 *           towards the middle of the frame and comes to the top of the pile
 *  `trail`  the card dealt before it and the card dealt after it part from
 *           it, opening the gap between them to `open`. Nothing else moves.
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
 * Every number above is a lever. The panel is there in development, and on
 * any build with ?levers in the address.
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
  /* -- Layout ------------------------------------------------------------ */
  /** Cards across the wrapper. Sets how wide a card is. */
  across: number;
  /** The space between cards, in gutters. Negative overlaps them. */
  gap: number;
  /** How much of an S: 0 is a plain grid, 1 the rows fully apart. */
  curve: number;
  /** How far a turning card slides past the wrapper at the full S, in percent. */
  out: number;
  /* -- Rotation ---------------------------------------------------------- */
  /** How far a card may lie askew, in degrees. */
  tilt: number;
  /** The share of cards that lie askew at all, 0 to 1. */
  askew: number;
  /* -- Hover ------------------------------------------------------------- */
  /** What the gap opens to beside a hovered card, in gutters. */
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
  across: 3,
  gap: 1,
  curve: 0.8,
  out: 4,
  tilt: 1,
  askew: 0.45,
  open: 1.5,
  focus: 0.1,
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

/* `share` of the cards lie askew, and the rest lie straight. Of those that
   do, about one in six lies twice as far. Which cards is read off the id, and
   in a fixed order: turning `share` up tilts more cards without changing the
   ones already tilted. */
function tiltOf(id: string, max: number, share: number) {
  const pick = hashed(id);
  if (pick >= share) return 0;
  const sign = hashed(`${id}~`) < 0.5 ? -1 : 1;
  return sign * max * (pick < share / 6 ? 2 : 1);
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

/* A deal: where every card landed, in percent of the wrapper, and its exact
   size. */
interface Dealt {
  boxes: Box[];
  widths: Len[];
  heights: Len[];
}

/* At the full S, how far a row drops below the top of the card it turned on,
   in card widths -- and the most of that card it may drop past, so the two
   always lie alongside each other and the path is never broken at a corner. */
const DROP = 0.75;
const LAP = 0.75;

/**
 * Deal the tiles across and back, each under the last in its column, and
 * draw `curve` of an S into them. `gutter` is one gutter as a percentage of
 * the wrapper, at the middle of the band being solved.
 */
function deal(tiles: SnakeTile[], k: Knobs, gutter: number): Dealt {
  const dealt: Dealt = { boxes: [], widths: [], heights: [] };
  const num = (l: Len) => l.c + l.g * gutter;

  const cols = Math.max(1, Math.round(k.across));
  const gap = k.gap * gutter;
  const curve = Math.min(1, Math.max(0, k.curve));

  /* `cols` cards and the gaps between them fill the wrapper exactly. */
  const w = len(100 / cols, (-(cols - 1) * k.gap) / cols);
  const w0 = num(w);
  const pitch = w0 + gap;

  /* Where each column's last card ends. */
  const bottom: (number | null)[] = Array.from({ length: cols }, () => null);

  /* The card the current row turned on, and the card before this one. */
  let turnTop = 0;
  let turnHeight = 0;
  let lastTop = 0;

  tiles.forEach((tile, i) => {
    const row = Math.floor(i / cols);
    const place = i % cols;
    const dir = row % 2 ? -1 : 1;
    const col = dir > 0 ? place : cols - 1 - place;

    const h = mul(w, 1 / ratioValue(tile.ratio));
    const bh = num(h);

    /* Where the grid puts it: straight under the last card in its column. */
    const under = bottom[col];
    const grid = under === null ? 0 : under + gap;

    let left = col * pitch;
    let top = grid;

    if (row > 0 && cols > 1) {
      if (place === 0) {
        /* The turn. It stays on the grid, and slides outwards. */
        turnTop = grid;
        turnHeight = bh;
        left -= dir * curve * k.out;
      } else {
        /* The rest of the row: the first card drops below the turn, the
           others line up with the card before them. Never above the grid. */
        const level =
          place === 1 ? turnTop + Math.min(DROP * w0, LAP * turnHeight) : lastTop;
        top = grid + curve * Math.max(0, level - grid);
      }
    }

    dealt.boxes.push({ cx: left + w0 / 2, cy: top + bh / 2, w: w0, h: bh });
    dealt.widths.push(w);
    dealt.heights.push(h);
    bottom[col] = top + bh;
    lastTop = top;
  });

  return dealt;
}

/**
 * Finish a deal: work out where each card goes on hover, move the whole pile
 * up to the top of the stage, and measure it.
 */
function finish(tiles: SnakeTile[], { boxes, widths, heights }: Dealt, k: Knobs): Solved {
  if (!tiles.length) return { placed: [], height: "0px" };

  const top = Math.min(...boxes.map((b) => b.cy - b.h / 2));
  /* Never closer: a gap already wider than `open` is left as it is. */
  const spread = Math.max(0, k.open - k.gap);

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

  /* Where a card goes when the one beside it in the deal is hovered: away
     from it across whichever edge they share -- sideways for two cards in a
     row, up or down for a turn and the card above it -- and along with it if
     it is coming this way. */
  const partFrom = (self: Box, lead: Box | undefined): Shift => {
    if (!lead) return [0, 0, 0, 0];
    const dx = self.cx - lead.cx;
    const dy = self.cy - lead.cy;
    /* The gap between the two on each axis; the wider one is the shared edge. */
    const gapX = Math.abs(dx) - (self.w + lead.w) / 2;
    const gapY = Math.abs(dy) - (self.h + lead.h) / 2;
    const sideways = gapX >= gapY;
    const [fx, fy] = focusOf(lead);
    const follows = fx * dx + fy * dy > 0;
    return [
      follows ? fx : 0,
      follows ? fy : 0,
      sideways ? Math.sign(dx) * spread : 0,
      sideways ? 0 : Math.sign(dy) * spread,
    ];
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
 *
 * The narrow band is two across with nothing past the wrapper, and half the
 * S: open page costs a phone far more scrolling than it costs a laptop.
 */
const BANDS = [
  { key: "w", gutter: 1.25, tune: (k: Knobs): Knobs => k },
  { key: "n", gutter: 3.1, tune: (k: Knobs): Knobs => ({ ...k, across: 2, out: 0, curve: k.curve / 2 }) },
] as const;

/*
 * The panel, as data. Each lever names the knob it turns, the range it is
 * worth turning through, and how to say its value out loud.
 */
interface Lever {
  key: keyof Knobs;
  label: string;
  min: number;
  max: number;
  step: number;
  say: (v: number) => string;
}

/* Gutters are read out in pixels at 1440, where one gutter is 16. */
const px = (v: number) => `${(v * 16).toFixed(0)}px`;
const gapSaid = (v: number) =>
  v < 0 ? `${px(-v)} overlap` : v > 0 ? `${px(v)} gap` : "touching";
const percent = (v: number) => `${(v * 100).toFixed(0)}%`;
const fixed = (digits: number, unit = "") => (v: number) => `${v.toFixed(digits)}${unit}`;

const LEVERS: { title: string; levers: Lever[] }[] = [
  {
    title: "Layout",
    levers: [
      { key: "across", label: "Cards across", min: 2, max: 6, step: 1, say: fixed(0) },
      { key: "gap", label: "Gap", min: -3, max: 3, step: 0.125, say: gapSaid },
      { key: "curve", label: "S shape", min: 0, max: 1, step: 0.05, say: percent },
      { key: "out", label: "Turn hangs off", min: 0, max: 12, step: 0.5, say: fixed(1, "%") },
    ],
  },
  {
    title: "Rotation",
    levers: [
      { key: "tilt", label: "Angle", min: 0, max: 4, step: 0.25, say: fixed(2, "°") },
      { key: "askew", label: "Cards rotated", min: 0, max: 1, step: 0.05, say: percent },
    ],
  },
  {
    title: "Hover",
    levers: [
      { key: "open", label: "Opens to", min: -2, max: 4, step: 0.125, say: gapSaid },
      { key: "focus", label: "Pull to centre", min: 0, max: 1, step: 0.05, say: percent },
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
    const asked = new URLSearchParams(window.location.search).has("levers");
    setLevers(asked || process.env.NODE_ENV === "development");
    /* Asked for by name, it opens; in development it waits to be opened. */
    setPanelOpen(asked);
  }, []);

  /* The levers as they stand, for pasting back into DEFAULTS. */
  const [copied, setCopied] = useState(false);
  const copy = useCallback(() => {
    navigator.clipboard
      ?.writeText(JSON.stringify(knobs, null, 2))
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1200);
      })
      .catch(() => {
        /* No clipboard here; the readouts beside each lever still say it. */
      });
  }, [knobs]);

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
   * One solve per band. Both deal the cards in the same order, which is the
   * order they are written in; the wide one drives the markup and the narrow
   * one is looked up by id to fill in its custom properties.
   */
  const bands = useMemo(
    () =>
      BANDS.map((band) => {
        const k = band.tune(knobs);
        return finish(visible, deal(visible, k, band.gutter), k);
      }),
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
        "--rot": `${tiltOf(p.tile.id, knobs.tilt, knobs.askew)}deg`,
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
    [narrow, knobs.tilt, knobs.askew],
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
      /* More or fewer columns changes every card's size as well as its place. */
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
                Gap and Opens to are gutters &mdash; <code>--space-xs</code>,
                MPDS space-16 &mdash; read out here in pixels at 1440. Below
                zero they overlap. Phones deal two across, with half the S,
                and keep everything on the page.
              </p>

              <div className="snake__panel-actions">
                <button
                  type="button"
                  className="snake__reset"
                  onClick={() => setKnobs(DEFAULTS)}
                >
                  Reset
                </button>
                <button type="button" className="snake__reset" onClick={copy}>
                  {copied ? "Copied" : "Copy values"}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
