"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

/**
 * PROTOTYPE -- /home-test only.
 *
 * One run of work that snakes down the page instead of a stack of separate
 * image sections. Four tiles fill the container, each row reads in the
 * opposite direction to the one above it, and every row is shoved sideways --
 * right, then left, then right -- so the run bleeds off alternating edges and
 * the whole thing zigzags. Chips filter it in place; nothing is re-fetched.
 *
 * ----------------------------------------------------------------------
 * The geometry
 * ----------------------------------------------------------------------
 * Every number below is a percentage of the container's width, and the stage
 * declares `container-type: inline-size` so `1cqw` is exactly that unit. So
 * the layout is solved once, on the server, in units that need no measuring:
 * no ResizeObserver, no layout pass to read a width back, and the whole
 * composition scales with the container instead of being recomputed at every
 * breakpoint. The only thing JavaScript measures is the FLIP animation.
 *
 * A column is
 *     w = (100 - (cols - 1) * gap) / cols
 * and a tile's height follows from its ratio, w / (x/y), still in those same
 * units. A row is as tall as its tallest tile, rows stack by that height, and
 * tiles sit against the top or the bottom of their row depending on `align`.
 * That is where the masonry feeling comes from: the row heights are ragged
 * because the ratios are mixed, but nothing is packed into anyone else's
 * space, so no two tiles can overlap. Overlap is only reachable by pulling
 * `rowGap` negative in the panel, which is there to look at, not a default.
 *
 * The bleed is the zigzag: row r is shifted by
 *     dx = (r even ? +1 : -1) * bleed * (w + gap)
 * so the first row starts a little inside the container and runs off the
 * right, the second starts off to the left and ends inside, and so on. The
 * section clips what hangs out.
 *
 * ----------------------------------------------------------------------
 * The panel
 * ----------------------------------------------------------------------
 * Every one of those numbers is a lever, bottom-right, because which of them
 * is right is exactly the open question. It is prototype chrome and is meant
 * to be deleted along with this page.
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

type Align = "alternate" | "bottom" | "center";

interface Knobs {
  cols: number;
  /** Gutter, as a percentage of the container's width. */
  gap: number;
  /** Sideways shove per row, as a fraction of one column + gutter. */
  bleed: number;
  /** Added to the gutter between rows. Negative overlaps them. */
  rowGap: number;
  align: Align;
  /** Reverse every other row, so the run reads as one continuous snake. */
  snake: boolean;
}

const DEFAULTS: Knobs = {
  cols: 4,
  gap: 2.5,
  bleed: 0.5,
  rowGap: 0,
  align: "alternate",
  snake: true,
};

interface Placed {
  tile: SnakeTile;
  x: number;
  y: number;
  w: number;
  h: number;
}

function ratioValue(ratio: string) {
  const [x, y] = ratio.split("/").map((n) => parseFloat(n.trim()));
  return !x || !y ? 1 : x / y;
}

/** Solves the whole composition in percent-of-container-width units. */
function layout(tiles: SnakeTile[], k: Knobs): { placed: Placed[]; height: number } {
  const w = (100 - (k.cols - 1) * k.gap) / k.cols;
  const step = w + k.gap;
  const placed: Placed[] = [];
  let y = 0;

  for (let start = 0; start < tiles.length; start += k.cols) {
    const row = tiles.slice(start, start + k.cols);
    const r = start / k.cols;
    const heights = row.map((tile) => w / ratioValue(tile.ratio));
    const rowHeight = Math.max(...heights);
    const dx = (r % 2 === 0 ? 1 : -1) * k.bleed * step;

    row.forEach((tile, i) => {
      // The snake turns here: odd rows are laid out right to left, so the run
      // carries on from wherever the row above it ended.
      const column = k.snake && r % 2 === 1 ? k.cols - 1 - i : i;
      const h = heights[i];
      const bottom = k.align === "bottom" || (k.align === "alternate" && r % 2 === 0);
      const top =
        k.align === "center" ? y + (rowHeight - h) / 2 : bottom ? y + rowHeight - h : y;
      placed.push({ tile, x: dx + column * step, y: top, w, h });
    });

    y += rowHeight + k.gap + k.rowGap;
  }

  return { placed, height: Math.max(0, y - k.gap - k.rowGap) };
}

const u = (n: number) => `calc(${n} * 1cqw)`;

export default function SnakeGallery({ tiles }: { tiles: SnakeTile[] }) {
  const [knobs, setKnobs] = useState<Knobs>(DEFAULTS);
  const [filter, setFilter] = useState<string>("all");
  const [order, setOrder] = useState<string[]>(() => tiles.map((t) => t.id));
  const [panelOpen, setPanelOpen] = useState(false);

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

  const { placed, height } = useMemo(() => layout(visible, knobs), [visible, knobs]);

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
   * FLIP. Tile positions are inline styles, so changing a filter or a knob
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
        The stage is the container the geometry is stated against -- every x,
        y, width and height below is a multiple of 1cqw, which is one percent
        of this box. It clips rather than hides so the bleed can hang off the
        edges without giving the page a horizontal scrollbar.
      */}
      <div className="container-width w-container">
        <div className="snake__stage" ref={stageRef} style={{ height: u(height) }}>
          {placed.map(({ tile, x, y, w, h }) => (
            <Link
              key={tile.id}
              data-tile={tile.id}
              href={tile.href}
              className="snake__tile hide-underline"
              style={{ left: u(x), top: u(y), width: u(w), height: u(h) }}
            >
              <img src={tile.src} alt="" loading="lazy" decoding="async" />
              <span className="mono size-sm snake__caption">{tile.title}</span>
            </Link>
          ))}
        </div>
      </div>

      {/*
        Prototype chrome. Deliberately not styled like the site: it is not
        part of the design, it is the thing the design is being chosen with.
      */}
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
                Columns <b>{knobs.cols}</b>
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
                Bleed <b>{knobs.bleed.toFixed(2)}</b> col
              </span>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={knobs.bleed}
                onChange={(e) => set("bleed", Number(e.target.value))}
              />
            </label>

            <label className="snake__knob">
              <span>
                Gutter <b>{knobs.gap.toFixed(1)}</b>%
              </span>
              <input
                type="range"
                min={0}
                max={8}
                step={0.1}
                value={knobs.gap}
                onChange={(e) => set("gap", Number(e.target.value))}
              />
            </label>

            <label className="snake__knob">
              <span>
                Row gap <b>{knobs.rowGap > 0 ? "+" : ""}{knobs.rowGap.toFixed(1)}</b>%
                {knobs.rowGap < 0 ? " (overlaps)" : ""}
              </span>
              <input
                type="range"
                min={-10}
                max={10}
                step={0.5}
                value={knobs.rowGap}
                onChange={(e) => set("rowGap", Number(e.target.value))}
              />
            </label>

            <div className="snake__knob">
              <span>Align</span>
              <div className="snake__segmented">
                {(["alternate", "bottom", "center"] as Align[]).map((value) => (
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

            <div className="snake__knob">
              <span>Order</span>
              <div className="snake__segmented">
                <button
                  type="button"
                  aria-pressed={knobs.snake}
                  onClick={() => set("snake", true)}
                >
                  snake
                </button>
                <button
                  type="button"
                  aria-pressed={!knobs.snake}
                  onClick={() => set("snake", false)}
                >
                  rows
                </button>
              </div>
            </div>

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
    </section>
  );
}
