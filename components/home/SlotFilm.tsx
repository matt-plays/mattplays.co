"use client";

import { useEffect, useRef } from "react";

/**
 * A home-page slot that is a video in the file rather than a picture
 * (lib/homeVisuals: VIDEOS). It sits where the slot's picture would and takes
 * the same styles; the picture is its poster, so until it plays -- and for a
 * visitor who has asked for less motion, always -- the slot looks exactly as
 * it did when it was a still.
 *
 * It plays, silently and round and round, only while some of it is on screen,
 * and is not fetched before then.
 */
export default function SlotFilm({
  src,
  poster,
  label,
}: {
  src: string;
  /**
   * The slot's still: what is shown before it plays. Left out where
   * something behind the video already shows that frame -- a comp with the
   * screen it films already in the picture (components/blocks/SiteCompSection)
   * -- so the video is simply nothing until it starts.
   */
  poster?: string;
  /** What it is, if it is worth saying; otherwise it is decoration. */
  label?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    /*
     * An observer alone is not enough for a slot that arrives rather than
     * scrolls into view. The ring deals its places only once the numbers
     * above have run (components/home/RingCta), and a place that was never
     * geometrically on screen before that can leave the observer with
     * nothing to report -- it watches where a thing is, not whether it has
     * become worth looking at. So the rect is checked as well: on scroll, on
     * resize, and once a frame after the ring has had its say.
     */
    const onScreen = () => {
      const box = el.getBoundingClientRect();
      return box.bottom > 0 && box.top < window.innerHeight && box.width > 0;
    };
    const settle = () => {
      if (onScreen()) el.play().catch(() => {});
      else el.pause();
    };

    const watch = new IntersectionObserver(settle, { threshold: 0.05 });
    watch.observe(el);
    window.addEventListener("scroll", settle, { passive: true });
    window.addEventListener("resize", settle);
    /* The ring fades its places in over about a second; look again after. */
    const late = window.setTimeout(settle, 1500);
    settle();

    return () => {
      watch.disconnect();
      window.removeEventListener("scroll", settle);
      window.removeEventListener("resize", settle);
      window.clearTimeout(late);
      el.pause();
    };
  }, []);

  return (
    <video
      ref={video}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      draggable={false}
      tabIndex={-1}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
