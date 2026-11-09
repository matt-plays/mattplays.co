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

/**
 * The work on the home page: one run of it that snakes down the screen,
 * instead of the stack of separate image sections the Webflow site had.
 *
 * ----------------------------------------------------------------------
 * The shape
 * ----------------------------------------------------------------------
 * It is a stack of cards, dealt. Three across the wrapper, overlapping each
 * other, bottom aligned on a shared baseline -- mixed ratios, so the
 * silhouette above that baseline is ragged. At the end of a row the stack
 * turns: a few cards step down the edge, overlapping the same way, and the
 * next row deals back the other way. Cards sit slightly askew, a degree or
 * two, the way a real stack does.
 *
 * Overlap is the whole language here, so there is no clearance arithmetic
 * anywhere: the rows run flush from one edge of the wrapper to the other --
 * the first card's left edge lines up with the chips and the statement above
 * it -- and the turns hang off the page and crop. Every card is dealt onto
 * the one before it, which is what `z` is: a single sequence from the first
 * card to the last, so the last card is on top the whole way through, and no
 * two cards ever argue about which is in front.
 *
 * Hovering a row deals it back out: the overlap opens from -24px to a
 * positive gutter, with a little overshoot, and closes again on leave. That
 * is a transform, never a re-layout -- each card knows how far it would have
 * to travel as `--dx`/`--dy`, so the browser can run it on the compositor.
 *
 * ----------------------------------------------------------------------
 * The units
 * ----------------------------------------------------------------------
 * Two, and only two.
 *
 * Proportions are percentages of the container's width. The stage declares
 * `container-type: inline-size`, which makes `1cqw` exactly one percent of
 * that box, so the whole composition can be solved once on the server in
 * units that need no measuring: no ResizeObserver, no layout pass to read a
 * width back, and it scales with its container rather than being recomputed
 * per breakpoint. Card widths, how far a turn hangs off the page, and the
 * distance between rows are all stated this way -- they are relationships,
 * and relationships should not change size.
 *
 * Gutters are the design system's: `var(--space-xs)`, which is MPDS
 * space-16, a clamp from 11px at narrow widths to 16px from 1440 up. It is
 * the one length here that is NOT proportional, on purpose: a gutter is a
 * seam between two things and wants to stay the size the system says a seam
 * is, whatever the page is doing around it. The overlap and the gap it opens
 * to on hover are both stated in gutters for the same reason -- -1.5 of them
 * closed, +1 open, so the -24px Matt asked for is -24px exactly where the
 * clamp tops out, and tightens with everything else below that.
 *
 * Mixing them is the whole reason for `Len` below. Every length is carried as
 * a pair -- so many percent, plus so many gutters -- added and scaled
 * symbolically, and only turned into CSS at the very end, as
 *     calc(33.3333 * 1cqw + 1 * var(--space-xs))
 * which is a card width. Nothing ever has to know what a gutter is in
 * pixels, including this file: the browser resolves the clamp, at whatever
 * width it is being read, and the arithmetic still holds.
 *
 * ----------------------------------------------------------------------
 * The geometry
 * ----------------------------------------------------------------------
 * A row is `cols` cards and the overlaps between them, filling the wrapper:
 *     w = (100 - (cols - 1) * overlap) / cols
 * and because `overlap` is negative the cards come out wider than a third.
 * A card's height is w / (x/y) from its ratio. A row sits on one baseline and
 * the next row's baseline is
 *     next = baseline + nextTallest + rowGap
 * so `rowGap` is literally the clear air between the bottom of one row and
 * the top of the tallest card in the next -- the only thing governing the
 * vertical rhythm, and the number to turn when the rows feel wrong.
 *
 * A turn spans exactly that distance, `nextTallest + rowGap`, divided between
 * its steps in proportion to how tall each image would naturally be, so it
 * bridges the two rows at any rowGap instead of overshooting into the one
 * below.
 *
 * ----------------------------------------------------------------------
 * The bands
 * ----------------------------------------------------------------------
 * Three across is a desktop composition. Below 768 it drops to two with no
 * turns at all, which is the snake giving up and becoming a stack, which is
 * the right thing for it to do on a phone. Both solves reach every card as
 * custom properties and CSS picks between them with a media query. The
 * alternative was measuring the viewport in JavaScript, which would mean the
 * server could not know the answer: every card laid out twice on load, once
 * wrong.
 *
 * ----------------------------------------------------------------------
 * The panel
 * ----------------------------------------------------------------------
 * Every one of those numbers is a lever, available on `/?levers`. It is not
 * part of the design -- it is the thing the design gets chosen with -- so it
 * stays out of the page unless it is asked for by name.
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

type Align = "bottom" | "top" | "center";

interface Knobs {
  /** Cards across the wrapper. */
  cols: number;
  /** How far cards lie over each other, in gutters. Negative overlaps. */
  overlap: number;
  /** What that opens to on hover, in gutters. */
  open: number;
  /** Clear air between one row and the next, in percent of wrapper width. */
  rowGap: number;
  /** Cards in a turn. 0 makes the snake plain rows. */
  turn: number;
  /** How far a turn hangs past the wrapper, in percent of its width. */
  out: number;
  /** How far a turn starts above the baseline it descends from. */
  lift: number;
  /** Sideways wobble down a turn, as a fraction of one card. */
  wobble: number;
  /** How far a card may lie askew, in degrees. */
  tilt: number;
  /** Where cards sit within their row. The design is bottom. */
  align: Align;
}

const DEFAULTS: Knobs = {
  cols: 3,
  overlap: -1.5,
  open: 1,
  rowGap: 24,
  turn: 3,
  out: 12,
  lift: 9,
  wobble: 0.3,
  tilt: 1,
  align: "bottom",
};

/**
 * A length: `c` percent of the wrapper's width, plus `g` gutters. Kept as a
 * pair so the two units can be added and scaled without either of them having
 * to be resolved to pixels -- see "The units" above.
 */
interface Len {
  c: number;
  g: number;
}

const len = (c = 0, g = 0): Len => ({ c, g });
const add = (a: Len, b: Len): Len => ({ c: a.c + b.c, g: a.g + b.g });
const sub = (a: Len, b: Len): Len => ({ c: a.c - b.c, g: a.g - b.g });
const mul = (a: Len, k: number): Len => ({ c: a.c * k, g: a.g * k });

/** The gutter. One token, behind every seam, horizontal and vertical. */
const GUTTER = "var(--space-xs)";

const trim = (n: number) => Number(n.toFixed(4));

/** Renders a Len as the calc() that carries both of its units. */
function css(x: Len): string {
  const terms: string[] = [];
  const push = (n: number, unit: string) => {
    if (Math.abs(n) < 1e-6) return;
    const sign = n < 0 ? "-" : "+";
    const body = `${trim(Math.abs(n))} * ${unit}`;
    terms.push(terms.length === 0 ? (n < 0 ? `-${body}` : body) : `${sign} ${body}`);
  };
  push(x.c, "1cqw");
  push(x.g, GUTTER);
  if (!terms.length) return "0px";
  return `calc(${terms.join(" ")})`;
}

interface Placed {
  tile: SnakeTile;
  x: Len;
  y: Len;
  w: Len;
  h: Len;
  /** Where this card travels to when its row is dealt out on hover. */
  dx: Len;
  dy: Len;
  /** Which row owns it -- the unit that opens together. */
  group: number;
}

function ratioValue(ratio: string) {
  const [x, y] = ratio.split("/").map((n) => parseFloat(n.trim()));
  return !x || !y ? 1 : x / y;
}

/** FNV-1a, to 0..1. Keyed off the card's id so the server and the browser
 *  deal the same hand -- Math.random() here would mismatch on hydration. */
function hashed(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/**
 * How far askew a card lies. Most sit square; a good few are off by a
 * degree; a handful are off by two. The point is that the stack looks dealt
 * rather than placed, which only works if it is mostly square.
 */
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

/** Solves the whole composition. See "The geometry" above. */
function layout(tiles: SnakeTile[], k: Knobs): Solved {
  const overlap = len(0, k.overlap);
  // How far a card has to travel for the row to open from overlapped to
  // gutter-spaced. Cards keep their size and spread about the row's middle,
  // so the row grows outwards and the page crops it, rather than reflowing.
  const spread = k.open - k.overlap;

  // w = (100 - (cols - 1) * overlap) / cols
  const w = mul(sub(len(100), mul(overlap, k.cols - 1)), 1 / k.cols);
  const step = add(w, overlap);
  const tall = (tile: SnakeTile) => mul(w, 1 / ratioValue(tile.ratio));
  const turns = Math.max(0, k.turn);

  const placed: Placed[] = [];
  let i = 0;
  let baseline = len();
  let row = 0;
  let lastTurnBottom = len();

  while (i < tiles.length) {
    const cards = tiles.slice(i, i + k.cols);
    i += cards.length;
    const heights = cards.map(tall);
    const tallest = heights.reduce((a, b) => (b.c > a.c ? b : a), heights[0]);
    // The first row has nothing above it, so its baseline is just its height.
    if (row === 0) baseline = tallest;
    // Which way this row deals, and so which edge it turns at.
    const rightward = row % 2 === 0;

    cards.forEach((tile, j) => {
      const h = heights[j];
      const column = rightward ? j : k.cols - 1 - j;
      const top =
        k.align === "top"
          ? sub(baseline, tallest)
          : k.align === "center"
            ? sub(baseline, add(tallest, mul(sub(h, tallest), 0.5)))
            : sub(baseline, h);
      placed.push({
        tile,
        x: mul(step, column),
        y: top,
        w,
        h,
        dx: len(0, (column - (k.cols - 1) / 2) * spread),
        dy: len(),
        group: row,
      });
    });

    const stair = turns > 0 ? tiles.slice(i, i + turns) : [];
    i += stair.length;

    /*
     * How far this turn has to descend: the distance to the next baseline.
     * The last turn on the page has no next row to reach, so it is given a
     * square card's worth of drop and left to trail off.
     */
    const next = tiles.slice(i, i + k.cols);
    const nextTallest = next.length
      ? next.map(tall).reduce((a, b) => (b.c > a.c ? b : a), tall(next[0]))
      : w;
    const span = add(nextTallest, len(k.rowGap));

    if (stair.length) {
      /*
       * The turn. Its outer edge sits `out` past the wrapper, so it crops;
       * it lies over the end of the row it came from, which is what makes it
       * read as the same stack carrying on round the corner rather than a
       * separate column. The steps divide the span in proportion to how tall
       * each image would naturally be -- a portrait gets a taller step than a
       * landscape -- so a turn keeps some of the ragged rhythm the rows have
       * instead of being three identical strips. Those natural heights are
       * all w/ratio, so the weights are just 1/ratio. The wobble nudges
       * alternate steps further out, so the descent zigzags a little of its
       * own accord.
       */
      const weights = stair.map((tile) => 1 / ratioValue(tile.ratio));
      const total = weights.reduce((a, b) => a + b, 0);
      const room = sub(span, mul(overlap, stair.length - 1));
      const edge = rightward ? sub(len(100 + k.out), w) : len(-k.out);
      let top = sub(baseline, len(k.lift));
      stair.forEach((tile, j) => {
        const away = (j % 2 === 1 ? k.wobble : 0) * (rightward ? 1 : -1);
        const h = mul(room, weights[j] / total);
        placed.push({
          tile,
          x: add(edge, mul(step, away)),
          y: top,
          w,
          h,
          dx: len(),
          dy: len(0, (j - (stair.length - 1) / 2) * spread),
          group: row,
        });
        lastTurnBottom = add(top, h);
        top = add(lastTurnBottom, overlap);
      });
    }

    if (i >= tiles.length) break;
    baseline = add(baseline, span);
    row += 1;
  }

  /*
   * Rows and turns both descend monotonically, so the lowest edge on the
   * stage is one of two things -- and which one depends on gutter pixels this
   * file does not know, so the comparison is left to CSS.
   */
  const height = placed.length
    ? `max(${css(baseline)}, ${css(lastTurnBottom)})`
    : "0px";

  return { placed, height };
}

/**
 * The two compositions, widest first. Only the first takes the levers: the
 * narrow one is the fallback and is not what is being tuned.
 */
const BANDS = ["", "n"] as const;

const bandKnobs = (k: Knobs): Knobs[] => [
  k,
  { ...k, cols: 2, turn: 0, rowGap: k.rowGap * 0.45 },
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
   * order cards are written in and which row owns each of them -- and the
   * narrow one is looked up by id to fill in its custom properties.
   */
  const bands = useMemo(
    () => bandKnobs(knobs).map((k) => layout(visible, k)),
    [visible, knobs],
  );
  const placed = bands[0].placed;
  const narrow = useMemo(
    () => new Map(bands[1].placed.map((p) => [p.tile.id, p])),
    [bands],
  );

  const stageStyle = useMemo(() => {
    const style: Record<string, string> = {};
    bands.forEach((band, i) => {
      style[`--snake-h${BANDS[i]}`] = band.height;
    });
    return style as CSSProperties;
  }, [bands]);

  /*
   * Every band's box for one card, plus how far it travels when its row
   * opens, plus the degree or two it lies askew. The tilt is keyed off the
   * card's id, so it survives filtering and shuffling -- a card does not
   * straighten up because something next to it was filtered away.
   */
  const cardStyle = useCallback(
    (p: Placed) => {
      const style: Record<string, string> = {
        "--x": css(p.x),
        "--y": css(p.y),
        "--w": css(p.w),
        "--h": css(p.h),
        "--dx": css(p.dx),
        "--dy": css(p.dy),
        "--rot": `${tiltOf(p.tile.id, knobs.tilt)}deg`,
      };
      const q = narrow.get(p.tile.id) ?? p;
      style["--xn"] = css(q.x);
      style["--yn"] = css(q.y);
      style["--wn"] = css(q.w);
      style["--hn"] = css(q.h);
      // No --dxn: rows do not open in the narrow band, because which row a
      // card belongs to is decided by the wide solve.
      return style as CSSProperties;
    },
    [narrow, knobs.tilt],
  );

  /** The cards grouped by the row that deals them, so a row opens together. */
  const rows = useMemo(() => {
    const out: Placed[][] = [];
    for (const p of placed) (out[p.group] ??= []).push(p);
    return out.filter(Boolean);
  }, [placed]);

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
  const previous = useRef(new Map<string, { x: number; y: number }>());

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const origin = stage.getBoundingClientRect();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    for (const node of stage.querySelectorAll<HTMLElement>("[data-tile]")) {
      const id = node.dataset.tile as string;
      const box = node.getBoundingClientRect();
      const now = { x: box.left - origin.left, y: box.top - origin.top };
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
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      node.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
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
        is one percent of it, and a row runs its full width. Turns stand
        outside it on purpose.
      */}
      <div className="container-width w-container">
        <div className="snake__stage" ref={stageRef} style={stageStyle}>
          {rows.map((cards, row) => (
            /*
              A row is wrapped so that hovering any card in it opens the whole
              row. The wrapper takes no pointer events of its own -- it covers
              the stage, and would otherwise swallow every row below it -- but
              :hover still reaches it from the card inside, which is the point.
            */
            <div className="snake__row" key={row}>
              {cards.map((p) => (
                <Link
                  key={p.tile.id}
                  data-tile={p.tile.id}
                  href={p.tile.href}
                  className="snake__tile elevation-base hide-underline"
                  style={{ ...cardStyle(p), zIndex: ++dealt }}
                >
                  <img src={p.tile.src} alt="" loading="lazy" decoding="async" />
                  <span className="mono size-sm snake__caption">{p.tile.title}</span>
                </Link>
              ))}
            </div>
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
              <label className="snake__knob">
                <span>
                  Cards across <b>{knobs.cols}</b>
                </span>
                <input
                  type="range"
                  min={2}
                  max={6}
                  step={1}
                  value={knobs.cols}
                  onChange={(e) => set("cols", Number(e.target.value))}
                />
              </label>

              <label className="snake__knob">
                <span>
                  Overlap <b>{(knobs.overlap * 16).toFixed(0)}</b>px at 1440
                </span>
                <input
                  type="range"
                  min={-4}
                  max={1}
                  step={0.125}
                  value={knobs.overlap}
                  onChange={(e) => set("overlap", Number(e.target.value))}
                />
              </label>

              <label className="snake__knob">
                <span>
                  Opens to <b>{(knobs.open * 16).toFixed(0)}</b>px at 1440
                </span>
                <input
                  type="range"
                  min={-2}
                  max={4}
                  step={0.125}
                  value={knobs.open}
                  onChange={(e) => set("open", Number(e.target.value))}
                />
              </label>

              <label className="snake__knob">
                <span>
                  Tilt <b>&plusmn;{knobs.tilt.toFixed(1)}</b>&deg; / &plusmn;
                  {(knobs.tilt * 2).toFixed(1)}&deg;
                </span>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={0.25}
                  value={knobs.tilt}
                  onChange={(e) => set("tilt", Number(e.target.value))}
                />
              </label>

              <label className="snake__knob">
                <span>
                  Row gap <b>{knobs.rowGap.toFixed(1)}</b>% of wrapper
                </span>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={0.5}
                  value={knobs.rowGap}
                  onChange={(e) => set("rowGap", Number(e.target.value))}
                />
              </label>

              <label className="snake__knob">
                <span>
                  Cards per turn <b>{knobs.turn}</b>
                  {knobs.turn === 0 ? " (plain rows)" : ""}
                </span>
                <input
                  type="range"
                  min={0}
                  max={5}
                  step={1}
                  value={knobs.turn}
                  onChange={(e) => set("turn", Number(e.target.value))}
                />
              </label>

              <label className="snake__knob">
                <span>
                  Hangs off page <b>{knobs.out.toFixed(1)}</b>%
                </span>
                <input
                  type="range"
                  min={0}
                  max={30}
                  step={0.5}
                  value={knobs.out}
                  onChange={(e) => set("out", Number(e.target.value))}
                />
              </label>

              <label className="snake__knob">
                <span>
                  Turn lift <b>{knobs.lift.toFixed(1)}</b>%
                </span>
                <input
                  type="range"
                  min={0}
                  max={30}
                  step={0.5}
                  value={knobs.lift}
                  onChange={(e) => set("lift", Number(e.target.value))}
                />
              </label>

              <label className="snake__knob">
                <span>
                  Wobble <b>{knobs.wobble.toFixed(2)}</b> card
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={knobs.wobble}
                  onChange={(e) => set("wobble", Number(e.target.value))}
                />
              </label>

              <div className="snake__knob">
                <span>Align</span>
                <div className="snake__segmented">
                  {(["bottom", "top", "center"] as Align[]).map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={knobs.align === value}
                      onClick={() => set("align", value)}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>

              <p className="snake__note">
                Overlap and gap are gutters &mdash; <code>--space-xs</code>, MPDS
                space-16, 11&ndash;16px. Everything else is a percentage of the
                wrapper.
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
