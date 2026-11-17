"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import HoverTag from "@/components/HoverTag";
import Mark from "@/components/Mark";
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

  return (
    <div className="navigation hero-casestudy--nav">
      <div
        data-collapse="medium"
        data-animation="default"
        data-duration="600"
        role="banner"
        className="navbar w-nav"
      >
        <div className="container-width w-container">
          <div className="nav-items">
            <Link
              href="/"
              aria-current={isHome ? "page" : undefined}
              className={`brand w-nav-brand${isHome ? " w--current" : ""}`}
            >
              <Mark className="nav-logo" label="Matt Plays home" />
            </Link>
            <nav
              role="navigation"
              className="nav-menu w-nav-menu"
              {...(open ? { "data-nav-menu-open": "" } : {})}
            >
              {/* Nav Links (2509:9070): centred between the mark and the mode
                  switch on a wide screen, stacked in the panel on a narrow one. */}
              <div className="nav-links">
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
                          className={`nav-link disabled size-sm site-label w-nav-link${openClass}`}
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
                      className={`nav-link size-sm site-label w-nav-link${isCurrent ? " w--current" : ""}${openClass}`}
                    >
                      {label}
                    </Link>
                  );
                })}
              </div>
              {/* Button Group (3003:10638): the mode switch, alone. Last in the
                  menu, so it collapses into the mobile panel with the links
                  rather than crowding the bar beside the hamburger. */}
              <div className="nav-actions">
                <ThemeToggle />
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
        </div>
      </div>
    </div>
  );
}
