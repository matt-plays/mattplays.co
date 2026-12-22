import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
  /** Leading icon, 16px. */
  icon?: ReactNode;
}

export function Button({ variant = "primary", icon, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button {...rest} type={type} className={cx("tp-button tp-button-sm", className)} data-variant={variant}>
      {icon}
      <span>{children}</span>
    </button>
  );
}
