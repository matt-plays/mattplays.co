"use client";

import { useEffect, useState } from "react";
import IconButton from "@/components/IconButton";

type Theme = "light" | "dark";

/*
 * Two suns, because the button says what it will do rather than what is on.
 *
 * In light mode it is the low sun the file gives the nav's Icon Button
 * (2761:16247) -- the mode you are in, with the rays still short. In dark
 * mode it is the high sun, rays out: the light the button would bring back.
 *
 * Both are drawn here in currentColor rather than imported. MPDS's icon
 * entry needs the central-icons package, which this project does not have.
 * They are copied from the MPDS - Icons sets at filled=off, stroke=1.5,
 * join=square, and left on the file's own 24 viewBox; .icon-button__icon
 * draws them at 20, where a 1.5 stroke lands at the same 1.25 the nav's
 * other icons have.
 */

/** sun-low, light-mode, day, today -- rays in, the mode you are in. */
function SunLowIcon() {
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

/** sun-high, light-mode, day, today -- rays out, the mode the button offers. */
function SunHighIcon() {
  return (
    <svg
      className="icon-button__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M15.7123 8.28769C17.7626 10.3379 17.7626 13.6621 15.7123 15.7123C13.6621 17.7626 10.3379 17.7626 8.28769 15.7123C6.23744 13.6621 6.23744 10.3379 8.28769 8.28769C10.3379 6.23744 13.6621 6.23744 15.7123 8.28769Z" />
      <path d="M12 3.25V0.75M12 23.25V20.75M20.75 12H23.25M0.75 12H3.25M5.81282 5.81282L4.04505 4.04505M19.955 19.955L18.1872 18.1872M18.1872 5.81282L19.955 4.04506M4.04506 19.955L5.81282 18.1872" />
    </svg>
  );
}

/** The key the no-flash script in app/layout.tsx reads when dark mode is on. */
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
 * Not mounted anywhere at the moment: dark mode is off until after launch
 * (MP-295, see app/layout.tsx).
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
        <SunLowIcon />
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
      {theme === "dark" ? <SunHighIcon /> : <SunLowIcon />}
    </IconButton>
  );
}
