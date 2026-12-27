"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * A group of pictures that arrive by a colour wipe (the feature rows).
 *
 * WIPE STORYBOARD -- for each picture in the group, in its turn
 *
 *   before   under the words there is nothing: the frame is empty
 *     0ms    a block of the project's colour comes down from the top of the
 *            frame until it fills it
 *   +in      the picture is put in behind the block
 *   +hold    the block's top edge follows the same way down, its foot fixed
 *            to the bottom of the frame, and the picture is there behind it
 *   +out     the block is gone
 *
 * The turns are a stagger apart, and which picture goes first is the row's
 * to say (--wipe-order on each, set by components/FeatureRow). Where the
 * row has stacked, there are no turns: each picture plays as it is reached.
 *
 * All of the motion is in styles/sections.css (Feature wipe), timed by
 * custom properties (--wipe-*) the tuning panel can change. This only says
 * when: the group is sent as it will end up, is emptied once the page is
 * running, and plays the first time it scrolls into view. If it is already
 * on screen when the page wakes up, or the visitor has asked for less
 * motion, or the script never runs, the pictures are simply there.
 */

/** Fired on the window to play every group again (the tuner's Replay). */
export const WIPE_REPLAY = "feature-wipe:replay";

export interface WipeGroupProps {
  className?: string;
  children: ReactNode;
}

export default function WipeGroup({ className, children }: WipeGroupProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* Side by side, the pictures are one arrival: the group plays when it
       comes into view, a stagger apart. Stacked (a phone), the second is a
       screen further down, and played with the group it would be over
       before anyone got to it -- so there each picture waits for itself,
       and plays, with no stagger, when it is the one that has arrived. */
    const items = Array.from(el.querySelectorAll<HTMLElement>(".feature-item"));
    const stacked =
      items.length > 1 &&
      items[1].getBoundingClientRect().top >= items[0].getBoundingClientRect().bottom - 1;
    const targets = stacked ? items : [el];

    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.wipe = "play";
          seen.unobserve(entry.target);
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );

    const replay = () => {
      if (calm()) return;
      for (const target of targets) target.dataset.wipe = "wait";
      /* Read it back, so the browser has seen it empty before it plays. */
      void el.offsetWidth;
      for (const target of targets) target.dataset.wipe = "play";
    };
    window.addEventListener(WIPE_REPLAY, replay);

    if (!calm()) {
      for (const target of targets) {
        const box = target.getBoundingClientRect();
        if (box.top < window.innerHeight && box.bottom > 0) continue;
        target.dataset.wipe = "wait";
        seen.observe(target);
      }
    }

    return () => {
      seen.disconnect();
      window.removeEventListener(WIPE_REPLAY, replay);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
