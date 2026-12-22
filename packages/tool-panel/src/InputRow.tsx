"use client";

import { useId } from "react";
import { MiddleTruncate } from "./MiddleTruncate";
import { cx } from "./utils";

export interface InputRowProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** "inline": label left, field right. "stacked": label above a full-width field. */
  layout?: "inline" | "stacked";
  /** Stacked only: a field that grows with its content and accepts line breaks. */
  multiline?: boolean;
  /**
   * Inline only: how a value too long for the field is cut while the field is
   * not focused. "middle" keeps the end visible, which suits file names.
   */
  truncate?: "end" | "middle";
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function InputRow({
  label,
  value,
  onChange,
  layout = "inline",
  multiline = false,
  truncate = "end",
  placeholder,
  disabled,
  className,
}: InputRowProps) {
  const id = useId();
  const stacked = layout === "stacked";
  const middle = !stacked && truncate === "middle";

  return (
    <div className={cx("tp-row tp-input-row", className)} data-layout={layout}>
      <label className={cx("tp-label", stacked && "tp-text-xs")} htmlFor={id}>
        {label}
      </label>
      {stacked && multiline ? (
        <textarea
          id={id}
          className="tp-field tp-field-stacked tp-text-sm"
          rows={1}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      ) : middle ? (
        <span className="tp-field-wrap tp-value-xs">
          <input
            id={id}
            type="text"
            className="tp-field tp-field-inline tp-value-xs"
            value={value}
            placeholder={placeholder}
            disabled={disabled}
            onChange={(event) => onChange(event.currentTarget.value)}
          />
          {/* Shown in place of the input's own text until the field is focused. */}
          <span className="tp-field-display" aria-hidden="true">
            <MiddleTruncate text={value} />
          </span>
        </span>
      ) : (
        <input
          id={id}
          type="text"
          className={cx("tp-field", stacked ? "tp-field-stacked tp-text-sm" : "tp-field-inline tp-value-xs")}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      )}
    </div>
  );
}
