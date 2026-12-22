"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import CarouselHeader from "@/components/home/CarouselHeader";
import SlotFilm from "@/components/home/SlotFilm";

/**
 * Carousel (2820:6264), the Default layout -- one body of work: a title,
 * what it was, and a run of images that stand on a shared baseline and carry
 * on past the right edge of the page. The Zig Zag layout is WorkZigzag.
 *
 * The track is a native scroller with snap points, so it swipes, takes a
 * trackpad and a keyboard on its own; the two arrows just scroll it by one
 * image and grey out at either end.
 */

export interface CarouselImage {
  id: string;
  /** Omitted, the slot is drawn empty -- the file's Image Placeholder. */
  src?: string;
  /** The slot is a video in the file: this plays, and `src` is its poster. */
  video?: string;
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
        <CarouselHeader
          title={title}
          year={year}
          tags={tags}
          description={description}
          href={href}
          onStep={step}
          atStart={ends.start}
          atEnd={ends.end}
        />

        <ul ref={track} className="work-carousel__track">
          {images.map((image) => {
            const media = !image.src ? null : image.video ? (
              <SlotFilm src={image.video} poster={image.src} label={image.title} />
            ) : (
              <img src={image.src} loading="lazy" decoding="async" draggable={false} alt={image.title ?? ""} />
            );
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
