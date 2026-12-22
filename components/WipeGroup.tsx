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
 * to say (--wipe-order on each, set by components/FeatureRow).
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

    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.wipe = "play";
        seen.disconnect();
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );

    const replay = () => {
      if (calm()) return;
      el.dataset.wipe = "wait";
      /* Read it back, so the browser has seen it empty before it plays. */
      void el.offsetWidth;
      el.dataset.wipe = "play";
    };
    window.addEventListener(WIPE_REPLAY, replay);

    const box = el.getBoundingClientRect();
    const onScreen = box.top < window.innerHeight && box.bottom > 0;
    if (!calm() && !onScreen) {
      el.dataset.wipe = "wait";
      seen.observe(el);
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
