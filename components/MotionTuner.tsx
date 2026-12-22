"use client";

import { useEffect, useRef, useState } from "react";
import { HERO_GRID_REPLAY } from "@/components/home/HeroGrid";
import { RING_REPLAY } from "@/components/home/RingCta";
import { HEAT_RETUNE } from "@/components/home/useHeatLens";
import { LINE_REVEAL_REPLAY } from "@/components/LineReveal";
import { NAV_REPLAY } from "@/components/Nav";
import { WIPE_REPLAY } from "@/components/WipeGroup";

/**
 * A panel for trying motion values on the page itself. It is a tool, not
 * part of the site: it shows only when the address has ?tune in it.
 *
 * One tab for each piece of motion that is tuned this way:
 *
 *   Lines   the line-by-line reveal of the headline, the quote and the
 *           pre-footer line (components/LineReveal)
 *   Grid    the hero's column grid, which shows while a piece is dragged
 *           (components/home/HeroGrid). Replay shows it and puts it away.
 *   Wipe    the colour wipe the feature rows' pictures arrive by
 *           (components/WipeGroup)
 *   Ring    how the pre-footer's ring of images comes in: where from, how
 *           fast, in what order, and when it starts (components/home/RingCta)
 *   Hero    when the hero's two lines of type start as the page opens, and
 *           the held state a piece wears while it is dragged
 *           (components/HomeHero, styles/home.css)
 *   Nav     the nav's menu coming down and its contents arriving, and the
 *           bar drawing in to a pill (components/Nav). Replay opens the menu
 *           and closes it again; the pill plays when the page is scrolled.
 *
 * Each has presets to start from, a slider for every dial, and Replay.
 * Whatever is set is written to the page as the custom properties the motion
 * reads, so it plays with them at once; nothing is saved. "Copy values" puts
 * the current tab's set on the clipboard as CSS, ready to paste over the
 * defaults in the stylesheet.
 *
 * The first preset in each tab ("Current") is those defaults. Change one and
 * change the other.
 */

type Value = number | string;
type Values = Record<string, Value>;

/** A number on a slider, written to one property with a unit. */
interface Dial {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  css: string;
}

/** One of a few named options, each of which sets one or more properties. */
interface Choice {
  key: string;
  label: string;
  options: Record<string, Record<string, string>>;
}

interface Preset {
  name: string;
  note: string;
  values: Values;
}

interface Group {
  id: string;
  tab: string;
  /** The window events that play it again. */
  replay: string[];
  dials: Dial[];
  choices: Choice[];
  presets: Preset[];
}

const LINE_EASES = {
  "out expo": { "--lr-ease": "cubic-bezier(0.16, 1, 0.3, 1)" },
  "out quart": { "--lr-ease": "cubic-bezier(0.25, 1, 0.5, 1)" },
  "out back": { "--lr-ease": "cubic-bezier(0.34, 1.56, 0.64, 1)" },
  "in out": { "--lr-ease": "cubic-bezier(0.65, 0, 0.35, 1)" },
};

const GRID_EASES = {
  "in out": { "--grid-ease": "cubic-bezier(0.65, 0, 0.35, 1)" },
  "out expo": { "--grid-ease": "cubic-bezier(0.16, 1, 0.3, 1)" },
  "out quart": { "--grid-ease": "cubic-bezier(0.25, 1, 0.5, 1)" },
  linear: { "--grid-ease": "linear" },
};

const GROUPS: Group[] = [
  {
    id: "lines",
    tab: "Lines",
    replay: [LINE_REVEAL_REPLAY],
    dials: [
      { key: "rise", label: "Rise", unit: "em", min: 0, max: 2, step: 0.05, css: "--lr-rise" },
      { key: "tilt", label: "Tilt", unit: "deg", min: -20, max: 30, step: 1, css: "--lr-tilt" },
      { key: "sweep", label: "Sweep", unit: "ms", min: 0, max: 1500, step: 10, css: "--lr-sweep" },
      { key: "duration", label: "Rise time", unit: "ms", min: 100, max: 2000, step: 10, css: "--lr-duration" },
      { key: "fade", label: "Fade", unit: "ms", min: 0, max: 1500, step: 10, css: "--lr-fade" },
      { key: "lineGap", label: "Line gap", unit: "ms", min: 0, max: 1200, step: 10, css: "--lr-line-gap" },
    ],
    choices: [
      { key: "ease", label: "Ease", options: LINE_EASES },
      { key: "mask", label: "Mask", options: { off: { "--lr-mask": "0" }, on: { "--lr-mask": "1" } } },
    ],
    presets: [
      {
        name: "Current",
        note: "What the site plays. A slight curve and a long, slow settle.",
        values: { rise: 0.25, tilt: 4, sweep: 200, duration: 1400, fade: 640, lineGap: 120, mask: "off", ease: "out expo" },
      },
      {
        name: "Arc",
        note: "A clear curve that levels out quickly.",
        values: { rise: 0.55, tilt: 6, sweep: 420, duration: 900, fade: 500, lineGap: 220, mask: "off", ease: "out expo" },
      },
      {
        name: "Swell",
        note: "Slow and soft: a shallow curve and a long fade.",
        values: { rise: 0.3, tilt: 0, sweep: 700, duration: 1200, fade: 800, lineGap: 350, mask: "off", ease: "out quart" },
      },
      {
        name: "Whip",
        note: "Fast, a long way, and past its place before it settles.",
        values: { rise: 1, tilt: 14, sweep: 260, duration: 750, fade: 250, lineGap: 140, mask: "off", ease: "out back" },
      },
      {
        name: "Curtain",
        note: "No fade. Each letter comes up from behind the baseline.",
        values: { rise: 1.15, tilt: 0, sweep: 380, duration: 850, fade: 0, lineGap: 200, mask: "on", ease: "out expo" },
      },
      {
        name: "Hinge",
        note: "From behind the baseline, swinging up as it comes.",
        values: { rise: 0.9, tilt: 18, sweep: 520, duration: 1000, fade: 200, lineGap: 260, mask: "on", ease: "out quart" },
      },
      {
        name: "Tide",
        note: "Barely rises. A long sweep fills each line from the left.",
        values: { rise: 0.2, tilt: 0, sweep: 1100, duration: 700, fade: 600, lineGap: 500, mask: "off", ease: "out quart" },
      },
    ],
  },
  {
    id: "grid",
    tab: "Grid",
    replay: [HERO_GRID_REPLAY],
    dials: [
      { key: "draw", label: "Draw", unit: "ms", min: 50, max: 1500, step: 10, css: "--grid-draw" },
      { key: "spread", label: "Spread", unit: "ms", min: 0, max: 1500, step: 10, css: "--grid-spread" },
      { key: "linger", label: "Linger", unit: "ms", min: 0, max: 3000, step: 50, css: "--grid-linger" },
      { key: "out", label: "Fade", unit: "ms", min: 50, max: 2000, step: 10, css: "--grid-out" },
    ],
    choices: [{ key: "ease", label: "Ease", options: GRID_EASES }],
    presets: [
      {
        name: "Current",
        note: "What the site plays. Quick, spreading out from the piece that was picked up.",
        values: { draw: 350, spread: 220, linger: 500, out: 500, ease: "out expo" },
      },
      {
        name: "Drop",
        note: "Every line at once, drawn down slowly.",
        values: { draw: 900, spread: 0, linger: 600, out: 700, ease: "out expo" },
      },
      {
        name: "Ripple",
        note: "A slow spread: the grid opens outwards from the piece, a column at a time.",
        values: { draw: 450, spread: 900, linger: 700, out: 600, ease: "out quart" },
      },
      {
        name: "Snap",
        note: "There at once, gone at once.",
        values: { draw: 120, spread: 0, linger: 150, out: 200, ease: "linear" },
      },
    ],
  },
  {
    id: "wipe",
    tab: "Wipe",
    replay: [WIPE_REPLAY],
    dials: [
      { key: "in", label: "In", unit: "ms", min: 100, max: 2500, step: 10, css: "--wipe-in" },
      { key: "hold", label: "Hold", unit: "ms", min: 0, max: 1500, step: 10, css: "--wipe-hold" },
      { key: "out", label: "Out", unit: "ms", min: 100, max: 3000, step: 10, css: "--wipe-out" },
      { key: "stagger", label: "Stagger", unit: "ms", min: 0, max: 2000, step: 10, css: "--wipe-stagger" },
    ],
    choices: [
      {
        key: "ease",
        label: "Ease",
        options: {
          "in out": { "--wipe-ease": "cubic-bezier(0.65, 0, 0.35, 1)" },
          "out expo": { "--wipe-ease": "cubic-bezier(0.16, 1, 0.3, 1)" },
          "out quart": { "--wipe-ease": "cubic-bezier(0.25, 1, 0.5, 1)" },
          linear: { "--wipe-ease": "linear" },
        },
      },
    ],
    presets: [
      {
        name: "Current",
        note: "What the site plays. The colour comes down, barely stops, and follows itself out.",
        values: { in: 550, hold: 80, out: 900, stagger: 350, ease: "in out" },
      },
      {
        name: "Beat",
        note: "The colour stands a moment as a full block before the picture is let out.",
        values: { in: 600, hold: 450, out: 900, stagger: 500, ease: "in out" },
      },
      {
        name: "Sweep",
        note: "Quick down, slow off: the picture is uncovered at leisure.",
        values: { in: 350, hold: 0, out: 1400, stagger: 250, ease: "out expo" },
      },
      {
        name: "Together",
        note: "Both pictures of a pair at the same moment.",
        values: { in: 550, hold: 80, out: 900, stagger: 0, ease: "in out" },
      },
    ],
  },
  {
    id: "ring",
    tab: "Ring",
    replay: [RING_REPLAY],
    dials: [
      { key: "entry", label: "Entry", unit: "deg", min: -180, max: 180, step: 1, css: "--ring-entry" },
      { key: "reach", label: "Reach", unit: "", min: 0, max: 3, step: 0.1, css: "--ring-reach" },
      { key: "fly", label: "Fly", unit: "ms", min: 100, max: 3000, step: 50, css: "--ring-fly" },
      { key: "lap", label: "Lap", unit: "ms", min: 0, max: 5000, step: 50, css: "--ring-lap" },
      { key: "lead", label: "Lead", unit: "ms", min: 0, max: 4000, step: 50, css: "--ring-lead" },
      { key: "start", label: "Start line", unit: "", min: 0.3, max: 1, step: 0.05, css: "--ring-start" },
      { key: "after", label: "After stats", unit: "ms", min: 0, max: 4000, step: 50, css: "--ring-after" },
    ],
    choices: [
      {
        key: "order",
        label: "Order",
        options: {
          "nearest first": { "--ring-order": "0" },
          "furthest first": { "--ring-order": "1" },
        },
      },
      {
        key: "ease",
        label: "Ease",
        options: {
          settle: { "--ring-ease": "cubic-bezier(0.3, 0.7, 0.2, 1)" },
          "out expo": { "--ring-ease": "cubic-bezier(0.16, 1, 0.3, 1)" },
          "in out": { "--ring-ease": "cubic-bezier(0.65, 0, 0.35, 1)" },
          linear: { "--ring-ease": "linear" },
        },
      },
    ],
    presets: [
      {
        name: "Current",
        note: "What the site plays. In from the right as the last number lands, filling clockwise.",
        values: { entry: -12, reach: 1.3, fly: 900, lap: 1500, lead: 700, start: 1, after: 1500, order: "nearest first", ease: "settle" },
      },
      {
        name: "Pour",
        note: "How it was: from up and to the right, the furthest first, all landing together.",
        values: { entry: -32, reach: 1.3, fly: 1100, lap: 2200, lead: 900, start: 0.8, after: 0, order: "furthest first", ease: "settle" },
      },
      {
        name: "Quick",
        note: "The same way round, in half the time.",
        values: { entry: -12, reach: 1, fly: 500, lap: 800, lead: 350, start: 1, after: 1200, order: "nearest first", ease: "out expo" },
      },
      {
        name: "Unroll",
        note: "One at a time, slowly: the ring is laid out round the frame.",
        values: { entry: -12, reach: 0.6, fly: 900, lap: 1200, lead: 2600, start: 1, after: 1500, order: "nearest first", ease: "settle" },
      },
      {
        name: "Overhead",
        note: "In from the top, straight under the numbers.",
        values: { entry: -90, reach: 1.3, fly: 900, lap: 1500, lead: 700, start: 1, after: 1500, order: "nearest first", ease: "settle" },
      },
    ],
  },
  {
    id: "dots",
    tab: "Dots",
    replay: [LINE_REVEAL_REPLAY],
    dials: [
      { key: "lead", label: "Lead", unit: "ms", min: 0, max: 600, step: 10, css: "--lr-dot-lead" },
      { key: "step", label: "Tile held", unit: "ms", min: 20, max: 200, step: 5, css: "--lr-dot-step" },
      { key: "out", label: "Dissolve", unit: "ms", min: 0, max: 1200, step: 20, css: "--lr-dot-out" },
      { key: "strength", label: "Strength", unit: "", min: 0, max: 1, step: 0.05, css: "--lr-dot-strength" },
    ],
    choices: [
      {
        key: "tone",
        label: "Tone",
        options: {
          clay: { "--lr-dot-ink": "light-dark(var(--neutral-clay-400), var(--alpha-clay-500))" },
          "deep clay": { "--lr-dot-ink": "light-dark(var(--neutral-clay-600), var(--alpha-clay-600))" },
          "pale clay": { "--lr-dot-ink": "light-dark(var(--neutral-clay-300), var(--alpha-clay-400))" },
          ink: { "--lr-dot-ink": "currentColor" },
        },
      },
    ],
    presets: [
      {
        name: "Current",
        note: "What the site plays. Clay dots a beat ahead of each letter in the hero.",
        values: { lead: 160, step: 60, out: 360, strength: 1, tone: "clay" },
      },
      {
        name: "Whisper",
        note: "Paler and quicker: more felt than seen.",
        values: { lead: 100, step: 45, out: 240, strength: 0.7, tone: "pale clay" },
      },
      {
        name: "Loader",
        note: "Closer to the stats: the dots stand longer, in ink.",
        values: { lead: 280, step: 80, out: 200, strength: 1, tone: "ink" },
      },
      {
        name: "Off",
        note: "No dots. The type as it was.",
        values: { lead: 0, step: 60, out: 0, strength: 0, tone: "clay" },
      },
    ],
  },
  {
    id: "hero",
    tab: "Hero",
    replay: [LINE_REVEAL_REPLAY],
    dials: [
      { key: "headline", label: "Headline at", unit: "ms", min: 0, max: 3000, step: 50, css: "--hero-headline-delay" },
      { key: "tagline", label: "Tagline at", unit: "ms", min: 0, max: 5000, step: 50, css: "--hero-tagline-delay" },
      { key: "strength", label: "Held wash", unit: "%", min: 0, max: 60, step: 1, css: "--halo-strength" },
      { key: "haloOut", label: "Held fade", unit: "ms", min: 100, max: 2500, step: 50, css: "--halo-out" },
    ],
    choices: [],
    presets: [
      {
        name: "Current",
        note: "What the site plays. The headline, and the tagline half a second behind it.",
        values: { headline: 200, tagline: 700, strength: 24, haloOut: 700 },
      },
      {
        name: "Together",
        note: "Both lines of type at the same moment.",
        values: { headline: 200, tagline: 200, strength: 24, haloOut: 700 },
      },
      {
        name: "Afterthought",
        note: "The headline lands; then, after a pause, the tagline.",
        values: { headline: 200, tagline: 1800, strength: 24, haloOut: 700 },
      },
    ],
  },
  {
    id: "nav",
    tab: "Nav",
    replay: [NAV_REPLAY],
    dials: [
      { key: "open", label: "Menu down", unit: "ms", min: 0, max: 2000, step: 10, css: "--nav-open" },
      { key: "close", label: "Menu up", unit: "ms", min: 0, max: 2000, step: 10, css: "--nav-close" },
      { key: "lead", label: "Contents at", unit: "ms", min: 0, max: 1200, step: 10, css: "--nav-lead" },
      { key: "stagger", label: "Stagger", unit: "ms", min: 0, max: 300, step: 5, css: "--nav-stagger" },
      { key: "rise", label: "Rise", unit: "em", min: 0, max: 2, step: 0.05, css: "--nav-rise" },
      { key: "riseTime", label: "Rise time", unit: "ms", min: 0, max: 2000, step: 10, css: "--nav-rise-time" },
      { key: "fade", label: "Fade", unit: "ms", min: 0, max: 1500, step: 10, css: "--nav-fade" },
      { key: "icon", label: "Lines to cross", unit: "ms", min: 0, max: 1200, step: 10, css: "--nav-icon" },
      { key: "shift", label: "Bar to pill", unit: "ms", min: 0, max: 2000, step: 10, css: "--nav-shift" },
      { key: "drop", label: "Pill down", unit: "ms", min: 0, max: 2000, step: 10, css: "--nav-drop" },
      { key: "lift", label: "Pill up", unit: "ms", min: 0, max: 2000, step: 10, css: "--nav-lift" },
    ],
    choices: [
      {
        key: "ease",
        label: "Ease",
        options: {
          "out expo": { "--nav-ease": "cubic-bezier(0.16, 1, 0.3, 1)" },
          "out quart": { "--nav-ease": "cubic-bezier(0.25, 1, 0.5, 1)" },
          "in out": { "--nav-ease": "cubic-bezier(0.65, 0, 0.35, 1)" },
          "out back": { "--nav-ease": "cubic-bezier(0.34, 1.56, 0.64, 1)" },
        },
      },
    ],
    presets: [
      {
        name: "Current",
        note: "What the site plays. The surface comes down fast and settles; the contents follow close behind.",
        values: { open: 700, close: 450, lead: 160, stagger: 60, rise: 0.5, riseTime: 900, fade: 500, icon: 400, shift: 600, drop: 600, lift: 350, ease: "out expo" },
      },
      {
        name: "Quick",
        note: "Everything in half the time, nearly together.",
        values: { open: 380, close: 260, lead: 60, stagger: 30, rise: 0.3, riseTime: 500, fade: 280, icon: 240, shift: 360, drop: 360, lift: 220, ease: "out quart" },
      },
      {
        name: "Curtain",
        note: "A slow, even drop, and the contents wait for it to land.",
        values: { open: 1100, close: 700, lead: 620, stagger: 80, rise: 0.8, riseTime: 1100, fade: 600, icon: 600, shift: 800, drop: 800, lift: 500, ease: "in out" },
      },
      {
        name: "Cascade",
        note: "A long stagger: each piece of the menu clearly after the last.",
        values: { open: 700, close: 450, lead: 200, stagger: 160, rise: 1, riseTime: 1000, fade: 500, icon: 400, shift: 600, drop: 600, lift: 350, ease: "out expo" },
      },
    ],
  },
  {
    id: "graph",
    tab: "Graph",
    replay: [HEAT_RETUNE],
    /* Reach, approach: cell pitches. Swell: a multiple. Follow, come up, go
       away: rates, not times -- how much of what is left is closed each
       second, so about 3/rate seconds to arrive. 8 is a fifth of a second;
       30 is as near instant as the slider goes. */
    dials: [
      { key: "reachX", label: "Reach across", unit: "", min: 0.5, max: 12, step: 0.1, css: "--heat-reach-x" },
      { key: "reachY", label: "Reach down", unit: "", min: 0.5, max: 7, step: 0.1, css: "--heat-reach-y" },
      { key: "approach", label: "Approach", unit: "", min: 0, max: 12, step: 0.25, css: "--heat-approach" },
      { key: "swell", label: "Swell", unit: "", min: 1, max: 2.2, step: 0.05, css: "--heat-swell-scale" },
      { key: "follow", label: "Follow", unit: "", min: 4, max: 40, step: 1, css: "--heat-follow" },
      { key: "fadeIn", label: "Come up", unit: "", min: 2, max: 30, step: 1, css: "--heat-fade-in" },
      { key: "fadeOut", label: "Go away", unit: "", min: 2, max: 30, step: 1, css: "--heat-fade-out" },
      { key: "tipOut", label: "Tip fade out", unit: "ms", min: 60, max: 800, step: 20, css: "--tip-out" },
      /* The ripple's own four, read only when Motion is set to it. Speed,
         ring width (crest to crest) and reach (how far the rings get before
         they are gone) are cell pitches; rings is how many a drop sends.
         Swell, above, is how tall the first one stands. */
      { key: "rippleSpeed", label: "Ripple speed", unit: "", min: 2, max: 60, step: 1, css: "--heat-ripple-speed" },
      { key: "rippleWidth", label: "Ring width", unit: "", min: 1, max: 10, step: 0.25, css: "--heat-ripple-width" },
      { key: "rippleReach", label: "Ripple reach", unit: "", min: 3, max: 60, step: 1, css: "--heat-ripple-reach" },
      { key: "rippleRings", label: "Rings", unit: "", min: 1, max: 6, step: 1, css: "--heat-ripple-rings" },
    ],
    choices: [
      {
        key: "motion",
        label: "Motion",
        options: {
          lens: { "--heat-mode": "0" },
          "ripple in and out": { "--heat-mode": "1" },
        },
      },
      {
        key: "text",
        label: "Line below",
        options: {
          moves: { "--heat-text": "1" },
          still: { "--heat-text": "0" },
        },
      },
      {
        key: "tip",
        label: "Tooltip",
        options: {
          hover: { "--heat-tip-click": "0" },
          click: { "--heat-tip-click": "1" },
        },
      },
    ],
    presets: [
      {
        name: "Current",
        note: "What the site plays. No lens at all: the day under the pointer and nothing else.",
        values: { reachX: 0.5, reachY: 0.5, approach: 0, swell: 1, follow: 20, fadeIn: 14, fadeOut: 8, tipOut: 260, text: "still", tip: "hover", motion: "lens", rippleSpeed: 12, rippleWidth: 2.5, rippleReach: 14, rippleRings: 3 },
      },
      {
        name: "Lens",
        note: "What the site played until it was switched off. A wide, shallow lens that keeps up with the pointer, felt six cells out, and the line below held still.",
        values: { reachX: 10, reachY: 7, approach: 6, swell: 1.25, follow: 32, fadeIn: 10, fadeOut: 8, tipOut: 260, text: "still", tip: "hover", motion: "lens", rippleSpeed: 12, rippleWidth: 2.5, rippleReach: 14, rippleRings: 3 },
      },
      {
        name: "Ripple",
        note: "No lens. A drop where the pointer comes in and another where it leaves: a few rings spreading from that point and dying away, and nothing in between.",
        values: { reachX: 10, reachY: 7, approach: 6, swell: 1.6, follow: 32, fadeIn: 10, fadeOut: 8, tipOut: 260, text: "still", tip: "hover", motion: "ripple in and out", rippleSpeed: 12, rippleWidth: 2.5, rippleReach: 14, rippleRings: 3 },
      },
      {
        name: "Round",
        note: "The first cut: the same reach every way out, which lifts the whole graph and shoves the line down.",
        values: { reachX: 4.2, reachY: 4.2, approach: 3.5, swell: 1.45, follow: 20, fadeIn: 14, fadeOut: 8, tipOut: 260, text: "moves", tip: "hover", motion: "lens", rippleSpeed: 12, rippleWidth: 2.5, rippleReach: 14, rippleRings: 3 },
      },
      {
        name: "Held in",
        note: "A tight lens: a few days either side and almost nothing above or below.",
        values: { reachX: 2.6, reachY: 1.4, approach: 2, swell: 1.4, follow: 24, fadeIn: 18, fadeOut: 10, tipOut: 180, text: "still", tip: "hover", motion: "lens", rippleSpeed: 12, rippleWidth: 2.5, rippleReach: 14, rippleRings: 3 },
      },
      {
        name: "Slow swell",
        note: "Further out and softer, taking its time to come and go.",
        values: { reachX: 6.5, reachY: 2.6, approach: 6, swell: 1.3, follow: 11, fadeIn: 7, fadeOut: 4, tipOut: 420, text: "moves", tip: "hover", motion: "lens", rippleSpeed: 12, rippleWidth: 2.5, rippleReach: 14, rippleRings: 3 },
      },
      {
        name: "Tight",
        note: "How it was before: a small, strong lens that starts at the grid's edge and lifts the line below.",
        values: { reachX: 4.2, reachY: 2.2, approach: 0, swell: 1.45, follow: 20, fadeIn: 14, fadeOut: 8, tipOut: 180, text: "moves", tip: "hover", motion: "lens", rippleSpeed: 12, rippleWidth: 2.5, rippleReach: 14, rippleRings: 3 },
      },
    ],
  },
];

/** A group's values as the properties its motion reads. */
function toCss(group: Group, values: Values): [string, string][] {
  return [
    ...group.dials.map((dial): [string, string] => [dial.css, `${values[dial.key]}${dial.unit}`]),
    ...group.choices.flatMap((choice) => Object.entries(choice.options[String(values[choice.key])] ?? {})),
  ];
}

const play = (group: Group) => group.replay.forEach((name) => window.dispatchEvent(new Event(name)));

/* How long after the last change before the motion plays again by itself. */
const REPLAY_AFTER = 350;

export default function MotionTuner() {
  const [shown, setShown] = useState(false);
  const [tab, setTab] = useState(GROUPS[0].id);
  const [all, setAll] = useState<Record<string, Values>>(() =>
    Object.fromEntries(GROUPS.map((group) => [group.id, group.presets[0].values])),
  );
  const [copied, setCopied] = useState(false);
  /* The group whose values were last changed by hand, to be played again. */
  const touched = useRef<Group | null>(null);

  useEffect(() => {
    setShown(new URLSearchParams(window.location.search).has("tune"));
  }, []);

  /* Write the values to the page, and play what changed once it has settled. */
  useEffect(() => {
    if (!shown) return;
    const page = document.documentElement;
    GROUPS.forEach((group) =>
      toCss(group, all[group.id]).forEach(([name, value]) => page.style.setProperty(name, value)),
    );
    const changed = touched.current;
    touched.current = null;
    if (!changed) return;
    const again = window.setTimeout(() => play(changed), REPLAY_AFTER);
    return () => window.clearTimeout(again);
  }, [shown, all]);

  /* Leave the page as it was found. */
  useEffect(() => {
    if (!shown) return;
    return () =>
      GROUPS.forEach((group) =>
        toCss(group, group.presets[0].values).forEach(([name]) =>
          document.documentElement.style.removeProperty(name),
        ),
      );
  }, [shown]);

  if (!shown) return null;

  const group = GROUPS.find((g) => g.id === tab) ?? GROUPS[0];
  const values = all[group.id];
  const preset = group.presets.find((p) => JSON.stringify(p.values) === JSON.stringify(values));

  const change = (next: Values) => {
    touched.current = group;
    setCopied(false);
    setAll((current) => ({ ...current, [group.id]: { ...current[group.id], ...next } }));
  };

  const copy = async () => {
    const css = toCss(group, values)
      .map(([name, value]) => `  ${name}: ${value};`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(`:root {\n${css}\n}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <aside className="motion-tuner" aria-label="Motion tuner">
      <div className="motion-tuner__tabs" role="tablist">
        {GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={g === group}
            aria-pressed={g === group}
            onClick={() => {
              setTab(g.id);
              setCopied(false);
            }}
          >
            {g.tab}
          </button>
        ))}
      </div>

      <div className="motion-tuner__presets">
        {group.presets.map((p) => (
          <button key={p.name} type="button" aria-pressed={p === preset} onClick={() => change(p.values)}>
            {p.name}
          </button>
        ))}
      </div>

      <p className="motion-tuner__note">{preset ? preset.note : "Your own mix."}</p>

      {group.dials.map((dial) => (
        <label key={dial.key} className="motion-tuner__row">
          <span>{dial.label}</span>
          <input
            type="range"
            min={dial.min}
            max={dial.max}
            step={dial.step}
            value={Number(values[dial.key])}
            onChange={(event) => change({ [dial.key]: Number(event.target.value) })}
          />
          <output>
            {values[dial.key]}
            {dial.unit}
          </output>
        </label>
      ))}

      {group.choices.map((choice) => (
        <label key={choice.key} className="motion-tuner__row">
          <span>{choice.label}</span>
          <select value={String(values[choice.key])} onChange={(event) => change({ [choice.key]: event.target.value })}>
            {Object.keys(choice.options).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      ))}

      <div className="motion-tuner__actions">
        <button type="button" onClick={() => play(group)}>
          Replay
        </button>
        <button type="button" onClick={copy}>
          {copied ? "Copied" : "Copy values"}
        </button>
      </div>
    </aside>
  );
}
