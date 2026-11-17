"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, type CSSProperties } from "react";
import Button from "@/components/Button";
import LineReveal from "@/components/LineReveal";
import { RING_COUNT, RING_SLOTS } from "@/components/home/ring";

/**
 * PreFooterCTA (2889:7743) -- "Keep a good thing going", inside a slow ring
 * of work.
 *
 * RING STORYBOARD
 *
 *   before   the headline and its buttons, and nothing around them
 *      0ms   the headline is on screen: images start pouring in from beyond
 *            the top right edge, one behind another
 *            each drops onto the ring and runs clockwise to its place --
 *            the ones with furthest to go set off first
 *   ~3300ms  the last one lands; the ring is full
 *   always   the whole ring turns, one lap every four minutes
 *
 * All of the motion is CSS (styles/home.css). Each image's place is an angle
 * on a leaning ellipse, worked out with cos() and sin() from two numbers: how far
 * round its slot is, and one progress value that a transition runs from 0 to
 * 1. This component only says when -- it marks the section once the headline
 * is in view, and tells it whether it is on screen so the ring is not turning
 * where nobody can see it.
 */

export interface RingImage {
  id: string;
  src: string;
}

export interface RingCtaProps {
  /** Dealt round the ring in order; the page crops each to its slot's shape. */
  images: RingImage[];
}

export default function RingCta({ images }: RingCtaProps) {
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = root.current;
    const content = trigger.current;
    if (!section || !content) return;

    /* Once the headline is properly in view, and then never again. */
    const arrive = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        section.setAttribute("data-in", "");
        arrive.disconnect();
      },
      { threshold: 0.6 },
    );
    arrive.observe(content);

    const watch = new IntersectionObserver(([entry]) => {
      section.toggleAttribute("data-visible", entry.isIntersecting);
    });
    watch.observe(section);

    return () => {
      arrive.disconnect();
      watch.disconnect();
    };
  }, []);

  const tiles = images.slice(0, RING_COUNT);

  return (
    <section ref={root} className="ring-cta">
      <div className="container-width w-container ring-cta__frame">
        <div className="ring-cta__stage">
          <div className="ring-cta__ring" aria-hidden="true">
            {tiles.map((image, i) => {
              const slot = RING_SLOTS[i % RING_SLOTS.length];
              return (
                <div
                  key={image.id}
                  className="ring-cta__tile"
                  style={
                    {
                      "--d": (i / tiles.length).toFixed(4),
                      "--w": slot.width,
                      aspectRatio: slot.ratio,
                    } as CSSProperties
                  }
                >
                  <img src={image.src} loading="lazy" decoding="async" draggable={false} alt="" />
                </div>
              );
            })}
          </div>

          <div ref={trigger} className="ring-cta__content">
            <h2 className="headline ring-cta__headline">
              <LineReveal text="Keep a good thing going" />
            </h2>
            <div className="ring-cta__actions">
              <Button href="/work">See more work</Button>
              <Button href="mailto:matt@mattplays.co" variant="outline" arrow>
                Book a call
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
