"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";

export interface HoverTagProps {
  label?: string;
  children: ReactNode;
}

/* Where the tag sits from the pointer, and how near the window's edge it may
   come: the same as the tag over the home page's logos. */
const TAG = { right: 14, down: 18, margin: 8 };

/**
 * HoverTag -- a small label that follows the pointer while it is over what
 * this wraps. It is the cursor tag the home page's logo row uses (a Tag in
 * Site/Label/Mono, just down and to the right of the pointer), here saying
 * that something is on its way.
 *
 * Pointer only, and only a mouse: there is nothing to follow on a touch
 * screen, and the tag is hidden from anything reading the page aloud, so
 * what it wraps has to say the same thing in its own name.
 */
export default function HoverTag({ label = "Coming soon", children }: HoverTagProps) {
  const tag = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(false);

  const follow = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    if (!on) setOn(true);
    const el = tag.current;
    if (!el) return;
    /* Beside the pointer, and pulled back in if that would put it off the
       right-hand edge of the window. */
    const x = Math.min(event.clientX + TAG.right, window.innerWidth - el.offsetWidth - TAG.margin);
    el.style.setProperty("--tag-x", `${x}px`);
    el.style.setProperty("--tag-y", `${event.clientY + TAG.down}px`);
  };

  return (
    <span style={{ display: "contents" }} onPointerMove={follow} onPointerLeave={() => setOn(false)}>
      {children}
      <span
        ref={tag}
        className="site-label work-tag cursor-tag"
        data-on={on ? "" : undefined}
        aria-hidden="true"
      >
        {label}
      </span>
    </span>
  );
}
