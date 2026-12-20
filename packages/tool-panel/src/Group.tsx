import type { ReactNode } from "react";
import { cx } from "./utils";

export interface GroupProps {
  children?: ReactNode;
  className?: string;
}

/** Rows stacked with 1px dividers and a small radius. */
export function Group({ children, className }: GroupProps) {
  return <div className={cx("tp-group", className)}>{children}</div>;
}

export interface NestedProps {
  /** Usually the value of the toggle directly above. Renders nothing when false. */
  open: boolean;
  children?: ReactNode;
  className?: string;
}

/** A group indented under the row above it. Place it inside a Group. */
export function Nested({ open, children, className }: NestedProps) {
  if (!open) return null;
  return (
    <div className={cx("tp-nested", className)}>
      <div className="tp-group">{children}</div>
    </div>
  );
}

export interface HintProps {
  children?: ReactNode;
  className?: string;
}

/** Helper text under a group. */
export function Hint({ children, className }: HintProps) {
  return <p className={cx("tp-hint tp-text-xs", className)}>{children}</p>;
}
