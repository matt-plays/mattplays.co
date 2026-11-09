"use client";

import Link from "next/link";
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
 * It alternates between two things. A RUN is four tiles across, bottom
 * aligned on a shared baseline -- mixed ratios, so the silhouette above that
 * baseline is ragged, which is where the masonry feeling comes from. A TURN
 * is a short staircase of tiles at the edge the run is heading towards: it
 * starts just above that run's baseline and steps down to just above the next
 * one, so it reads as the run turning the corner. Then the next run reads
 * back the other way and turns at the other edge.
 *
 * So the zigzag is in the turns. Every run keeps the same columns; only the
 * staircases move, and each one hangs `out` past the container so the
 * viewport crops it. That crop is the composition, not an accident.
 *
 * The runs do not fill the container edge to edge. They leave a margin on
 * BOTH sides -- `bite`, derived, not set -- wide enough for a staircase to
 * stand in. Two reasons. The container is 1280 against a 1440 screen, so a
 * staircase placed beyond its edge would have 48 of its 296 pixels on screen:
 * a third of the work reduced to slivers on the most ordinary laptop. And
 * reserving the width on both sides means a staircase never shares horizontal
 * space with any run, which is what lets the vertical rhythm below be a plain
 * sum instead of a clearance calculation.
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
 * per breakpoint. Column widths, how far a turn hangs off the page, and the
 * distance between runs are all stated this way -- they are relationships,
 * and relationships should not change size.
 *
 * Gutters are the design system's: one `var(--space-xs)`, which is MPDS
 * space-16, a clamp from 11px at narrow widths to 16px from 1440 up. It is
 * the one length here that is NOT proportional, on purpose: a gutter is a
 * seam between two things and wants to stay the size the system says a seam
 * is, whatever the page is doing around it.
 *
 * Mixing them is the whole reason for `Len` below. Every length is carried as
 * a pair -- so many percent, plus so many gutters -- added and scaled
 * symbolically, and only turned into CSS at the very end, as
 *     calc(20.667 * 1cqw - 0.833 * var(--space-xs))
 * which is a column width. Nothing ever has to know what a gutter is in
 * pixels, including this file: the browser resolves the clamp, at whatever
 * width it is being read, and the arithmetic still holds.
 *
 * ----------------------------------------------------------------------
 * The geometry
 * ----------------------------------------------------------------------
 * Solve the column width first. A row of the page is `cols` columns, one
 * `bite` on each side, and the gutters between them; a bite is itself a
 * column plus a gutter, less however far the turn hangs out:
 *     bite = w + gap - out
 *     100  = 2 * bite + cols * w + (cols - 1) * gap
 * which rearranges to
 *     w = (100 + 2 * out - (cols + 1) * gap) / (cols + 2)
 * and that is the only simultaneous equation in here.
 *
 * A tile's height is w / (x/y) from its ratio. A run sits on one baseline and
 * the next run's baseline is
 *     next = baseline + nextTallest + rowGap
 * so `rowGap` is literally the clear air between the bottom of one run and
 * the top of the tallest tile in the next -- the only thing governing the
 * vertical rhythm, and the number to turn when the rows feel wrong.
 *
 * A turn then spans exactly that distance, `nextTallest + rowGap`, split into
 * however many steps it has with gutters between them. So a turn always
 * bridges the two runs it sits between, at any rowGap: its steps get shorter
 * as the rows close up rather than overshooting into the run below. Their
 * width is a column, so they crop to whatever height the division gives them.
 *
 * Nothing can overlap, and that is arithmetic rather than luck: within a run
 * tiles are in separate columns, consecutive runs are separated by rowGap,
 * and the staircases are out in the bites where no run reaches. None of the
 * levers can produce an overlap.
 *
 * ----------------------------------------------------------------------
 * The bands
 * ----------------------------------------------------------------------
 * Four tiles across is a desktop composition: at 390px it would be four 70px
 * thumbnails. So the whole thing is solved three times -- four across with
 * three-step turns, three across with two-step turns, and two across with no
 * turns at all, which is the snake giving up and becoming a stack, which is
 * the right thing for it to do on a phone.
 *
 * All three arrive on every tile as custom properties and CSS picks the band
 * with a media query. The alternative was measuring the viewport and choosing
 * in JavaScript, which would mean the server could not know the answer: every
 * tile would be laid out twice on load, once wrong. Three calc() strings per
 * tile is the cheaper trade.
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
  /** Tiles in a run. */
  cols: number;
  /** How far a turn hangs past the container, in percent of its width. */
  out: number;
  /** Clear air between one run and the next, in percent of container width. */
  rowGap: number;
  /** Tiles in a staircase. 0 turns the snake back into plain rows. */
  turn: number;
  /** How far a turn starts above the baseline it descends from. */
  lift: number;
  /** Sideways wobble down a staircase, as a fraction of one column. */
  wobble: number;
  /** Where tiles sit within their run. The design is bottom. */
  align: Align;
}

const DEFAULTS: Knobs = {
  cols: 4,
  out: 12,
  rowGap: 24,
  turn: 3,
  lift: 9,
  wobble: 0.3,
  align: "bottom",
};

/**
 * A length: `c` percent of the container's width, plus `g` gutters. Kept as
 * a pair so the two units can be added and scaled without either of them
 * having to be resolved to pixels -- see "The units" above.
 */
interface Len {
  c: number;
  g: number;
}

const len = (c = 0, g = 0): Len => ({ c, g });
const add = (a: Len, b: Len): Len => ({ c: a.c + b.c, g: a.g + b.g });
const sub = (a: Len, b: Len): Len => ({ c: a.c - b.c, g: a.g - b.g });
const mul = (a: Len, k: number): Len => ({ c: a.c * k, g: a.g * k });

/** The gutter. One token, used for every seam, horizontal and vertical. */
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
  /**
   * Whether this is a staircase step. Note that a tile's role changes between
   * bands -- the narrow band has no turns at all -- so what reaches the DOM
   * describes the widest band only, and nothing styles it.
   */
  turn: boolean;
}

function ratioValue(ratio: string) {
  const [x, y] = ratio.split("/").map((n) => parseFloat(n.trim()));
  return !x || !y ? 1 : x / y;
}

/** Solves the whole composition. See "The geometry" above. */
function layout(
  tiles: SnakeTile[],
  k: Knobs,
): { placed: Placed[]; height: string } {
  const gap = len(0, 1);
  const turns = Math.max(0, k.turn);
  // With no turns there is nothing to reserve the bites for, so the runs take
  // the whole container back.
  const out = turns > 0 ? k.out : 0;
  const bites = turns > 0 ? 2 : 0;

  // w = (100 + bites * out - (cols - 1 + bites) * gap) / (cols + bites)
  const w = mul(
    sub(len(100 + bites * out), mul(gap, k.cols - 1 + bites)),
    1 / (k.cols + bites),
  );
  const step = add(w, gap);
  // A bite is a column plus a gutter, less whatever hangs off the page.
  const bite = turns > 0 ? sub(add(w, gap), len(out)) : len();
  const tall = (tile: SnakeTile) => mul(w, 1 / ratioValue(tile.ratio));

  const placed: Placed[] = [];
  let i = 0;
  let baseline = len();
  let run = 0;
  let lastTurnBottom = len();

  while (i < tiles.length) {
    const row = tiles.slice(i, i + k.cols);
    i += row.length;
    const heights = row.map(tall);
    const tallest = heights.reduce((a, b) => (b.c > a.c ? b : a), heights[0]);
    // The first run has nothing above it, so its baseline is just its height.
    if (run === 0) baseline = tallest;
    // Which way this run reads, and so which edge it turns at.
    const rightward = run % 2 === 0;

    row.forEach((tile, j) => {
      const h = heights[j];
      const column = rightward ? j : k.cols - 1 - j;
      const top =
        k.align === "top"
          ? sub(baseline, tallest)
          : k.align === "center"
            ? sub(baseline, add(tallest, mul(sub(h, tallest), 0.5)))
            : sub(baseline, h);
      placed.push({ tile, x: add(bite, mul(step, column)), y: top, w, h, turn: false });
    });

    const stair = turns > 0 ? tiles.slice(i, i + turns) : [];
    i += stair.length;

    /*
     * How far this turn has to descend: the distance to the next baseline.
     * The last turn on the page has no next run to reach, so it is given a
     * square tile's worth of drop and left to trail off.
     */
    const next = tiles.slice(i, i + k.cols);
    const nextTallest = next.length
      ? next.map(tall).reduce((a, b) => (b.c > a.c ? b : a), tall(next[0]))
      : w;
    const span = add(nextTallest, len(k.rowGap));

    if (stair.length) {
      /*
       * The staircase stands in the bite on the side the run is heading, with
       * its outer edge `out` past the container. Its steps divide the span
       * evenly, with a gutter between them, so the turn bridges the two runs
       * whatever the rowGap is. The wobble nudges alternate steps further out
       * still, so the descent has a zigzag of its own rather than reading as
       * one straight stack.
       */
      /*
       * The steps divide the span in proportion to how tall each image would
       * naturally be -- a portrait gets a taller step than a landscape -- so
       * a turn keeps some of the ragged rhythm the runs have instead of
       * being three identical strips. Their natural heights are all w/ratio,
       * so the weights are just 1/ratio, and they still sum to the span.
       */
      const weights = stair.map((tile) => 1 / ratioValue(tile.ratio));
      const total = weights.reduce((a, b) => a + b, 0);
      const room = sub(span, mul(gap, stair.length - 1));
      const edge = rightward
        ? sub(len(100 + out), w)
        : len(-out);
      let top = sub(baseline, len(k.lift));
      stair.forEach((tile, j) => {
        const away = (j % 2 === 1 ? k.wobble : 0) * (rightward ? 1 : -1);
        const h = mul(room, weights[j] / total);
        placed.push({ tile, x: add(edge, mul(step, away)), y: top, w, h, turn: true });
        lastTurnBottom = add(top, h);
        top = add(lastTurnBottom, gap);
      });
    }

    if (i >= tiles.length) break;
    baseline = add(baseline, span);
    run += 1;
  }

  /*
   * Runs and turns both descend monotonically, so the lowest edge on the
   * stage is one of two things -- and which one depends on gutter pixels this
   * file does not know, so the comparison is left to CSS.
   */
  const height =
    placed.length === 0
      ? "0px"
      : `max(${css(baseline)}, ${css(lastTurnBottom)})`;

  return { placed, height };
}

/**
 * The three compositions, widest first. Only the first takes the levers: the
 * narrower two are the fallbacks and are not what is being tuned.
 */
const BANDS = ["", "m", "n"] as const;

function bandKnobs(k: Knobs): Knobs[] {
  return [
    k,
    { ...k, cols: 3, turn: Math.min(k.turn, 2) },
    { ...k, cols: 2, turn: 0, rowGap: k.rowGap * 0.45 },
  ];
}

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
   * One solve per band. The widest one drives the markup -- it decides the
   * order tiles are written in and which of them are turns -- and the other
   * two are looked up by id to fill in their custom properties.
   */
  const bands = useMemo(
    () => bandKnobs(knobs).map((k) => layout(visible, k)),
    [visible, knobs],
  );
  const [wide, ...rest] = bands;
  const placed = wide.placed;
  const byBand = useMemo(
    () => rest.map((band) => new Map(band.placed.map((p) => [p.tile.id, p]))),
    [rest],
  );

  const stageStyle = useMemo(() => {
    const style: Record<string, string> = {};
    bands.forEach((band, i) => {
      style[`--snake-h${BANDS[i]}`] = band.height;
    });
    return style as React.CSSProperties;
  }, [bands]);

  /** Every band's box for one tile, as the custom properties CSS switches on. */
  const tileStyle = useCallback(
    (p: Placed) => {
      const style: Record<string, string> = {
        "--x": css(p.x),
        "--y": css(p.y),
        "--w": css(p.w),
        "--h": css(p.h),
      };
      byBand.forEach((band, i) => {
        const q = band.get(p.tile.id) ?? p;
        const suffix = BANDS[i + 1];
        style[`--x${suffix}`] = css(q.x);
        style[`--y${suffix}`] = css(q.y);
        style[`--w${suffix}`] = css(q.w);
        style[`--h${suffix}`] = css(q.h);
      });
      return style as React.CSSProperties;
    },
    [byBand],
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
   * FLIP. Tile positions are inline styles, so changing a filter or a lever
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

    // Tiles that filtering removed should not claim their old spot if they
    // come back somewhere else later.
    const live = new Set(placed.map((p) => p.tile.id));
    for (const id of [...previous.current.keys()]) {
      if (!live.has(id)) previous.current.delete(id);
    }
  }, [placed]);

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
        is one percent of it. Staircase tiles stand outside it on purpose.
      */}
      <div className="container-width w-container">
        <div className="snake__stage" ref={stageRef} style={stageStyle}>
          {placed.map((p) => (
            <Link
              key={p.tile.id}
              data-tile={p.tile.id}
              data-turn={p.turn ? "" : undefined}
              href={p.tile.href}
              className="snake__tile hide-underline"
              style={tileStyle(p)}
            >
              <img src={p.tile.src} alt="" loading="lazy" decoding="async" />
              <span className="mono size-sm snake__caption">{p.tile.title}</span>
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
              <label className="snake__knob">
                <span>
                  Tiles per run <b>{knobs.cols}</b>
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
                  Row gap <b>{knobs.rowGap.toFixed(1)}</b>% of container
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
                  Steps per turn <b>{knobs.turn}</b>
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
                  Wobble <b>{knobs.wobble.toFixed(2)}</b> col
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
                Gutter is <code>--space-xs</code> (MPDS space-16, 11&ndash;16px).
                Everything else is a percentage of the container.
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
