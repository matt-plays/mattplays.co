"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Button from "@/components/Button";
import HoverTag from "@/components/HoverTag";
import ThemeToggle from "@/components/ThemeToggle";
import type { NavLinkItem } from "@/sanity/lib/types";

export interface NavProps {
  navLinks?: NavLinkItem[] | null;
}

/*
 * Fallback links, used only when siteSettings has none. These now mirror the
 * 2026 design — Work / Info / Blog / Shop, with Changelog moved to the
 * footer's Explore column.
 *
 * NOTE: siteSettings DOES define navLinks today (Work / Info / Changelog), so
 * this list does not render on the live site. Adding Blog to the nav is a
 * content edit in the Studio, not a code change.
 */
const FALLBACK_LINKS: NavLinkItem[] = [
  { label: "Work", href: "/work" },
  { label: "Info", href: "/info" },
  { label: "Blog", href: "/blog" },
  { label: "Shop", href: "/shop" },
];

/** The id of the home page's Select work section (components/home/WorkZigzag). */
const SELECT_WORK = "select-work";

function normalizePath(path: string) {
  return path !== "/" && path.endsWith("/") ? path.slice(0, -1) : path;
}

export default function Nav({ navLinks }: NavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = navLinks?.length ? navLinks : FALLBACK_LINKS;
  const current = normalizePath(pathname);

  // Close the mobile menu whenever navigation completes.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isHome = current === "/";

  /* Scroll rather than jump, unless the visitor has asked for less motion.
     The hash is still written, so the place can be linked to and Back works. */
  const toSelectWork = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(SELECT_WORK);
    if (!target) return;
    event.preventDefault();
    setOpen(false);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    window.history.pushState(null, "", `#${SELECT_WORK}`);
  };

  return (
    <div className="navigation hero-casestudy--nav">
      <div
        data-collapse="medium"
        data-animation="default"
        data-duration="600"
        role="banner"
        className="navbar w-nav"
      >
        <div className="spacer-m"></div>
        <div className="container-width w-container">
          <div className="nav-items">
            <Link
              href="/"
              aria-current={isHome ? "page" : undefined}
              className={`brand w-nav-brand${isHome ? " w--current" : ""}`}
            >
              {/* Webflow parity: animated gif logo, plain img */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/Portfolio-Logo.gif"
                width={270}
                alt="Matt Plays home"
                className="nav-logo"
              />
            </Link>
            <nav
              role="navigation"
              className="nav-menu w-nav-menu"
              {...(open ? { "data-nav-menu-open": "" } : {})}
            >
              {links.map((link) => {
                const href = link.href ?? "#";
                const label = link.label ?? "";
                const isCurrent = normalizePath(href) === current;
                const openClass = open ? " w--nav-link-open" : "";

                if (link.comingSoon) {
                  return (
                    <HoverTag key={label}>
                      <a
                        href="#"
                        onClick={(e) => e.preventDefault()}
                        className={`nav-link disabled size-sm w-nav-link${openClass}`}
                      >
                        {label}
                      </a>
                    </HoverTag>
                  );
                }

                return (
                  <Link
                    key={label}
                    href={href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`nav-link size-sm w-nav-link${isCurrent ? " w--current" : ""}${openClass}`}
                  >
                    {label}
                  </Link>
                );
              })}
              {/* Button Group (3003:10638): the mode switch and the way into
                  the work. Last in the menu, so it collapses into the mobile
                  panel with the links rather than crowding the bar beside the
                  hamburger. */}
              <div className="nav-actions">
                <ThemeToggle />
                {/* On the home page the work is further down the same page,
                    so this scrolls to it; anywhere else it goes to Work. */}
                {isHome ? (
                  <Button href={`#${SELECT_WORK}`} onClick={toSelectWork}>
                    Dig deeper
                  </Button>
                ) : (
                  <Button href="/work">Dig deeper</Button>
                )}
              </div>
            </nav>
            <button
              type="button"
              aria-label="Menu"
              aria-expanded={open}
              className={`menu-button w-nav-button${open ? " w--open" : ""}`}
              style={{ background: "none", border: 0 }}
              onClick={() => setOpen((value) => !value)}
            >
              <div className="icon w-icon-nav-menu"></div>
            </button>
          </div>
          <div className="spacer-m"></div>
        </div>
      </div>
    </div>
  );
}
