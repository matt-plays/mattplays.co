"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Button from "@/components/Button";
import IconButton from "@/components/IconButton";

/**
 * Carousel (2820:6264) -- one body of work: a title, what it was, and a run
 * of images that stand on a shared baseline and carry on past the right edge
 * of the page.
 *
 * The track is a native scroller with snap points, so it swipes, takes a
 * trackpad and a keyboard on its own; the two arrows just scroll it by one
 * image and grey out at either end.
 */

export interface CarouselImage {
  id: string;
  /** Omitted, the slot is drawn empty -- the file's Image Placeholder. */
  src?: string;
  /** CSS aspect-ratio, e.g. "3 / 2". */
  ratio: string;
  href?: string;
  title?: string;
}

export interface WorkCarouselProps {
  title: string;
  year?: string;
  tags?: string[];
  description?: string;
  href: string;
  images: CarouselImage[];
}

/** From the MPDS icon set (arrow-left / arrow-right), drawn in currentColor. */
function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      className="icon-button__icon"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      style={back ? { transform: "scaleX(-1)" } : undefined}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M13.207 6.232a.75.75 0 0 1 1.06-.025l5.5 5.25a.75.75 0 0 1 0 1.086l-5.5 5.25a.75.75 0 0 1-1.035-1.086l4.146-3.957H4.75a.75.75 0 0 1 0-1.5h12.628l-4.146-3.957a.75.75 0 0 1-.025-1.06"
      />
    </svg>
  );
}

export default function WorkCarousel({
  title,
  year,
  tags = [],
  description,
  href,
  images,
}: WorkCarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEnds({
      start: el.scrollLeft <= 1,
      end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 1,
    });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [measure]);

  /* One image and its gap, whatever width the images currently are. */
  const step = (direction: 1 | -1) => {
    const el = track.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: direction * (first.offsetWidth + gap), behavior: "smooth" });
  };

  return (
    <section className="work-carousel">
      <div className="container-width w-container work-carousel__frame">
        <h2 className="headline size-7xl work-carousel__title">{title}</h2>

        <div className="work-carousel__details">
          <ul className="work-carousel__tags">
            {year ? <li className="mono size-sm work-tag work-tag--square">{year}</li> : null}
            {tags.map((tag) => (
              <li key={tag} className="mono size-sm work-tag">
                {tag}
              </li>
            ))}
          </ul>
          {description ? <p className="text size-lg work-carousel__body">{description}</p> : null}
          <div className="work-carousel__action">
            <div className="work-carousel__arrows">
              <IconButton
                variant="outline"
                label={`Previous ${title} image`}
                disabled={ends.start}
                onClick={() => step(-1)}
              >
                <Arrow back />
              </IconButton>
              <IconButton
                variant="outline"
                label={`Next ${title} image`}
                disabled={ends.end}
                onClick={() => step(1)}
              >
                <Arrow />
              </IconButton>
            </div>
            <Button href={href}>See more</Button>
          </div>
        </div>

        <ul ref={track} className="work-carousel__track">
          {images.map((image) => {
            const media = image.src ? (
              <img src={image.src} loading="lazy" decoding="async" draggable={false} alt={image.title ?? ""} />
            ) : null;
            return (
              <li
                key={image.id}
                className="work-carousel__item"
                style={{ aspectRatio: image.ratio } as CSSProperties}
              >
                {image.href && media ? <Link href={image.href}>{media}</Link> : media}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
