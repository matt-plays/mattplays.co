"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { classic, fade, scale } from "torph";
import { TextMorph } from "torph/react";
import { blur } from "torph/plugins/blur";
import { dissolve } from "torph/plugins/dissolve";
import { mask } from "torph/plugins/mask";
import { roll } from "torph/plugins/roll";
import { scramble } from "torph/plugins/scramble";
import { smoke } from "torph/plugins/smoke";
import { typewriter } from "torph/plugins/typewriter";
import { words } from "torph/plugins/words";
import { SNAPSHOT } from "@/components/home/contributions";
import { HEAT_RETUNE, useHeatLens, type LensAt } from "@/components/home/useHeatLens";

/**
 * The contribution graph beside the home statement (2848:6434), and the
 * tooltip that answers for each day (Tooltip, Nib=South: 2911:9290).
 *
 * The grid is a year: 53 weeks across, seven days down, Sunday at the top.
 * Each character in a week is one day, top to bottom through its column --
 * 0 for nothing, 1 to 4 for how much. The weeks are handed in: Matt's GitHub
 * graph, fetched once a day and laid over a snapshot of his profile
 * (components/home/contributions.ts says why both). With none handed in it
 * draws the snapshot. GitHub gives how much, never what, which is why a day
 * answers with a line and never with a number. The last week is a short
 * one: it ends today.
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
function lineFor(weeks: string[], week: number, day: number) {
  const level = weeks[week][day];
  const pool = level === "0" ? EXCUSES : (COMMITS[level] ?? COMMITS.heavy);
  /* A scrambled number from the day's position, so neighbours differ. */
  const mixed = Math.imul(week * 7 + day + 1, 0x9e3779b1) >>> 0;
  return pool[(mixed >>> 8) % pool.length];
}

interface Day {
  week: number;
  day: number;
}

/*
 * The ways the line can change, for trying in the panel (the Graph tab's
 * Morph). Each is made once, not per render: the morph reads its plugins by
 * identity, and built again each time it tears its boxes down and puts the
 * new line up whole -- the jump the morph is there to replace.
 *
 * `words` is the one the site plays. The lines are whole sentences, and two
 * of them rarely share much beyond a short word; by word, what they do share
 * slides to its new place and the rest fades where it stands. The
 * letter-level ones are here because a short line can carry them -- and
 * because what reads as craft at one length reads as a gimmick at another,
 * which is a thing to see rather than to argue about.
 */
const MORPHS: Record<string, () => readonly ReturnType<typeof words>[]> = {
  words: () => [words()],
  letters: () => [classic()],
  blur: () => [blur()],
  scramble: () => [scramble()],
  dissolve: () => [dissolve()],
  mask: () => [mask()],
  roll: () => [roll()],
  smoke: () => [smoke()],
  type: () => [typewriter()],
  fade: () => [fade()],
  scale: () => [scale()],
};

const MORPH_SETS: Record<string, readonly ReturnType<typeof words>[]> = Object.fromEntries(
  Object.entries(MORPHS).map(([k, make]) => [k, make()]),
);

/* "off" last, so the numbers the panel writes for the others do not move.
   It is not a morph: it is the plain span the chip had before torph, for
   seeing what the morph is worth. */
const MORPH_ORDER = [...Object.keys(MORPHS), "off"];
const MORPH_EASE = { stiffness: 260, damping: 30 };

/** Hover or click, for trying which the chip wants (the Graph tab). */
function triggerFromPage() {
  if (typeof window === "undefined") return "hover";
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--heat-tip-click").trim();
  return raw === "1" ? "click" : "hover";
}

/** Which of them the page is set to; the panel writes a number. */
function morphFromPage() {
  if (typeof window === "undefined") return "words";
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--heat-morph").trim();
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && MORPH_ORDER[n] ? MORPH_ORDER[n] : "words";
}

/* How far the tooltip may hang past either end of the graph before it is
   pushed back in. */
const OVERHANG = 24;

/* How much the day being pointed at grows: `scale` on .heat-map__day[data-active]
   in styles/home.css. The nib rests on the top of the day at that size. */
const ACTIVE_SCALE = 1.3;

export default function HeatMap({ weeks = SNAPSHOT.weeks }: { weeks?: string[] }) {
  const WEEKS = weeks;
  const wrap = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const shown = useRef(false);
  const tipId = useId();
  const [at, setAt] = useState<Day | null>(null);
  const [morph, setMorph] = useState("words");
  const [trigger, setTrigger] = useState("hover");

  /*
   * The line the chip is showing. On the way out it keeps the last one
   * rather than being emptied: asked for "" the morph animates every letter
   * away, so the chip shrinks to its padding and fades as a nib with a
   * sliver of box behind it. The chip is one thing leaving, so it keeps its
   * words and its width and only its opacity goes.
   */
  const held = useRef("");
  const line = at ? lineFor(WEEKS, at.week, at.day) : held.current;
  useEffect(() => {
    if (at) held.current = line;
  }, [at, line]);

  /* The panel can change how the chip is asked for and how its line
     changes; nothing else does. */
  useEffect(() => {
    const read = () => {
      setMorph(morphFromPage());
      setTrigger(triggerFromPage());
    };
    read();
    window.addEventListener(HEAT_RETUNE, read);
    return () => window.removeEventListener(HEAT_RETUNE, read);
  }, []);

  /*
   * The lens (components/home/useHeatLens). It moves the days under the
   * pointer about; the tooltip has to follow the day it is pointing at, so
   * each frame it is told where that day has got to and shifts by the same
   * amount. Two more variables rather than a second source of truth: the
   * tooltip's own place is still worked out from the grid at rest, below.
   */
  const { target } = useHeatLens({
    wrap,
    grid,
    weeks: WEEKS,
    onFrame: (lens: LensAt | null) => {
      const bubble = tip.current;
      if (!bubble) return;
      if (!lens) {
        bubble.style.removeProperty("--tip-lift");
        bubble.style.removeProperty("--tip-shift");
        return;
      }
      /* The nib sits on the day's top edge, and the day grows about its
         centre: half of what it has grown is above where it was. */
      bubble.style.setProperty("--tip-lift", `${(lens.dy - lens.delta / 2).toFixed(2)}px`);
      bubble.style.setProperty("--tip-shift", `${lens.dx.toFixed(2)}px`);
    },
  });

  /* Put the tooltip on the day: its nib on the middle of the day's top edge
     (as the day stands once it has stepped forward), its body centred on that
     unless an end of the graph is in the way. */
  /*
   * Where the chip goes. Called when the day changes and again when the
   * morph has settled: the chip is as wide as its line, and the new line's
   * width does not exist yet at the moment the day changes -- so the first
   * call places it for the width it had, and the second for the width it
   * has. Without the second the chip trails its own text by a word.
   */
  const place = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const box = wrap.current;
    const bubble = tip.current;
    if (!box || !bubble) return;
    if (!at) {
      shown.current = false;
      place.current = () => {};
      return;
    }
    const sheet = grid.current;
    const column = sheet?.children[at.week] as HTMLElement | undefined;
    if (!sheet || !column) return;
    const outer = box.getBoundingClientRect();
    const inner = sheet.getBoundingClientRect();
    /*
     * Where the day rests, not where it is. With the lens running the day has
     * been moved and grown, and measuring it there would put that movement
     * into the tooltip's own place -- which the lens then adds again through
     * --tip-shift and --tip-lift, so the tooltip would travel twice as far as
     * the day it is pointing at. The resting grid is arithmetic: a column's
     * width is the day's size, and the gap is the step between two columns.
     */
    const size = column.getBoundingClientRect().width;
    const next = sheet.children[at.week + 1] as HTMLElement | undefined;
    const prev = sheet.children[at.week - 1] as HTMLElement | undefined;
    const col = column.getBoundingClientRect();
    const gap = next
      ? next.getBoundingClientRect().left - col.right
      : prev
        ? col.left - prev.getBoundingClientRect().right
        : size * 0.1;
    const pitch = size + gap;
    const middle = inner.left - outer.left + gap / 2 + at.week * pitch + size / 2;
    /* Its top edge at the size it is drawn at: the lens owns that size while
       it is running, and the step forward owns it otherwise. */
    const scale = box.hasAttribute("data-lens") ? 1 : ACTIVE_SCALE;
    const centre = inner.top - outer.top + gap / 2 + at.day * pitch + size / 2;
    const top = centre - (size * scale) / 2;
    /*
     * The chip is centred on its day by transform, not by a left edge worked
     * out from its width -- so when the line changes length the chip stays
     * centred through every frame of it, instead of being placed for the
     * width it had and corrected to the width it got. That correction was
     * the jump.
     *
     * Width is still needed for one thing: at the ends of the graph the chip
     * would hang off, so it is pushed back in. That push is zero except
     * within half a chip of either end, which is the only place anything is
     * measured at all.
     */
    const width = bubble.offsetWidth;
    const half = width / 2;
    const clamp =
      Math.max(-OVERHANG + half, Math.min(middle, outer.width + OVERHANG - half)) - middle;
    /* Slide only from one day to the next; a tooltip that was hidden has no
       business travelling in from wherever it last was. */
    bubble.toggleAttribute("data-sliding", shown.current);
    bubble.style.setProperty("--tip-mid", `${middle}px`);
    bubble.style.setProperty("--tip-y", `${top}px`);
    bubble.style.setProperty("--tip-clamp", `${clamp}px`);
    shown.current = true;

    /* The push-in again once the line has settled, since it is the one part
       of this that depends on how wide the chip ended up. In the middle of
       the graph both are zero and nothing moves. */
    place.current = () => {
      const w = bubble.offsetWidth / 2;
      const c = Math.max(-OVERHANG + w, Math.min(middle, outer.width + OVERHANG - w)) - middle;
      bubble.style.setProperty("--tip-clamp", `${c}px`);
    };
  }, [at]);

  /*
   * Which day the pointer is on, worked out from where the grid rests rather
   * than from what is under the cursor. Once the lens is running the days
   * have moved, and asking the document what is under the pointer makes the
   * tooltip flicker between neighbours as they slide past it. The resting
   * grid is a plain division.
   */
  const dayAt = (event: PointerEvent): Day | null => {
    const sheet = grid.current;
    if (!sheet) return null;
    const outer = sheet.getBoundingClientRect();
    const column = sheet.children[0] as HTMLElement | undefined;
    const next = sheet.children[1] as HTMLElement | undefined;
    if (!column) return null;
    const col = column.getBoundingClientRect();
    const cell = col.width;
    const gap = next ? next.getBoundingClientRect().left - col.right : cell * 0.1;
    const pitch = cell + gap;
    const week = Math.floor((event.clientX - outer.left + gap / 2) / pitch);
    const day = Math.floor((event.clientY - outer.top + gap / 2) / pitch);
    if (week < 0 || week >= WEEKS.length) return null;
    if (day < 0 || day >= WEEKS[week].length) return null;
    return { week, day };
  };

  const point = (event: PointerEvent) => {
    /* Between two days there is a gap; hold the last day rather than blink. */
    const next = dayAt(event);
    if (!next) return;
    target.current = next;
    if (next.week !== at?.week || next.day !== at?.day) setAt(next);
  };

  /* Asked for by clicking: the same day again puts the chip away, which is
     the only way to dismiss it when it does not follow the pointer. */
  const tap = (event: PointerEvent) => {
    const next = dayAt(event);
    if (!next) return;
    if (next.week === at?.week && next.day === at?.day) {
      target.current = null;
      setAt(null);
      return;
    }
    target.current = next;
    setAt(next);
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
    target.current = { week, day };
    setAt({ week, day });
  };

  return (
    <div
      ref={wrap}
      className="heat-map-wrap"
      role="group"
      aria-label="A year of activity. Each day has something to say for itself."
      onPointerLeave={(event) => {
        /* Clicked for, the chip stays until it is clicked away or the graph
           loses focus; it is not following the pointer out. */
        if (event.pointerType === "mouse" && trigger === "hover") {
          target.current = null;
          setAt(null);
        }
      }}
    >
      <div
        ref={grid}
        className="heat-map"
        tabIndex={0}
        aria-describedby={tipId}
        onPointerMove={trigger === "hover" ? point : undefined}
        onPointerDown={trigger === "hover" ? point : tap}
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
        {/*
          * The line changes as the pointer walks the grid, and it changes
          * from one sentence to a different one rather than from a word to
          * its neighbour -- so it is morphed by word, not by letter: the
          * words two lines share slide to their new places and the rest
          * fade where they stand. Letter by letter on two unrelated
          * sentences is a scramble, which reads as an effect; by word it
          * reads as the line being rewritten.
          *
          * The spring rather than a duration: the tooltip is already
          * sliding from day to day under it, and a spring settles with that
          * instead of against it.
          */}
        {morph === "off" ? (
          <span className="site-caption heat-tip__body">
            {line}
          </span>
        ) : (
          <TextMorph
            as="span"
            className="site-caption heat-tip__body"
            key={morph}
            plugins={MORPH_SETS[morph]}
            ease={MORPH_EASE}
            onAnimationComplete={() => place.current()}
          >
            {line}
          </TextMorph>
        )}
        <span className="heat-tip__nib" aria-hidden="true" />
      </div>
    </div>
  );
}
