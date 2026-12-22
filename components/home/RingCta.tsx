"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, type CSSProperties } from "react";
import Button from "@/components/Button";
import { ms } from "@/components/cssTime";
import LineReveal from "@/components/LineReveal";
import { useCopy } from "@/components/copy/CopyProvider";
import { CONTACT_CTA, EMAIL } from "@/components/SiteLinks";
import { RING_COUNT, RING_SLOTS } from "@/components/home/ring";

/**
 * PreFooterCTA (2889:7743) -- "Keep a good thing going", inside a slow ring
 * of work.
 *
 * RING STORYBOARD
 *
 *   before   the headline and its buttons, and nothing around them
 *   the cue  the last of the numbers above (+47%, at the right-hand end of
 *            its row) is loading; a moment later, as it lands, the ring
 *            starts -- so one piece of motion hands on to the next
 *      0ms   images start coming in from the right-hand side of the frame,
 *            one behind another, and run clockwise to their places: the
 *            nearest place fills first and the ring fills on round from it
 *   ~3100ms  the last one lands; the ring is full
 *   always   the whole ring turns, one lap every four minutes
 *
 * All of the motion is CSS (styles/home.css). Each image's place is an angle
 * on a leaning ellipse, worked out with cos() and sin() from two numbers: how far
 * round its slot is, and one progress value that a transition runs from 0 to
 * 1. This component only says when. It starts the ring once two things are
 * true: the numbers above have had their turn (--ring-after after the last
 * one begins; at once if they are not going to play), and the top of this
 * section is far enough up the window to be seen (--ring-start). It also
 * tells the section whether it is on screen, so the ring is not turning
 * where nobody can see it. Where it comes in from, how fast and in what
 * order are custom properties (--ring-*) the tuning panel can change.
 */

/** Fired on the window to play the entrance again (the tuner's Replay). */
export const RING_REPLAY = "ring-cta:replay";

/* What the ring takes its cue from: the last of the numbers in the section
   above it (components/home/HomeProof). */
const CUE = ".home-proof__stat:last-child .matrix-text";

/* How long after the page wakes up before looking at what the numbers are
   doing, in ms. */
const SETTLE = 60;

export interface RingImage {
  id: string;
  /** Omitted, the place is drawn empty: the file's Image Placeholder. */
  src?: string;
}

export interface RingCtaProps {
  /** Dealt round the ring in order; the page crops each to its slot's shape. */
  images: RingImage[];
  /**
   * Where "Get in touch" goes. It opens a message rather than the contact
   * page: that page is marked coming soon until it has been designed
   * (MP-298), and a CTA that landed on a page wearing that label would be the
   * site contradicting itself. The address is the way through meanwhile.
   */
  contactHref?: string;
}

export default function RingCta({ images, contactHref = `mailto:${EMAIL}` }: RingCtaProps) {
  const copy = useCopy();
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = root.current;
    if (!section) return;
    const dial = (name: string) =>
      getComputedStyle(document.documentElement).getPropertyValue(name);

    let cued = false;
    let waited = 0;

    /* Start, if it is time and the section can be seen. */
    const check = () => {
      if (!cued || section.hasAttribute("data-in")) return;
      const line = window.innerHeight * (parseFloat(dial("--ring-start")) || 1);
      if (section.getBoundingClientRect().top < line) section.setAttribute("data-in", "");
    };
    const cue = () => {
      cued = true;
      check();
    };

    /* The cue: the last number above starting to load. If it is not waiting
       to -- it has played, or is not going to -- there is nothing to follow. */
    const last = document.querySelector(CUE);
    const numbers = new MutationObserver(() => {
      if (last?.getAttribute("data-state") !== "play") return;
      numbers.disconnect();
      waited = window.setTimeout(cue, ms(dial("--ring-after")));
    });
    /* Looked at a beat after the page wakes up, not at once: the number
       empties itself in the same moment this runs, and has to be given the
       chance to. */
    const looked = window.setTimeout(() => {
      if (last?.getAttribute("data-state") === "wait") {
        numbers.observe(last, { attributes: true, attributeFilter: ["data-state"] });
      } else {
        cue();
      }
    }, SETTLE);

    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);

    const watch = new IntersectionObserver(([entry]) => {
      section.toggleAttribute("data-visible", entry.isIntersecting);
    });
    watch.observe(section);

    /* The tuning panel's Replay: back to empty at once, then in again. */
    const replay = () => {
      section.setAttribute("data-resetting", "");
      section.removeAttribute("data-in");
      void section.offsetWidth;
      section.removeAttribute("data-resetting");
      section.setAttribute("data-in", "");
    };
    window.addEventListener(RING_REPLAY, replay);

    return () => {
      window.clearTimeout(looked);
      window.clearTimeout(waited);
      numbers.disconnect();
      watch.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      window.removeEventListener(RING_REPLAY, replay);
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
                  {image.src ? (
                    <img src={image.src} loading="lazy" decoding="async" draggable={false} alt="" />
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="ring-cta__content">
            <h2 className="headline ring-cta__headline">
              {/* Plain letters while the page is being edited: the reveal
                  draws its own lines, and there is nothing in them to type
                  into. */}
              {copy.editing ? (
                copy.span("home_ring_headline")
              ) : (
                <LineReveal text={copy.t("home_ring_headline")} />
              )}
            </h2>
            <div className="ring-cta__actions">
              <Button href="/work">{copy.span("home_ring_button")}</Button>
              {CONTACT_CTA ? (
                <Button href={contactHref} variant="outline" arrow>
                  {copy.span("prefooter_contact_button")}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
