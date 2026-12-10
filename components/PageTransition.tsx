"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { ms } from "@/components/cssTime";
import { NAV_CLOSE } from "@/components/Nav";

/**
 * The way from one page to the next.
 *
 * STORYBOARD
 *
 *  hover    the page under the pointer is fetched, so that by the time it
 *           is clicked there is usually nothing left to wait for
 *     0ms   a link to another page is followed. The page fades out to a
 *           surface, under the nav, which stays where it is
 *   200ms   the page is gone, and only now is the next one asked for
 *  arrival  the surface clears off the new page over 300ms, as that page's
 *           headline starts and what is under it comes up after (styles/
 *           sections.css, Page entrance)
 *
 * The surface is the ported `.page-transition` overlay: a sheet laid over the
 * page and under the nav (styles/components.css, Site nav). <html
 * data-leaving> is on for as long as it is, so the nav can take the ink of
 * whatever the sheet is showing while it stands on it.
 *
 * FADING THROUGH TO THE COLOUR
 *
 * The sheet is the page's own surface by default. But a link to a case study
 * knows the colour that page opens on -- the project's own, put on the link
 * as data-surface by lib/brandSurface -- and then the sheet is that colour
 * instead. The page being left fades out to the colour of the page being
 * gone to, and the new page's hero is already painting that same colour when
 * the sheet lifts off it, so the colour never changes across the whole
 * transition: it arrives early and simply stays. What used to happen was a
 * fade out to white and then a second fade in to the colour, which read as
 * two moves rather than one.
 *
 * Both ends carry the ink that goes with the colour (data-surface-ink), so
 * the nav is legible over the sheet for the 200ms it is opaque, and is in
 * the same ink it will be in on the page it is about to be on.
 *
 * LEAVING FROM THE MENU
 *
 * The open menu is a cover of its own, so there is nothing to fade: an
 * ordinary link in it is left to follow itself and the menu goes up over the
 * page it lands on. But a link to a case study knows its colour, and then
 * the sheet takes that colour at once -- unseen, behind the menu -- and the
 * menu is sent up (Nav, NAV_CLOSE). What it uncovers is the colour of the
 * page being opened rather than the page being left, and the new page is
 * asked for only once the menu has passed, so its headline starts on a clear
 * screen. The nav waits as long for the colour's ink: until then it is
 * standing on the menu's own surface, not on the sheet.
 *
 * To fade first and go second, the click is taken before the link gets it:
 * the link is stopped from following itself, and the router is sent there
 * when the fade is done. Anything this cannot do properly is left to follow
 * itself, at once -- a new tab, a download, a file, the studio, a link
 * within the page, and every link for a visitor who has asked for less
 * motion.
 */

/* Links whose page we fetch as soon as the pointer is on them. Everything
   here is a link to a page worth the fetch, not every link on the page. */
const WORTH_PREFETCHING = "a[href^='/'][data-surface], a.projectgrid-item, a[href^='/work/']";

const OUT_MS = 200;
const IN_MS = 300;

/* How long to wait for a page that never comes before showing the one that
   was there, in milliseconds. */
const GIVE_UP_MS = 8000;

/* Addresses the router does not serve as pages. */
const NOT_A_PAGE = /\.[a-z0-9]{2,5}$|^\/(studio|api)(\/|$)/i;

type Timer = ReturnType<typeof setTimeout>;

export default function PageTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const timers = useRef<{ go?: Timer; hide?: Timer; quit?: Timer }>({});

  /* Clear the surface off whatever page is there. The colour stays on the
     sheet until it is hidden: taking it off while the sheet is still partly
     opaque would show the page's own surface through the last of the fade,
     which is the flash this is all here to avoid. */
  const lift = () => {
    const el = ref.current;
    if (!el || el.style.display !== "block") return;
    clearTimeout(timers.current.quit);
    clearTimeout(timers.current.hide);
    const root = document.documentElement;
    root.removeAttribute("data-leaving");
    root.removeAttribute("data-leaving-ink");
    el.style.transitionDuration = `${IN_MS}ms`;
    el.style.opacity = "0";
    timers.current.hide = setTimeout(() => {
      el.style.display = "none";
      el.style.backgroundColor = "";
      root.style.removeProperty("--leaving-ink");
    }, IN_MS);
  };

  // The next page has arrived.
  useEffect(() => {
    lift();
  }, [pathname]);

  // A link to another page is followed.
  useEffect(() => {
    const pending = timers.current;

    /* The nav's ink for as long as the sheet is what it stands on: the ink
       that reads on the colour it is showing, which is also the ink it will
       be in on arrival (styles/components.css, Site nav). */
    function takeInk(surface: string | null, ink: string | null) {
      const root = document.documentElement;
      if (surface && ink) {
        root.style.setProperty("--leaving-ink", ink);
        root.setAttribute("data-leaving-ink", "");
      } else {
        root.style.removeProperty("--leaving-ink");
        root.removeAttribute("data-leaving-ink");
      }
    }

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/")) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // Same-page (or hash-only) navigation: no transition.
      if (url.pathname === window.location.pathname) return;
      if (NOT_A_PAGE.test(url.pathname)) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const el = ref.current;
      if (!el) return;

      /* The colour the page being gone to opens on, if it has one. Assigning
         a single style property cannot escape into another declaration, and
         a value the browser cannot parse as a colour is simply dropped. */
      const surface = anchor.getAttribute("data-surface");
      const ink = anchor.getAttribute("data-surface-ink");

      /* An ordinary link in the open menu is left to the menu. One with a
         colour to arrive on is not. */
      const menu = document.querySelector(".navigation[data-open]");
      if (menu && !surface) return;

      /* The link's own handlers still run; it just does not follow itself. */
      event.preventDefault();
      const to = url.pathname + url.search + url.hash;
      router.prefetch(to);

      const root = document.documentElement;
      el.style.backgroundColor = surface ?? "";

      clearTimeout(pending.go);
      clearTimeout(pending.hide);
      clearTimeout(pending.quit);
      el.style.display = "block";
      root.setAttribute("data-leaving", "");

      const go = () => {
        router.push(to);
        pending.quit = setTimeout(lift, GIVE_UP_MS);
      };

      if (menu) {
        /* Nothing to fade: the menu is over the sheet until it goes up. */
        el.style.transitionDuration = "0ms";
        el.style.opacity = "1";
        window.dispatchEvent(new Event(NAV_CLOSE));
        pending.go = setTimeout(() => {
          takeInk(surface, ink);
          go();
        }, ms(getComputedStyle(root).getPropertyValue("--nav-close")));
        return;
      }

      takeInk(surface, ink);
      el.style.transitionDuration = `${OUT_MS}ms`;
      // Force a reflow so the opacity change transitions from where it is.
      void el.offsetHeight;
      el.style.opacity = "1";

      pending.go = setTimeout(go, OUT_MS);
    }

    /* Fetch what the pointer is on, so the click has nothing to wait for.
       `capture` because these events do not bubble, and focus as well as
       hover so that a visitor on a keyboard gets the same head start. */
    function onPoint(event: Event) {
      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor || !anchor.matches(WORTH_PREFETCHING)) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || NOT_A_PAGE.test(href)) return;
      if (href === window.location.pathname) return;
      router.prefetch(href);
    }

    /* On the way down, so this is asked before the link is. */
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerenter", onPoint, true);
    document.addEventListener("focusin", onPoint, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerenter", onPoint, true);
      document.removeEventListener("focusin", onPoint, true);
      clearTimeout(pending.go);
      clearTimeout(pending.hide);
      clearTimeout(pending.quit);
    };
    // lift only reads refs; the router is the same router throughout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  return (
    <div className="custom-code">
      <div
        ref={ref}
        className="page-transition"
        style={{
          display: "none",
          opacity: 0,
          top: 0,
          left: 0,
          pointerEvents: "none",
          transition: `opacity ${OUT_MS}ms ease-out`,
        }}
        aria-hidden="true"
      />
    </div>
  );
}
