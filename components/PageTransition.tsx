"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * The way from one page to the next.
 *
 * STORYBOARD
 *
 *     0ms   a link to another page is followed. The page fades out to the
 *           page's own surface, under the nav, which stays where it is
 *   200ms   the page is gone, and only now is the next one asked for (it
 *           has been fetched in the meantime)
 *  arrival  the surface clears off the new page over 300ms, as that page's
 *           headline starts and what is under it comes up after (styles/
 *           sections.css, Page entrance)
 *
 * The surface is the ported `.page-transition` overlay: a sheet in the
 * page's colour, laid over the page and under the nav (styles/components.css,
 * Site nav). <html data-leaving> is on for as long as it is, so the nav can
 * take the page's ink while it stands on it.
 *
 * To fade first and go second, the click is taken before the link gets it:
 * the link is stopped from following itself, and the router is sent there
 * when the fade is done. Anything this cannot do properly is left to follow
 * itself, at once -- a new tab, a download, a file, the studio, a link
 * within the page. So is every link while the menu is open (the menu is the
 * cover there), and every link for a visitor who has asked for less motion.
 */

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

  /* Clear the surface off whatever page is there. */
  const lift = () => {
    const el = ref.current;
    if (!el || el.style.display !== "block") return;
    clearTimeout(timers.current.quit);
    clearTimeout(timers.current.hide);
    document.documentElement.removeAttribute("data-leaving");
    el.style.transitionDuration = `${IN_MS}ms`;
    el.style.opacity = "0";
    timers.current.hide = setTimeout(() => {
      el.style.display = "none";
    }, IN_MS);
  };

  // The next page has arrived.
  useEffect(() => {
    lift();
  }, [pathname]);

  // A link to another page is followed.
  useEffect(() => {
    const pending = timers.current;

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
      if (document.querySelector(".navigation[data-open]")) return;

      const el = ref.current;
      if (!el) return;

      /* The link's own handlers still run; it just does not follow itself. */
      event.preventDefault();
      const to = url.pathname + url.search + url.hash;
      router.prefetch(to);

      clearTimeout(pending.go);
      clearTimeout(pending.hide);
      clearTimeout(pending.quit);
      el.style.display = "block";
      el.style.transitionDuration = `${OUT_MS}ms`;
      // Force a reflow so the opacity change transitions from where it is.
      void el.offsetHeight;
      el.style.opacity = "1";
      document.documentElement.setAttribute("data-leaving", "");

      pending.go = setTimeout(() => {
        router.push(to);
        pending.quit = setTimeout(lift, GIVE_UP_MS);
      }, OUT_MS);
    }

    /* On the way down, so this is asked before the link is. */
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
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
