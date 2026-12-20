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

    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.05 },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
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
