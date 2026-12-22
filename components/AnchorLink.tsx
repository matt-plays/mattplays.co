"use client";

import type { MouseEvent, ReactNode } from "react";

/**
 * A link to somewhere further down the same page.
 *
 * It is an ordinary anchor to an id, so it works with no script and can be
 * opened, copied and gone Back from like any other. With the script it
 * scrolls there rather than jumps -- unless the visitor has asked for less
 * motion -- and still writes the hash, so the place can be linked to.
 */
export interface AnchorLinkProps {
  /** The id of the element to go to, without the #. */
  to: string;
  className?: string;
  /** This is where the reader is now: said to assistive tech, and styleable. */
  current?: boolean;
  children: ReactNode;
}

export default function AnchorLink({ to, className, current, children }: AnchorLinkProps) {
  const go = (event: MouseEvent<HTMLAnchorElement>) => {
    /* A modified click is the visitor asking for something else: a new tab. */
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(to);
    if (!target) return;
    event.preventDefault();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    window.history.pushState(null, "", `#${to}`);
  };

  return (
    <a href={`#${to}`} className={className} aria-current={current ? "location" : undefined} onClick={go}>
      {children}
    </a>
  );
}
