"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

/**
 * The contribution graph beside the home statement (2848:6434), and the
 * tooltip that answers for each day (Tooltip, Nib=South: 2911:9290).
 *
 * The grid is a year: 53 weeks across, seven days down. Each character in
 * WEEKS is one day, top to bottom through a week's column -- 0 for nothing,
 * 1 to 4 for how much. It is the file's drawing, transcribed; it is not wired
 * to GitHub, which is why a day answers with a line and never with a number.
 *
 * Point at a day and it says what happened. An empty day gets an excuse; an
 * active day gets a made-up commit message, and the busier the day the bigger
 * the claim. The lines are Matt's, from the "Contribution Graph Tooltips"
 * page in Notion -- add to the lists below and they are in rotation.
 *
 * Which line a day gets is worked out from where it sits in the grid, not
 * rolled: the same day always says the same thing, on the server and in the
 * browser, and going back to a day finds it as it was left.
 *
 * One tooltip serves the whole grid. It slides from day to day while the
 * pointer stays in the graph, and is put down without the slide when it first
 * appears. With the graph in focus the arrow keys walk it a day at a time.
 */

const WEEKS = [
  "0000000", "0000000", "0000000", "0100000", "0000000", "0000000", "0100000", "0001011",
  "1011000", "0000000", "0000000", "0000000", "0000000", "0100000", "0000210", "2000000",
  "1123100", "4210001", "1010010", "4001110", "1001010", "0111002", "2001000", "1000011",
  "1100000", "0000001", "3211000", "0011100", "0000000", "0000000", "0000000", "0000000",
  "0000000", "0000100", "0000000", "0004101", "0030001", "0100000", "0100100", "0011000",
  "0004100", "0000000", "0000000", "0000000", "0000000", "1000000", "0000100", "0000000",
  "0002100", "0000000", "0000000", "0000001", "01",
];

/* Nothing that day. */
const EXCUSES = [
  "Gone skating",
  "Touching grass in July",
  "Wedding week",
  "Playing outside",
  "Chasing waterfalls",
  "Happy by headlamp",
  "At the crag",
  "Powder day",
  "Waxing the snowskate",
  "Out of office, into the woods",
  "Napping, on purpose",
  "Honeymoon mode",
  "Pencil and paper day",
  "Finding the fun elsewhere",
  "Coffee, no commits",
];

/* Matt's own four are ordinary days' work, so they turn up on light and
   medium days alike. */
const EVERYDAY = ["Fixing the hero", "Adding a variable", "Spacing update", "Motion finesse"];

/* By the grid's four levels of green: 1 is a light day, 2 a medium one, and
   3 and 4 are both heavy. */
const COMMITS: Record<string, string[]> = {
  "1": [
    ...EVERYDAY,
    "Nudging a pixel",
    "Kerning the headline",
    "Renaming a token",
    "Fixing a typo I'd been ignoring",
    "Swapping an image",
  ],
  "2": [
    ...EVERYDAY,
    "Taming the grid",
    "Easing curve negotiations",
    "Dark mode diplomacy",
    "Tightening the type scale",
    "Hover state housekeeping",
    "Reworking the nav, again",
  ],
  heavy: [
    "New case study day",
    "Redesigned the whole thing, quietly",
    "Refactor spiral",
    "The long, hard, stupid way",
    "Shipped it",
  ],
};

/** The line for a day: always the same one for the same place in the grid. */
function lineFor(week: number, day: number) {
  const level = WEEKS[week][day];
  const pool = level === "0" ? EXCUSES : (COMMITS[level] ?? COMMITS.heavy);
  /* A scrambled number from the day's position, so neighbours differ. */
  const mixed = Math.imul(week * 7 + day + 1, 0x9e3779b1) >>> 0;
  return pool[(mixed >>> 8) % pool.length];
}

interface Day {
  week: number;
  day: number;
}

/* How far the tooltip may hang past either end of the graph before it is
   pushed back in, and how far its nib must stay from its own corners. */
const OVERHANG = 24;
const NIB_INSET = 10;

/* How much the day being pointed at grows: `scale` on .heat-map__day[data-active]
   in styles/home.css. The nib rests on the top of the day at that size. */
const ACTIVE_SCALE = 1.3;

export default function HeatMap() {
  const wrap = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const shown = useRef(false);
  const tipId = useId();
  const [at, setAt] = useState<Day | null>(null);

  /* Put the tooltip on the day: its nib on the middle of the day's top edge
     (as the day stands once it has stepped forward), its body centred on that
     unless an end of the graph is in the way. */
  useLayoutEffect(() => {
    const box = wrap.current;
    const bubble = tip.current;
    if (!box || !bubble) return;
    if (!at) {
      shown.current = false;
      return;
    }
    const cell = grid.current?.children[at.week]?.children[at.day] as HTMLElement | undefined;
    if (!cell) return;
    const outer = box.getBoundingClientRect();
    const inner = cell.getBoundingClientRect();
    const middle = inner.left + inner.width / 2 - outer.left;
    /* The day may be read anywhere in its step forward, so its top edge is
       worked out rather than measured: it grows about its centre, which stays
       put, and its week's column is as wide as it is when at rest. */
    const size = cell.parentElement?.getBoundingClientRect().width ?? inner.width;
    const top = inner.top + inner.height / 2 - (size * ACTIVE_SCALE) / 2 - outer.top;
    const width = bubble.offsetWidth;
    const left = Math.max(-OVERHANG, Math.min(middle - width / 2, outer.width + OVERHANG - width));
    const nib = Math.max(NIB_INSET, Math.min(middle - left, width - NIB_INSET));
    /* Slide only from one day to the next; a tooltip that was hidden has no
       business travelling in from wherever it last was. */
    bubble.toggleAttribute("data-sliding", shown.current);
    bubble.style.setProperty("--tip-x", `${left}px`);
    bubble.style.setProperty("--tip-y", `${top}px`);
    bubble.style.setProperty("--tip-nib", `${nib}px`);
    shown.current = true;
  }, [at]);

  const dayOf = (target: EventTarget | null): Day | null => {
    const cell = (target as Element | null)?.closest<HTMLElement>("[data-day]");
    if (!cell) return null;
    return { week: Number(cell.dataset.week), day: Number(cell.dataset.day) };
  };

  const point = (event: PointerEvent) => {
    /* Between two days there is a gap; hold the last day rather than blink. */
    const next = dayOf(event.target);
    if (next && (next.week !== at?.week || next.day !== at?.day)) setAt(next);
  };

  const walk = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      setAt(null);
      return;
    }
    const step: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const move = step[event.key];
    if (!move) return;
    event.preventDefault();
    const from = at ?? { week: WEEKS.length - 1, day: 0 };
    const week = Math.max(0, Math.min(from.week + move[0], WEEKS.length - 1));
    /* The last week is a short one. */
    const day = Math.max(0, Math.min(from.day + move[1], WEEKS[week].length - 1));
    setAt({ week, day });
  };

  return (
    <div
      ref={wrap}
      className="heat-map-wrap"
      role="group"
      aria-label="A year of activity. Each day has something to say for itself."
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setAt(null);
      }}
    >
      <div
        ref={grid}
        className="heat-map"
        tabIndex={0}
        aria-describedby={tipId}
        onPointerMove={point}
        onPointerDown={point}
        onKeyDown={walk}
        onFocus={(event) => {
          /* Tabbed to, not clicked: start on the most recent day. */
          if (!at && event.currentTarget.matches(":focus-visible")) {
            setAt({ week: WEEKS.length - 1, day: WEEKS[WEEKS.length - 1].length - 1 });
          }
        }}
        onBlur={() => setAt(null)}
      >
        {WEEKS.map((week, w) => (
          <div key={w} className="heat-map__week">
            {week.split("").map((level, d) => (
              <span
                key={d}
                className="heat-map__day"
                data-level={level}
                data-week={w}
                data-day={d}
                data-active={at?.week === w && at.day === d ? "" : undefined}
                aria-hidden="true"
              />
            ))}
          </div>
        ))}
      </div>

      <div
        ref={tip}
        id={tipId}
        className="heat-tip"
        role="status"
        data-visible={at ? "" : undefined}
      >
        <span className="site-micro heat-tip__body">{at ? lineFor(at.week, at.day) : ""}</span>
        <span className="heat-tip__nib" aria-hidden="true" />
      </div>
    </div>
  );
}
