"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { drop, raise } from "@/components/CursorTag";

export interface HoverTagProps {
  /** Given, this is what the tag says over this. Left out, it picks -- and
      keeps what it is already saying if it is already up. */
  label?: string;
  children: ReactNode;
}

/**
 * HoverTag -- marks something that has nothing to open yet, and raises the
 * page's hover tag over it (components/CursorTag): a name in the nav or the
 * footer whose page is not there, a piece of work with no case study.
 *
 * It draws nothing of its own. There is one tag on the page and this hands
 * it over, so two of them can never be on screen at once however close
 * together the things it wraps are -- crossing from one to the next is the
 * same tag, still hanging from the pointer, still in the same swing.
 *
 * The wrapper is display: contents, so what it wraps keeps its own place in
 * whatever lays it out. What it wraps also takes the pointer a link would
 * take (styles/components.css): the tag is doing the saying, and a second
 * thing saying it would be one too many.
 *
 * Pointer only, and only a mouse. The tag is hidden from anything reading
 * the page aloud, so what this wraps has to say the same thing in its own
 * name.
 */
export default function HoverTag({ label, children }: HoverTagProps) {
  /* This one's own identity, so the tag knows which of them has it. */
  const me = useRef({});

  return (
    <span
      className="hover-tag"
      style={{ display: "contents" }}
      onPointerMove={(event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        raise(me.current, label, event.clientX, event.clientY);
      }}
      onPointerLeave={() => drop(me.current)}
    >
      {children}
    </span>
  );
}
