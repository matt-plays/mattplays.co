import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { IconReset } from "./icons";
import { cx } from "./utils";

export type PanelTheme = "light" | "dark";

export interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  /** Width in px, or any CSS length. Defaults to 320px. */
  width?: number | string;
  /** Sets data-tp-theme. Omit to inherit the theme from an ancestor. */
  theme?: PanelTheme;
  children?: ReactNode;
}

export function Panel({ width, theme, className, style, children, ...rest }: PanelProps) {
  const panelStyle =
    width === undefined
      ? style
      : ({
          ...style,
          "--tp-panel-width": typeof width === "number" ? `${width}px` : width,
        } as CSSProperties);

  return (
    <div {...rest} className={cx("tp-panel", className)} data-tp-theme={theme} style={panelStyle}>
      {children}
    </div>
  );
}

export interface PanelHeaderProps {
  title: ReactNode;
  /** Shows the reset-all action when provided. */
  onReset?: () => void;
  /** Accessible name for the reset action. */
  resetLabel?: string;
  className?: string;
}

export function PanelHeader({ title, onReset, resetLabel = "Reset all", className }: PanelHeaderProps) {
  return (
    <div className={cx("tp-panel-header", className)}>
      <p className="tp-panel-title tp-button-md">{title}</p>
      {onReset ? (
        <button type="button" className="tp-icon-button" aria-label={resetLabel} title={resetLabel} onClick={onReset}>
          <IconReset />
        </button>
      ) : null}
    </div>
  );
}

export interface PanelFooterProps {
  children?: ReactNode;
  className?: string;
}

/** Bottom slot for actions; adds the gap that separates them from the rows. */
export function PanelFooter({ children, className }: PanelFooterProps) {
  return <div className={cx("tp-panel-footer", className)}>{children}</div>;
}
