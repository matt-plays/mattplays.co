"use client";
/* eslint-disable @next/next/no-img-element */

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Button from "@/components/Button";
import { ms } from "@/components/cssTime";
import LineReveal from "@/components/LineReveal";
import { useCopy } from "@/components/copy/CopyProvider";
import { CONTACT_CTA, EMAIL } from "@/components/SiteLinks";
import type { FieldKey } from "@/lib/copy/registry";

/**
 * PreFooterCTA (3105:14948) for every page but the home page: a last line
 * and two buttons, above the footer.
 *
 * The ring of work (components/home/RingCta) is the home page's own ending
 * and is not here. What is here are the file's other three, and which one a
 * page closes with is not fixed: a page shuffles on arrival, and never opens
 * on the one the page before it closed with. More than one ending over a
 * visit reads as somebody still talking; one, repeated at the foot of every
 * page, reads as a footer.
 *
 *   next        "What's next?"
 *   beginning   "This feels more like a beginning"
 *   rebus       the sentence with the pictures set into it
 *
 * Each sends you on in the same two ways: more work, or a word with him.
 *
 * The rebus is out of the shuffle until after launch (MP-296): its pictures
 * are still placeholders. Everything it needs is still here and in the
 * stylesheet, so putting "rebus" back in SHAPES is all it takes. With two
 * left, "never the one before" means the pages simply take turns.
 */

type Shape = "next" | "beginning" | "rebus";

const SHAPES: Shape[] = ["next", "beginning"];

/* The two headlines are site copy, kept under these names
   (lib/copy/registry.ts). The rebus is pictures and is not. */
const SAYS: Record<"next" | "beginning", FieldKey> = {
  next: "prefooter_next",
  beginning: "prefooter_beginning",
};

/* What is on screen, and the page it was picked for. Module state, so it
   holds while the visit lasts and across pages -- the site is one app once
   it has loaded -- and starts over on a reload. */
let onScreen = SHAPES[Math.floor(Math.random() * SHAPES.length)];
let pickedFor: string | null = null;

/**
 * One pick a page, and never the one the page before it closed with.
 *
 * Keyed on the page rather than counted, because the number of times this is
 * asked for one page is not something to rely on: React runs an effect twice
 * on purpose while developing, and a page can be rendered again for reasons
 * of its own. Asked twice for the same page it answers the same thing, which
 * is what makes "not the last one" hold.
 */
function pickFor(path: string) {
  if (pickedFor !== path) {
    pickedFor = path;
    const others = SHAPES.filter((shape) => shape !== onScreen);
    onScreen = others[Math.floor(Math.random() * others.length)];
  }
  return onScreen;
}

/*
 * The two places the rebus sets a picture into. A place keeps its shape and
 * runs through its own cuts; the picture is cropped to the place rather than
 * the place being cut to the picture, so the line never re-wraps as they
 * change and no cut has to arrive at a particular size.
 *
 * Two cuts each for now, the same pair in each place in the other order, so
 * the places start on different pictures. With only two to go round they
 * do come together for part of each cycle; a third in either list stops
 * that, and nothing else has to change.
 */
const REBUS = {
  ad: {
    ratio: "105 / 80",
    cuts: ["/images/hero-ad-fpo.webp", "/images/hero-brands-fpo.webp"],
  },
  brands: {
    ratio: "1",
    cuts: ["/images/hero-brands-fpo.webp", "/images/hero-ad-fpo.webp"],
  },
};

interface PicProps {
  ratio: string;
  cuts: string[];
  /** Which place in the line this is, counted from zero: the second one runs
      a stagger behind the first, so they never turn over together. */
  nth: number;
  /** Whether the section can be seen. Nothing turns over where nobody is. */
  live: boolean;
}

/**
 * A picture standing in the line of type, as tall as the type is.
 *
 * Every cut is in the place at once, stacked, and the one showing is the one
 * marked: what gives way to what is a CSS transition (styles/sections.css),
 * so this only says when. The timing is read from the stylesheet rather than
 * written here, the way the rest of the site's motion is.
 */
function Pic({ ratio, cuts, nth, live }: PicProps) {
  const [at, setAt] = useState(0);

  useEffect(() => {
    if (!live || cuts.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dial = (name: string) =>
      ms(getComputedStyle(document.documentElement).getPropertyValue(name));
    const hold = dial("--rebus-hold") || 3600;
    const stagger = dial("--rebus-stagger") * nth;

    let timer = window.setTimeout(function turn() {
      setAt((i) => (i + 1) % cuts.length);
      timer = window.setTimeout(turn, hold);
    }, hold + stagger);

    return () => clearTimeout(timer);
  }, [live, cuts, nth]);

  return (
    <span className="prefooter-cta__pic" style={{ "--ratio": ratio } as CSSProperties}>
      {cuts.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          data-on={i === at ? "" : undefined}
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      ))}
    </span>
  );
}

/*
 * Where "Get in touch" goes. The contact page is marked coming soon until it
 * has been designed (MP-298), so the button opens a message instead: the
 * address is the way through in the meantime, and a CTA that landed on a page
 * wearing a "coming soon" label would be the site contradicting itself.
 *
 * The contact page passes its own `#form` and keeps it -- the page is still
 * there and still works, it is only unlisted, and on it the button should go
 * back up to the thing it is asking you to use.
 */
export default function PreFooter({
  contactHref = `mailto:${EMAIL}`,
}: {
  contactHref?: string;
}) {
  const copy = useCopy();
  /*
   * The page is built once and served to everybody, so a choice made where
   * it is rendered would be the same choice until the next build. It is
   * made here instead, on arrival, which also covers moving between pages
   * without a reload. The page is sent with the first of them and
   * settles on its own before anybody has scrolled this far down.
   */
  const [shape, setShape] = useState<Shape>(SHAPES[0]);
  const path = usePathname();

  /* On the path, not on mounting: this sits under the page, inside the
     chrome, so going to another page does not mount it again -- the words
     above it change and this would be left saying what the last page said. */
  useEffect(() => {
    setShape(pickFor(path));
  }, [path]);

  /* Whether it can be seen, which is all the pictures need to know. */
  const root = useRef<HTMLElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const section = root.current;
    if (!section || shape !== "rebus") return;
    const watch = new IntersectionObserver(([seen]) => setLive(seen.isIntersecting));
    watch.observe(section);
    return () => watch.disconnect();
  }, [shape]);

  return (
    <section ref={root} className="prefooter-cta" data-shape={shape}>
      {/* The container stays a plain block and the row inside it does the
          laying out: .w-container draws a clearfix before and after itself,
          which in a flex row of its own would be two more things in the row
          (webflow.css). */}
      <div className="container-width w-container prefooter-cta__frame">
        <div className="prefooter-cta__row">
          {shape === "rebus" ? (
            /* The sentence the pictures are set into. Plain type, not a
               LineReveal: that one measures where every letter landed and
               stands a copy of it on top, which is a line of letters, not a
               line with pictures in it. */
            <h2 className="headline prefooter-cta__headline prefooter-cta__rebus">
              <span className="prefooter-cta__framed">
                Design <Pic {...REBUS.ad} nth={0} live={live} />
              </span>{" "}
              and creative direction for purpose-driven brands{" "}
              <Pic {...REBUS.brands} nth={1} live={live} />
            </h2>
          ) : (
            <h2 className="headline prefooter-cta__headline">
              {copy.editing ? copy.span(SAYS[shape]) : <LineReveal text={copy.t(SAYS[shape])} />}
            </h2>
          )}

          <div className="prefooter-cta__actions">
            <Button href="/work">{copy.span("prefooter_work_button")}</Button>
            {CONTACT_CTA ? (
              <Button href={contactHref} variant="outline" arrow>
                {copy.span("prefooter_contact_button")}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
