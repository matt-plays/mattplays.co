"use client";

import { useId, useState, type ReactNode } from "react";
import { IconChevronDown, IconChevronRight } from "./icons";
import { MorphText } from "./MorphText";
import { cx } from "./utils";

export interface SectionProps {
  title: ReactNode;
  /** Controlled open state. Leave undefined to let the section manage it. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Short description of the values inside, shown while collapsed. */
  summary?: string;
  children?: ReactNode;
  className?: string;
}

export function Section({
  title,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  summary,
  children,
  className,
}: SectionProps) {
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  const bodyId = useId();

  const toggle = () => {
    const next = !open;
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };

  return (
    <div className={cx("tp-section", className)}>
      <button
        type="button"
        className="tp-section-header"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={toggle}
      >
        <span className="tp-section-title tp-button-sm">{title}</span>
        <span className="tp-section-trailing">
          {!open && summary ? <MorphText className="tp-section-summary tp-value-xs">{summary}</MorphText> : null}
          {open ? <IconChevronDown /> : <IconChevronRight />}
        </span>
      </button>
      <div id={bodyId} className="tp-section-body" hidden={!open}>
        {open ? children : null}
      </div>
    </div>
  );
}
