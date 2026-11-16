"use client";

import { useEffect, useState } from "react";
import IconButton from "@/components/IconButton";

type Theme = "light" | "dark";

/**
 * The sun the file gives the nav's Icon Button (2761:16247), from the Central
 * icon set MPDS re-exports. Drawn here in currentColor: MPDS's icon entry
 * needs the central-icons package, which this project does not have.
 */
function SunIcon() {
  return (
    <svg
      className="icon-button__icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M13.0936 6.90641C14.8021 8.61495 14.8021 11.3851 13.0936 13.0936C11.3851 14.8021 8.61495 14.8021 6.90641 13.0936C5.19786 11.3851 5.19786 8.61495 6.90641 6.90641C8.61495 5.19786 11.3851 5.19786 13.0936 6.90641Z" />
      <path d="M10 2.70833V2.5M10 17.5V17.2917M17.2917 10L17.5 10M2.5 10H2.70833M4.84401 4.84401L4.6967 4.6967M15.3033 15.3033L15.156 15.156M15.156 4.84402L15.3033 4.6967M4.69671 15.3033L4.84402 15.156" />
    </svg>
  );
}

/** Matches the key read by the no-flash script in app/layout.tsx. */
const STORAGE_KEY = "mp-theme";

function resolved(): Theme {
  const stored = (() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  })();
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * Light/dark switch: the Icon Button in the nav's button group.
 *
 * Renders nothing until mounted: the server has no way to know which mode the
 * browser will resolve to, so rendering a label before then guarantees a
 * hydration mismatch and a flash of the wrong one.
 */
export default function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(resolved());
    document.documentElement.setAttribute("data-theme-ready", "");

    /*
     * With no stored choice, theme.css follows prefers-color-scheme — which can
     * change while the page is open (macOS switching to dark at sunset). The
     * colours flip on their own; without this the label would not, and would
     * then offer the mode already showing. A stored choice wins, so re-resolve
     * rather than taking the event's own value.
     */
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setTheme(resolved());
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode — the choice just won't persist */
    }
  }

  if (theme === null) {
    // Placeholder keeps the layout from shifting once the real control arrives.
    return (
      <IconButton decorative variant="outline" className={className}>
        <SunIcon />
      </IconButton>
    );
  }

  return (
    <IconButton
      variant="outline"
      className={className}
      label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={theme === "dark"}
      onClick={toggle}
    >
      <SunIcon />
    </IconButton>
  );
}
