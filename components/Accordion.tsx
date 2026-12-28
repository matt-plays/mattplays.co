"use client";

import { useId, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";

/**
 * Accordion -- a list of rows that open (.Accordion-Item, 3157:7865, as the
 * About page's Values use it).
 *
 * A row is a marker, a title and a toggle; under it, a body that is shown
 * when the row is open. The marker is a small triangle in a colour of the
 * row's own: it points at the title while the row is shut, and turns about
 * its own centre to point down at the body when it opens. The title does
 * not move or change. The toggle is a plus that loses its upright and
 * becomes a minus.
 *
 * One row is open at a time, and the open one can be shut, leaving none.
 *
 * The whole header is the button, so the target is the width of the row; the
 * toggle drawn at its end is decoration. Each body is a region named by its
 * header, and is inert while it is shut so nothing inside it can be reached.
 *
 * An open row is shut by a click anywhere in it, body included. That is a
 * convenience for a pointer and nothing else: the header is still the one
 * control, for the keyboard and for assistive tech. A click that ends a
 * selection of the body's words, or that is on a link in it, is left alone.
 *
 * All of the motion is in styles/sections.css (Accordion).
 */

export interface AccordionItem {
  title: string;
  body: ReactNode;
  /** The marker's colour. */
  color?: string;
}

export interface AccordionProps {
  items: AccordionItem[];
  /** Which row starts open; null for none. */
  defaultOpen?: number | null;
}

export default function Accordion({ items, defaultOpen = 0 }: AccordionProps) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const id = useId();

  const shutFromBody = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("a, button")) return;
    if (window.getSelection()?.toString()) return;
    setOpen(null);
  };

  return (
    <div className="accordion">
      {items.map((item, i) => {
        const isOpen = open === i;
        const trigger = `${id}-trigger-${i}`;
        const panel = `${id}-panel-${i}`;
        return (
          <div
            key={item.title}
            className="accordion__item"
            data-open={isOpen ? "" : undefined}
            style={item.color ? ({ "--accordion-marker": item.color } as CSSProperties) : undefined}
          >
            <h3 className="accordion__heading">
              <button
                type="button"
                id={trigger}
                className="accordion__trigger"
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span className="accordion__marker" aria-hidden="true">
                  <svg viewBox="0 0 14 16" fill="none" focusable="false" preserveAspectRatio="xMidYMid meet">
                    <path
                      d="M13.5 7.13397C14.1667 7.51887 14.1667 8.48112 13.5 8.86602L1.5 15.7942C0.833333 16.1791 0 15.698 0 14.9282V1.0718C0 0.301996 0.833333 -0.17913 1.5 0.20577L13.5 7.13397Z"
                      fill="currentColor"
                    />
                  </svg>
                </span>
                <span className="site-subhead accordion__title">{item.title}</span>
                <span className="icon-button icon-button--outline icon-button--sm accordion__toggle" aria-hidden="true">
                  <svg
                    className="icon-button__icon"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.25}
                    strokeLinecap="square"
                    focusable="false"
                  >
                    <path d="M3.5 8H12.5" />
                    <path className="accordion__upright" d="M8 3.5V12.5" />
                  </svg>
                </span>
              </button>
            </h3>
            <div
              id={panel}
              className="accordion__panel"
              role="region"
              aria-labelledby={trigger}
              inert={!isOpen}
              onClick={isOpen ? shutFromBody : undefined}
            >
              <div className="accordion__panel-inner">
                <p className="site-body-xs accordion__body">{item.body}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
