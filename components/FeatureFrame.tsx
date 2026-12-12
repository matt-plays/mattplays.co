"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef } from "react";
import SlotFilm from "@/components/home/SlotFilm";

/**
 * The picture frame of a feature piece (components/FeatureRow).
 *
 * The picture arrives by a wipe (components/WipeGroup): until its row is
 * scrolled to, the frame under the words is empty, then a block of the
 * project's colour crosses it and leaves the picture behind. That is all in
 * styles/sections.css; nothing here has to help.
 *
 * Under the pointer the picture leans in a little and settles back when the
 * pointer goes -- a scale, nothing else. It used to turn through a second
 * picture on a timer instead; one picture, met properly, says more.
 */

export interface FeatureFrameProps {
  /** Omitted, the frame is drawn empty. */
  src?: string;
  /** For a slot that is a video in the file: it plays where the picture
      would be, with the picture as its poster (components/home/SlotFilm). */
  video?: string;
  alt?: string;
}

export default function FeatureFrame({ src, video, alt = "" }: FeatureFrameProps) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div ref={ref} className="feature-item__image">
      {src && video ? <SlotFilm src={video} poster={src} label={alt || undefined} /> : null}
      {src && !video ? <img src={src} alt={alt} loading="lazy" decoding="async" /> : null}
      <span className="feature-item__wipe" aria-hidden="true" />
    </div>
  );
}
