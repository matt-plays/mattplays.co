"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ms } from "@/components/cssTime";

export interface HoverTagProps {
  /** Given, this is what it says, every time. Left out, it picks. */
  label?: string;
  children: ReactNode;
}

/* What it says when it has not been told. The same four words at every
   turn read as a label printed on the page; four of them, in no order,
   read as somebody answering. */
const PHRASES = ["workin’ on it", "coming soon", "on its way", "almost ready"];

/* The last one said anywhere on the page, so that the next one is not it:
   the same words twice running is the one draw that gives the game away. */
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

/* Every tag on the page. One coming up tells the rest to go quickly: a tag
   left hanging where the pointer used to be, in front of the one that is
   now under it, reads as a second tag rather than as one on its way out. */
const hanging = new Set<HTMLSpanElement>();

/**
 * HoverTag -- a small label that hangs from the pointer while it is over
 * what this wraps, saying that something is on its way.
 *
 * It hangs rather than sits: centred under the pointer, on a short string,
 * turning about the pointer itself like the sign in a shop door. The pointer
 * leaving it behind is the whole of the motion -- move and it trails, flick
 * and it swings past itself and rings back down to straight, which is a
 * spring with the air taken out of it a frame at a time. Nothing about it is
 * a transition: it is worked out every frame while there is something to
 * work out, and the loop stops the moment it has settled.
 *
 * When the pointer goes the tag does not stop with it. It goes on hanging
 * from the pointer, and swinging as the pointer moves, for as long as it
 * takes to fade (styles/components.css) -- so it is not a label dropped at
 * the place the pointer happened to leave, it is the same tag still on the
 * pointer, going quiet. For that stretch the pointer is followed from the
 * window rather than from what this wraps, since what it wraps is no longer
 * under it. Only another tag coming up cuts the stretch short.
 *
 * Pointer only, and only a mouse: there is nothing to follow on a touch
 * screen, and the tag is hidden from anything reading the page aloud, so
 * what it wraps has to say the same thing in its own name.
 */
export default function HoverTag({ label, children }: HoverTagProps) {
  const tag = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(false);
  /* Settled on when it comes up, not while it is up: the words are not
     going to change under the pointer. The first of them is never seen --
     it is what the page is sent with, and it is sent hidden. */
  const [says, setSays] = useState(label ?? PHRASES[1]);
  /* Up, or on its way out and still being followed. */
  const [live, setLive] = useState(false);

  /* Where the pointer is, where it was when the swing was last worked out,
     and the swing itself: how far over it is and how fast that is changing.
     All of it in refs -- the page is not drawn again for any of this. */
  const at = useRef({ x: 0, y: 0 });
  const was = useRef({ x: 0, y: 0 });
  const swing = useRef({ angle: 0, speed: 0 });
  const frame = useRef(0);

  /* Centred on the pointer and hanging under it, pulled back in if that
     would put it off either edge of the window. */
  const place = () => {
    const el = tag.current;
    if (!el) return;
    const room = window.innerWidth - el.offsetWidth - SWING.margin;
    const x = Math.max(SWING.margin, Math.min(at.current.x - el.offsetWidth / 2, room));
    el.style.setProperty("--tag-drop", `${SWING.drop}px`);
    el.style.setProperty("--tag-x", `${Math.round(x)}px`);
    el.style.setProperty("--tag-y", `${Math.round(at.current.y + SWING.drop)}px`);
    el.style.setProperty("--tag-angle", `${swing.current.angle.toFixed(2)}deg`);
  };

  const step = () => {
    const moved = at.current.x - was.current.x;
    was.current = { x: at.current.x, y: at.current.y };

    /* Where the pointer's own speed leaves it, and the pull back to
       straight. It swings past that and comes back because the speed it
       picks up on the way is not spent at the bottom. */
    const want = Math.max(-SWING.most, Math.min(SWING.most, -moved * SWING.lag));
    const s = swing.current;
    s.speed = (s.speed + (want - s.angle) * SWING.pull) * SWING.keep;
    s.angle += s.speed;
    place();

    const settled = moved === 0 && Math.abs(s.speed) < SWING.still && Math.abs(s.angle) < SWING.still;
    if (settled) {
      s.angle = 0;
      s.speed = 0;
      place();
      frame.current = 0;
      return;
    }
    frame.current = requestAnimationFrame(step);
  };

  /* The pointer has moved; wherever that was read from. */
  const goes = (x: number, y: number) => {
    at.current = { x, y };

    /* Asked for less motion: it hangs straight and simply goes where the
       pointer goes. */
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      was.current = { x, y };
      place();
      return;
    }
    if (!frame.current) frame.current = requestAnimationFrame(step);
  };

  const follow = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    if (!on) {
      setOn(true);
      setLive(true);
      if (!label) setSays(somethingElse());
      const mine = tag.current;
      mine?.removeAttribute("data-hurry");
      hanging.forEach((other) => other !== mine && other.setAttribute("data-hurry", ""));
    }
    goes(event.clientX, event.clientY);
  };

  /* Up, or fading: either way the pointer is somewhere on the page and this
     is hanging from it. The listener goes on the window because once the
     pointer has left what this wraps, nothing it wraps will hear it. */
  useEffect(() => {
    if (!live) return;
    const track = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      goes(event.clientX, event.clientY);
    };
    window.addEventListener("pointermove", track, { passive: true });
    return () => window.removeEventListener("pointermove", track);
    // goes only reads refs and the element.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  /* Gone, and faded: there is nothing left to follow it with. How long that
     takes is the stylesheet's to say -- read off the tag as it is leaving,
     so a tag told to hurry is let go of sooner. */
  useEffect(() => {
    if (on || !live) return;
    const el = tag.current;
    const style = el && getComputedStyle(el);
    const over = style ? ms(style.transitionDuration) + ms(style.transitionDelay) : 0;
    const timer = setTimeout(() => setLive(false), over + 60);
    return () => clearTimeout(timer);
  }, [on, live]);

  /* A swing left running when this goes is a frame asked for and never
     answered. */
  useEffect(() => {
    const mine = tag.current;
    if (mine) hanging.add(mine);
    return () => {
      cancelAnimationFrame(frame.current);
      if (mine) hanging.delete(mine);
    };
  }, []);

  return (
    <span
      className="hover-tag"
      style={{ display: "contents" }}
      onPointerMove={follow}
      onPointerLeave={() => setOn(false)}
    >
      {children}
      <span
        ref={tag}
        className="site-label work-tag cursor-tag cursor-tag--hangs"
        data-on={on ? "" : undefined}
        aria-hidden="true"
      >
        {says}
      </span>
    </span>
  );
}
