/**
 * The first load's order: the nav, then the headline, then everything under
 * it.
 *
 * Nothing on a page can be put in order until the nav is ready to be seen --
 * its type in its own faces, its mark fetched, its buttons drawn -- and that
 * is only known once the page is running. So the document says where it is
 * in an attribute on <html>:
 *
 *   data-load="wait"  set before first paint, by the script in
 *                     app/layout.tsx. The nav is held unseen, the headline
 *                     has not started, and what is under it is waiting
 *   data-load="go"    the nav is ready (components/Nav.tsx) and is coming
 *                     in. The headline starts a beat behind it, and the rest
 *                     behind the headline (styles/sections.css, Page
 *                     entrance)
 *   (none)            every page after the first. The nav is simply there,
 *                     and each page's headline and content come in on their
 *                     own, with no nav to wait for
 *
 * If the page never runs, the script that set "wait" moves it to "go" by
 * itself after a couple of seconds, so nothing is left unseen.
 */

/** Fired on the window when the first load is let go. */
export const ARRIVED = "site:arrived";

const page = () => document.documentElement;

/** False only while a first load is still being held. */
export function hasArrived() {
  return page().getAttribute("data-load") !== "wait";
}

/** Let the first load go. Does nothing if it has gone already. */
export function arrive() {
  if (hasArrived()) return;
  page().setAttribute("data-load", "go");
  window.dispatchEvent(new Event(ARRIVED));
}

/** The first page has been left: from here on there is nothing to wait for. */
export function settle() {
  arrive();
  page().removeAttribute("data-load");
}

/**
 * Run something once the first load has been let go: straight away on any
 * later page. Returns a way to call it off.
 */
export function whenArrived(run: () => void) {
  if (hasArrived()) {
    run();
    return () => {};
  }
  window.addEventListener(ARRIVED, run, { once: true });
  return () => window.removeEventListener(ARRIVED, run);
}
