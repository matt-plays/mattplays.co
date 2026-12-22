"use client";

import { useEffect, useRef, useState } from "react";
import { ms } from "@/components/cssTime";

/* What it says when it has not been told. The same four words at every
   turn read as a label printed on the page; four of them, in no order,
   read as somebody answering. */
const PHRASES = ["workin’ on it", "coming soon", "on its way", "almost ready"];

/* The last one said, so that the next one is not it: the same words twice
   running is the one draw that gives the game away. */
let said = Math.floor(Math.random() * PHRASES.length);

function somethingElse() {
  said = (said + 1 + Math.floor(Math.random() * (PHRASES.length - 1))) % PHRASES.length;
  return PHRASES[said];
}

/*
 * The sign, and the string it hangs on.
 *
 *   drop    how far under the pointer the tag hangs. The pointer itself is
 *           what it turns about, so this is the length of the string
 *   margin  how near the window's edge it may come
 *   lag     how far the pointer leaves it behind: degrees for every pixel
 *           the pointer covers in a frame
 *   most    and the furthest it may be left behind
 *   pull    how hard it is drawn back to hanging straight
 *   keep    how much of a swing is left after a frame; the rest is the air
 *   still   the swing under which it is taken to have settled
 */
const SWING = {
  drop: 42,
  margin: 8,
  lag: 1.6,
  most: 30,
  pull: 0.032,
  keep: 0.915,
  still: 0.04,
};

/*
 * THE ONE TAG
 *
 * There is a single tag for the whole page, and everything below is it: the
 * element, where the pointer is, the swing it is in, and which hovered thing
 * currently has it. Each HoverTag only says "it is mine now, and the pointer
 * is here" or "it is not mine any more".
 *
 * This is the whole reason the page cannot show two. Blog and Shop sit
 * beside each other in the nav and again in the footer, and the two feature
 * pieces share an edge; with a tag apiece, crossing from one to the next
 * put one tag fading out next to another fading in, each at a different
 * point in its own swing, which reads as two tags and not as one moving.
 * Now crossing over changes nothing but the words -- and not even those,
 * unless the new one asks for different ones, since the tag is already up
 * and saying something.
 */

/** The element, once something has drawn it. */
let sign: HTMLSpanElement | null = null;

/** Which HoverTag has it, if any. */
let owner: object | null = null;

/** What is drawn: the component's state, kept here so the plain functions
    below can read it without being inside React. */
let shown = { up: false, says: PHRASES[1] };
let tell: ((next: typeof shown) => void) | null = null;

/* Where the pointer is, where it was when the swing was last worked out,
   and the swing itself: how far over it is and how fast that is changing.
   None of this is state -- the page is not drawn again for any of it. */
const at = { x: 0, y: 0 };
const was = { x: 0, y: 0 };
const spring = { angle: 0, speed: 0 };
let frame = 0;
let heard = false;
let letGo: ReturnType<typeof setTimeout> | undefined;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function draw(next: Partial<typeof shown>) {
  shown = { ...shown, ...next };
  tell?.(shown);
}

/* Centred on the pointer and hanging under it, pulled back in if that
   would put it off either edge of the window. */
function place() {
  if (!sign) return;
  const room = window.innerWidth - sign.offsetWidth - SWING.margin;
  const x = Math.max(SWING.margin, Math.min(at.x - sign.offsetWidth / 2, room));
  sign.style.setProperty("--tag-drop", `${SWING.drop}px`);
  sign.style.setProperty("--tag-x", `${Math.round(x)}px`);
  sign.style.setProperty("--tag-y", `${Math.round(at.y + SWING.drop)}px`);
  sign.style.setProperty("--tag-angle", `${spring.angle.toFixed(2)}deg`);
}

function step() {
  const moved = at.x - was.x;
  was.x = at.x;
  was.y = at.y;

  /* Where the pointer's own speed leaves it, and the pull back to straight.
     It swings past that and comes back because the speed it picks up on the
     way is not spent at the bottom. */
  const want = Math.max(-SWING.most, Math.min(SWING.most, -moved * SWING.lag));
  spring.speed = (spring.speed + (want - spring.angle) * SWING.pull) * SWING.keep;
  spring.angle += spring.speed;
  place();

  const settled =
    moved === 0 && Math.abs(spring.speed) < SWING.still && Math.abs(spring.angle) < SWING.still;
  if (settled) {
    spring.angle = 0;
    spring.speed = 0;
    place();
    frame = 0;
    return;
  }
  frame = requestAnimationFrame(step);
}

/** The pointer has moved, wherever that was read from. */
function point(x: number, y: number) {
  at.x = x;
  at.y = y;

  /* Asked for less motion: it hangs straight and simply goes where the
     pointer goes. */
  if (calm()) {
    was.x = x;
    was.y = y;
    place();
    return;
  }
  if (!frame) frame = requestAnimationFrame(step);
}

function hear(event: PointerEvent) {
  if (event.pointerType !== "mouse") return;
  point(event.clientX, event.clientY);
}

/* Up, or fading: either way the pointer is somewhere on the page and the
   tag is hanging from it. The listener goes on the window because once the
   pointer has left the thing it was over, that thing will not hear it. */
function listen() {
  if (heard) return;
  heard = true;
  window.addEventListener("pointermove", hear, { passive: true });
}

function release() {
  if (!heard) return;
  heard = false;
  window.removeEventListener("pointermove", hear);
  cancelAnimationFrame(frame);
  frame = 0;
}

/**
 * `who` is now under the pointer. Taking the tag from somebody else is not
 * a new tag: it stays where it is, in the swing it is in, saying what it
 * was saying. Only an owner that asks for words of its own changes them.
 */
export function raise(who: object, label: string | undefined, x: number, y: number) {
  if (owner !== who) {
    owner = who;
    clearTimeout(letGo);
    /* `heard` is the test for whether this is the same tag carrying on:
       it is true from the moment the tag comes up until it has faded and
       been let go of. A tag that never went away keeps its words, so
       crossing a row of these is one tag moving and nothing else. One
       coming up from nothing says something new. */
    draw({ up: true, says: label ?? (heard ? shown.says : somethingElse()) });
    listen();
  }
  point(x, y);
}

/**
 * The pointer has left `who`. If somebody else has taken the tag in the
 * meantime this is simply the old owner catching up, and nothing happens.
 *
 * Otherwise the tag goes: it keeps hanging from the pointer, and swinging
 * with it, until it has faded (styles/components.css), and is let go of
 * only then. How long that is is the stylesheet's to say.
 */
export function drop(who: object) {
  if (owner !== who) return;
  owner = null;
  draw({ up: false });
  clearTimeout(letGo);
  const style = sign && getComputedStyle(sign);
  const gone = style
    ? ms(style.getPropertyValue("--tag-hold")) + ms(style.getPropertyValue("--tag-gone"))
    : 0;
  letGo = setTimeout(release, gone + 60);
}

/**
 * CursorTag -- the page's one hover tag, drawn once by the site chrome.
 *
 * It hangs rather than sits: centred under the pointer, on a short string,
 * turning about the pointer itself like the sign in a shop door. The
 * pointer leaving it behind is the whole of the motion -- move and it
 * trails, flick and it swings past itself and rings back down to straight,
 * which is a spring with the air taken out of it a frame at a time. None of
 * that is a transition: it is worked out every frame while there is
 * something to work out, and the loop stops the moment it has settled.
 *
 * What raises it is components/HoverTag, which wraps the thing that has
 * nothing to open yet.
 *
 * Pointer only, and only a mouse: there is nothing to follow on a touch
 * screen, and the tag is hidden from anything reading the page aloud, so
 * what HoverTag wraps has to say the same thing in its own name.
 */
export default function CursorTag() {
  const ref = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState(shown);

  useEffect(() => {
    sign = ref.current;
    tell = setState;
    setState(shown);
    return () => {
      tell = null;
      sign = null;
      owner = null;
      clearTimeout(letGo);
      release();
    };
  }, []);

  return (
    <span
      ref={ref}
      className="site-caption work-tag cursor-tag cursor-tag--hangs"
      data-on={state.up ? "" : undefined}
      aria-hidden="true"
    >
      {state.says}
    </span>
  );
}
