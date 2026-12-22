"use client";

import { Glass } from "glisse";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { arrive, hasArrived, settle } from "@/components/arrival";
import HoverTag from "@/components/HoverTag";
import IconButton from "@/components/IconButton";
import Mark, { MARK_FILE } from "@/components/Mark";
import { useCopy } from "@/components/copy/CopyProvider";
import { LinkLists, NAV_LINKS, Newsletter } from "@/components/SiteLinks";
import { brandSurface, inkOnBrandSurface, surfaceOf } from "@/lib/brandSurface";
import type { SocialLink } from "@/sanity/lib/types";

/*
 * SiteNav (3036:11304). One bar, in three states:
 *
 *   Default   (2509:9066)   at the top of the page: the mark, the links and
 *                           the two buttons across the container. It is part
 *                           of the page there, and scrolls away with it
 *   Scrolled  (3139:15275)  past the page's hero, and only while the page
 *                           is being scrolled back up: the same bar as a
 *                           pill half the container wide, which comes down
 *                           from the top of the window and holds there.
 *                           Scroll down again and it goes back up; scroll up
 *                           into the hero and it goes too, leaving the bar
 *                           at the top of the page
 *   Open      (3139:15222)  the menu: a clay surface comes down over the
 *                           whole window, the links leave the bar, and the
 *                           menu button becomes a close button. The menu is
 *                           in the file's Clay mode, as the footer is
 *                           (data-mode="clay", styles/theme.css)
 *
 * The states are attributes on the root, data-scrolled and data-open, and
 * everything that moves between them is a CSS transition (styles/
 * components.css, Site nav). The bar is never drawn in while the menu is
 * open.
 *
 * The nav is the same nav from one page to the next. So a pill that is
 * showing when a link is followed is still showing when the next page
 * arrives, at the top of it, and opens out there into that page's bar.
 *
 * A hero is whatever a page marks data-hero: the home hero, a case study's,
 * a post's, a page's header. A page with none has the bar's own place stand
 * in for one, so the pill comes down once the bar has gone.
 *
 * It is also the first thing on the site to be seen. On a first load it is
 * held until it can arrive whole -- its faces loaded, its mark fetched, its
 * buttons drawn -- and then fades in, a beat ahead of the page's headline
 * (components/arrival.ts). After that it is never held again: a page that is
 * being left fades out under it (components/PageTransition), and the next
 * one comes in under it. The one time it has to appear is on a page arrived
 * at from part-way down another, where the bar had scrolled away: there it
 * fades in with the page (data-arriving).
 *
 * The file's fourth state, Transparent, is this bar on a case study: the
 * route gives it the brand's ink and floats it over the hero
 * (app/(site)/work/[slug]/page.tsx).
 *
 * The links are NAV_LINKS, in components/SiteLinks. Changelog is not in the
 * nav; it is in the Explore list, in the menu and the footer.
 */

/*
 * The pill's four moments. It is "off" until it is wanted, which is past the
 * hero with the page on its way back up. Then it is put above the window as
 * a pill ("stage", for one style pass, so there is somewhere to come down
 * from) and slides "in". Scroll down, or up into the hero, and it slides
 * "out"; once it has gone it is "off" again.
 *
 * The fifth is for arriving on a page with the pill showing: there it opens
 * out into the bar ("expand") where it stands, and is "off" once it has.
 */
type Pill = "off" | "stage" | "in" | "out" | "expand";

/* How long past its own duration the pill is given to leave, in milliseconds. */
const LIFT_SLACK = 80;

/* The longest a first load waits for the nav's faces and mark, and how long
   the bar is given to fade in on a page arrived at without it, in
   milliseconds. */
const READY_CAP = 700;
const ARRIVE_FADE = 500;

/* How far the page has to move one way before that counts as its direction,
   in pixels: enough that a trackpad settling does not flick the pill. */
const TURN_AT = 8;

/**
 * A CSS time as a number of milliseconds. The stylesheet says 350ms and the
 * browser may hand back .35s, so the unit is read rather than assumed.
 */
function milliseconds(time: string) {
  const value = parseFloat(time);
  if (!Number.isFinite(value)) return 0;
  return /ms\s*$/.test(time) ? value : value * 1000;
}

/** Dispatch on window to open the menu and close it again (MotionTuner). */
export const NAV_REPLAY = "site-nav:replay";

/**
 * Dispatch on window to send the menu up. The page transition does this when
 * a link in the menu is followed to a page whose colour it can fade through
 * to: the menu goes up to that colour rather than back to the page being
 * left (components/PageTransition).
 */
export const NAV_CLOSE = "site-nav:close";

/* How long a replay holds the menu open, in milliseconds. */
const REPLAY_HOLD = 2400;

/**
 * One row of the menu's list of work (3146:15710): a project's name over its
 * roles, beside its picture. SiteChrome makes these from Sanity.
 */
export interface MenuProject {
  title: string;
  href: string;
  roles?: string | null;
  /** The project's own colour, for the transition to fade through to. */
  color?: string | null;
  /** Its dark-mode twin, so the sheet fades to the colour the page will open on. */
  colorDark?: string | null;
  /** The picture's address, already cut to the row's 16:9. */
  image?: string | null;
}

function normalizePath(path: string) {
  return path !== "/" && path.endsWith("/") ? path.slice(0, -1) : path;
}

/** Where a piece of the menu comes in the order it arrives. */
const nth = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * The menu button's icon: three lines that close into a cross. The lines are
 * the file's menu icon and the cross its close icon (both from the Central
 * set, 1.25 wide with square ends); they are one drawing here so one can
 * turn into the other. Which it shows is the button's aria-expanded.
 */
function MenuIcon() {
  return (
    <svg
      className="icon-button__icon nav-toggle__icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
    >
      <path className="nav-toggle__line nav-toggle__line--top" d="M2.29167 4.79167H17.7083" />
      <path className="nav-toggle__line nav-toggle__line--middle" d="M2.29167 10H17.7083" />
      <path className="nav-toggle__line nav-toggle__line--bottom" d="M2.29167 15.2083H17.7083" />
    </svg>
  );
}

export interface NavProps {
  /** For the menu's Follow list; the footer is given the same. */
  socials?: SocialLink[] | null;
  /** The menu's list of work, in the order it is shown. */
  projects?: MenuProject[] | null;
}

export default function Nav({ socials, projects }: NavProps) {
  const copy = useCopy();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [past, setPast] = useState(false);
  const [up, setUp] = useState(false);
  const [pill, setPill] = useState<Pill>("off");
  const [arriving, setArriving] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  /* Where the page was when it was last seen to scroll, and where it was
     when the page before this one was left. */
  const lastY = useRef(0);
  const leftAt = useRef(0);
  const landed = useRef(pathname);
  const pillNow = useRef(pill);
  pillNow.current = pill;
  const top = useRef<HTMLSpanElement>(null);
  const replaying = useRef(false);
  const current = normalizePath(pathname);
  const isHome = current === "/";

  /* A page under a section keeps its section lit: a post under /blog, a case
     study under /work. */
  const isCurrent = (href: string) =>
    current === normalizePath(href) || current.startsWith(`${normalizePath(href)}/`);

  /* The menu's three pieces of work want the other reading: the row for the
     page you are standing on, and not every row under /work. isCurrent would
     light all three on any case study. */
  const isHere = (href: string) => current === normalizePath(href);

  // Close the menu whenever navigation completes.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  /*
   * The first load: let it go once the nav can be seen whole. Its faces and
   * its mark are waited for, but not for long -- a slow one arrives late
   * rather than holding the page.
   */
  useEffect(() => {
    if (hasArrived()) return;
    let live = true;
    const go = () => {
      if (!live) return;
      live = false;
      requestAnimationFrame(arrive);
    };
    const cap = window.setTimeout(go, READY_CAP);
    Promise.all([document.fonts?.ready, fetch(MARK_FILE).catch(() => null)]).then(go, go);
    return () => {
      live = false;
      window.clearTimeout(cap);
    };
  }, []);

  /* How far down the last page was when it was left. This runs as the new
     page is put in, before the window has been told it moved. */
  useLayoutEffect(() => {
    leftAt.current = Math.max(window.scrollY, lastY.current);
  }, [pathname]);

  /*
   * A new page. If the pill was showing, it is at the top of the window and
   * so, the page having been put at its top, is exactly where that page's
   * bar is: it opens out into it. If nothing of the nav was showing -- the
   * last page was left from part-way down -- the bar fades in with the page.
   * And if the bar was there all along, it just stays. (A page restored
   * part-way down, by Back, keeps to the ordinary rules instead.)
   */
  useEffect(() => {
    if (landed.current === pathname) return;
    landed.current = pathname;
    settle();
    /* What was known about the last page's hero and which way it was going
       says nothing about this one. Left as it was, being put at the top of
       a new page reads as scrolling up past a hero, and the pill drops in. */
    setPast(false);
    setUp(false);
    if (window.scrollY >= 2) return;
    const now = pillNow.current;
    if (now === "in" || now === "stage") {
      setPill("expand");
      return;
    }
    if (now === "out") setPill("off");
    if (leftAt.current > (root.current?.offsetHeight ?? 0)) setArriving(true);
  }, [pathname]);

  useEffect(() => {
    if (!arriving) return;
    const timer = setTimeout(() => setArriving(false), ARRIVE_FADE);
    return () => clearTimeout(timer);
  }, [arriving]);

  /*
   * Past is "the page's hero has gone off the top of the window". The hero
   * is watched rather than the scroll itself, so nothing runs while the page
   * moves, and it is found again on every page.
   *
   * A page with no hero has the bar's own place watched instead: a marker
   * sits at its top edge, and the window's top edge is moved up by the bar's
   * height, so that is past once the whole bar has gone.
   */
  useEffect(() => {
    const nav = root.current;
    const marker = top.current;
    if (!nav || !marker) return;
    const hero = document.querySelector<HTMLElement>("[data-hero]");
    const watcher = new IntersectionObserver(
      ([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0),
      { rootMargin: hero ? "0px" : `${nav.offsetHeight}px 0px 0px 0px` },
    );
    watcher.observe(hero ?? marker);
    return () => watcher.disconnect();
  }, [pathname]);

  /*
   * Which way the page is going. This one does listen to the scroll, since
   * a direction is nothing else, but it only compares two numbers, and sets
   * state when the page has turned round rather than on every move.
   */
  useEffect(() => {
    let from = window.scrollY;
    lastY.current = from;
    const onScroll = () => {
      lastY.current = window.scrollY;
      const moved = window.scrollY - from;
      if (Math.abs(moved) < TURN_AT) return;
      from = window.scrollY;
      setUp(moved < 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The pill is wanted past the hero, on the way back up, and not otherwise.
  // While it is opening out into the bar it is left to finish; this runs
  // again when it has.
  const wanted = past && up;
  const expanding = pill === "expand";
  useEffect(() => {
    setPill((now) => {
      if (now === "expand") return now;
      if (wanted) return now === "off" ? "stage" : "in";
      return now === "off" || now === "stage" ? "off" : "out";
    });
  }, [wanted, expanding]);

  useEffect(() => {
    const nav = root.current;
    if (!nav) return;

    /* Staged above the window: have the browser take that in as where the
       pill is, so that coming in is a move from there. */
    if (pill === "stage") {
      void nav.getBoundingClientRect();
      setPill("in");
      return;
    }

    /* Going: it is still the pill until it has left, which takes as long as
       the stylesheet says (--nav-lift) and a few frames over, since the move
       starts a frame or two after this does and ends at its fastest. */
    if (pill === "out") {
      const lift = milliseconds(getComputedStyle(nav).getPropertyValue("--nav-lift")) + LIFT_SLACK;
      const timer = setTimeout(() => setPill((now) => (now === "out" ? "off" : now)), lift);
      return () => clearTimeout(timer);
    }

    /* Opening out: the bar's shape is on a transition for as long as the
       stylesheet says (--nav-shift), and after that it is just the bar. */
    if (pill === "expand") {
      const shift = milliseconds(getComputedStyle(nav).getPropertyValue("--nav-shift")) + LIFT_SLACK;
      const timer = setTimeout(() => setPill((now) => (now === "expand" ? "off" : now)), shift);
      return () => clearTimeout(timer);
    }
  }, [pill]);

  /*
   * While the menu is open it is the page: the page behind it does not
   * scroll and cannot be reached by the keyboard, and Escape closes it and
   * hands the focus back to the button that opened it.
   */
  useEffect(() => {
    if (!open) return;
    const nav = root.current;
    const html = document.documentElement;

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      nav?.querySelector<HTMLElement>(".nav-toggle")?.focus();
    };
    document.addEventListener("keydown", onKey);

    /* A replay only shows the motion: the tuner that asked for it is part of
       the page, and has to stay in reach. */
    if (replaying.current) return () => document.removeEventListener("keydown", onKey);

    /* The room the scrollbar took is kept, so nothing shifts sideways. */
    const scrollbar = window.innerWidth - html.clientWidth;
    const before = { overflow: html.style.overflow, paddingRight: html.style.paddingRight };
    html.style.overflow = "hidden";
    if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`;

    /* Everything beside the nav, and everything beside the sheet it is on. */
    const sheet = nav?.parentElement;
    const rest = [
      ...(sheet ? Array.from(sheet.children).filter((el) => el !== nav) : []),
      ...(sheet?.parentElement ? Array.from(sheet.parentElement.children).filter((el) => el !== sheet) : []),
    ].filter((el) => !el.hasAttribute("inert"));
    rest.forEach((el) => el.setAttribute("inert", ""));

    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = before.overflow;
      html.style.paddingRight = before.paddingRight;
      rest.forEach((el) => el.removeAttribute("inert"));
    };
  }, [open]);

  // The tuner's Replay: the menu, down and back up.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const replay = () => {
      clearTimeout(timer);
      replaying.current = true;
      setOpen(true);
      timer = setTimeout(() => {
        setOpen(false);
        replaying.current = false;
      }, REPLAY_HOLD);
    };
    window.addEventListener(NAV_REPLAY, replay);
    return () => {
      window.removeEventListener(NAV_REPLAY, replay);
      clearTimeout(timer);
    };
  }, []);

  // The page transition, on its way out of the menu.
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener(NAV_CLOSE, close);
    return () => window.removeEventListener(NAV_CLOSE, close);
  }, []);

  /* A link to the page already showing goes nowhere, so nothing else would
     close the menu: the colophon from the About page, say. */
  const closeIfHere = (event: MouseEvent) => {
    const anchor = (event.target as Element).closest("a");
    if (!anchor) return;
    const to = new URL(anchor.href, window.location.href);
    if (to.origin === window.location.origin && to.pathname === window.location.pathname) setOpen(false);
  };

  return (
    <>
      <span ref={top} className="nav-top" aria-hidden="true" />
      <div
        ref={root}
        className="navigation hero-casestudy--nav"
        data-scrolled={pill !== "off" && pill !== "expand" ? "" : undefined}
        data-expanding={pill === "expand" ? "" : undefined}
        data-arriving={arriving ? "" : undefined}
        data-in={pill === "in" ? "" : undefined}
        data-leaving={pill === "out" ? "" : undefined}
        data-open={open ? "" : undefined}
      >
        <div role="banner" className="navbar">
          <div className="container-width w-container">
            <div className="nav-items">
              {/* The pill's surface. Liquid Glass (glisse): the page runs
                  under it rather than behind an opaque pill. It is a layer
                  of its own, so it can come up with the pill without the
                  bar's contents going with it.

                  Regular, not the thinner glass the controls are made of:
                  anything at all can be under this -- a dark photograph as
                  easily as a white page -- and regular frosts enough that
                  the names on it hold their own ink over any of it. */}
              <Glass variant="regular" className="nav-glass" aria-hidden="true" />

              <Link
                href="/"
                aria-current={isHome ? "page" : undefined}
                className={`brand w-nav-brand${isHome ? " w--current" : ""}`}
                onClick={closeIfHere}
              >
                <Mark className="nav-logo" label="Matt Plays home" />
              </Link>

              {/* Nav Links (2509:9070): between the mark and the buttons on a
                  wide screen. They leave the bar while the menu is open, and
                  on a narrow screen they are only in the menu. */}
              <nav className="nav-links" aria-label="Main" inert={open}>
                {NAV_LINKS.map((link) => {
                  const href = link.href ?? "#";
                  const label = link.label ?? "";

                  /* Not open yet: the name, with nowhere to go, and a tag at
                     the pointer saying so. */
                  if (link.comingSoon) {
                    return (
                      <HoverTag key={label}>
                        <span
                          aria-disabled="true"
                          aria-label={`${label}, coming soon`}
                          className="nav-link nav-link--soon size-sm site-label w-nav-link"
                        >
                          {label}
                        </span>
                      </HoverTag>
                    );
                  }

                  return (
                    <Link
                      key={label}
                      href={href}
                      aria-current={isCurrent(href) ? "page" : undefined}
                      className={`nav-link size-sm site-label w-nav-link${isCurrent(href) ? " w--current" : ""}`}
                    >
                      {label}
                    </Link>
                  );
                })}
              </nav>

              {/* Button Group (3003:10638): the menu button. The file
                  draws a mode switch beside it; dark mode is off until
                  after launch (MP-295, see app/layout.tsx), so the switch
                  is not here. Outlined, as the pair is drawn. */}
              <div className="nav-actions">
                <IconButton
                  variant="outline"
                  className="nav-toggle"
                  label={open ? "Close menu" : "Open menu"}
                  aria-expanded={open}
                  aria-controls="site-menu"
                  onClick={() => setOpen((value) => !value)}
                >
                  <MenuIcon />
                </IconButton>
              </div>
            </div>
          </div>
        </div>

        {/* The menu (3139:15328). Bottom of the window up: the lists and the
            newsletter, a hairline, then the sections set large beside three
            pieces of work. */}
        <div id="site-menu" className="nav-panel" data-mode="clay" inert={!open} onClick={closeIfHere}>
          <div className="container-width w-container nav-panel__container">
            <div className="nav-panel__lead">
              <nav className="nav-panel__nav" aria-label="Menu">
                {NAV_LINKS.map((link, i) => {
                  const href = link.href ?? "#";
                  const label = link.label ?? "";

                  if (link.comingSoon) {
                    return (
                      <HoverTag key={label}>
                        <span
                          aria-disabled="true"
                          aria-label={`${label}, coming soon`}
                          className="site-title-lg nav-panel__link nav-panel__link--soon"
                          style={nth(i)}
                          data-rise=""
                        >
                          {label}
                        </span>
                      </HoverTag>
                    );
                  }

                  return (
                    <Link
                      key={label}
                      href={href}
                      aria-current={isCurrent(href) ? "page" : undefined}
                      className="site-title-lg nav-panel__link"
                      style={nth(i)}
                      data-rise=""
                    >
                      {label}
                    </Link>
                  );
                })}
              </nav>

              {projects?.length ? (
                <div className="nav-panel__work">
                  {projects.map((project, i) => (
                    <Link
                      key={project.href}
                      href={project.href}
                      aria-current={isHere(project.href) ? "page" : undefined}
                      className="nav-panel__project"
                      /* --i for the rise, and the row's own highlight beside
                         it: see SELECTION ON ANYTHING THAT BELONGS TO A
                         PROJECT in styles/sections.css. The menu stays clay
                         -- this colours what you drag across, not the row. */
                      style={
                        {
                          ...nth(2 + i),
                          ...(project.color
                            ? {
                                "--card-surface": brandSurface(project.color, project.colorDark),
                                "--card-ink": inkOnBrandSurface(project.color, project.colorDark),
                              }
                            : {}),
                        } as CSSProperties
                      }
                      data-rise=""
                      {...surfaceOf(project.color, project.colorDark)}
                    >
                      {/* The row for the page you are on is set in behind a
                          tick, the same mark the blog's section nav uses for
                          the piece being read (styles/editorial.css,
                          .post-nav__tick). Only that row has one, so only
                          that row moves; the panel scrolls with its overflow
                          clipped sideways, so a mark hanging out to the left
                          of the column would simply not be drawn. */}
                      {isHere(project.href) ? (
                        <span className="nav-panel__project-tick" aria-hidden="true" />
                      ) : null}
                      <span className="nav-panel__project-text">
                        <span className="site-subhead nav-panel__project-title">{project.title}</span>
                        {project.roles ? (
                          <span className="site-label nav-panel__project-roles">{project.roles}</span>
                        ) : null}
                      </span>
                      <span className="nav-panel__project-image">
                        {project.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={project.image} loading="lazy" decoding="async" alt="" />
                        ) : null}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <hr className="footer__rule nav-panel__rule" />

            <div className="nav-panel__base">
              <div className="nav-panel__lists" style={nth(4)} data-rise="">
                <LinkLists socials={socials} copy={copy} />
              </div>
              <div className="nav-panel__newsletter" style={nth(5)} data-rise="">
                <Newsletter id="menu_email_address" copy={copy} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
