"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * The footer, held at the bottom of the window underneath the page. The page
 * (.site-body) scrolls over it like a sheet, and once the last section has
 * gone by the footer is simply there, already in place.
 *
 * The holding is one line of CSS -- position: sticky; bottom: 0 -- and lives
 * in styles/components.css. All this does is decide whether to switch it on:
 * a footer taller than the window would keep its top out of reach for ever,
 * so on a short window, or a phone where the footer stacks tall, it stays an
 * ordinary footer at the end of the page.
 */
export default function RevealFooter({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setFits(el.offsetHeight <= window.innerHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div ref={ref} className="site-footer" data-reveal={fits ? "" : undefined}>
      {children}
    </div>
  );
}
