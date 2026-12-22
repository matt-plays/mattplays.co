"use client";

import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

/**
 * CopyLink -- a link that copies what it would have opened.
 *
 * It is the footer's and the menu's Email: point at it and a copy icon the
 * height of the word slides out from behind it, left to right; follow it and
 * the address is on the clipboard, the word says so for a moment, and the
 * icon is a tick.
 *
 * It is still a link to the address underneath. Where the clipboard cannot
 * be written to -- an old browser, a page that is not secure, a refusal --
 * it does what a mailto link does.
 *
 * The two icons are the icon set's square-behind-square-1 (copy) and
 * checkmark-1, outline with square ends, on their own 24 grid. They are
 * drawn at 2 rather than the set's 1.5: at the height of a 12px word a 1.5
 * line is under a pixel.
 */

/* How long it says "Copied", in milliseconds. */
const SAID_FOR = 1800;

export interface CopyLinkProps {
  /** What goes on the clipboard. */
  value: string;
  /** Where the link goes if it cannot copy: a mailto address. */
  href: string;
  /** For assistive tech: what will be copied, e.g. "email address". */
  what?: string;
  className?: string;
  children: ReactNode;
}

export default function CopyLink({ value, href, what = "email address", className, children }: CopyLinkProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), SAID_FOR);
    return () => clearTimeout(timer);
  }, [copied]);

  function copy(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!navigator.clipboard?.writeText) return;
    event.preventDefault();
    navigator.clipboard.writeText(value).then(
      () => setCopied(true),
      () => {
        window.location.href = href;
      },
    );
  }

  return (
    <a
      href={href}
      className={["copy-link", className].filter(Boolean).join(" ")}
      data-copied={copied ? "" : undefined}
      aria-label={`Copy ${what}: ${value}`}
      onClick={copy}
    >
      <span className="copy-link__label">{copied ? "Copied" : children}</span>
      <span className="copy-link__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="square" focusable="false">
          {copied ? (
            <path d="M4.75 12.7768L10 19.25L19.25 4.75" />
          ) : (
            <>
              <path d="M15.25 8.75V2.75H2.75V15.25H8.75" />
              <path d="M8.75 8.75H21.25V21.25H8.75V8.75Z" />
            </>
          )}
        </svg>
      </span>
      <span className="sr-only" role="status">
        {copied ? `Copied ${what}` : ""}
      </span>
    </a>
  );
}
