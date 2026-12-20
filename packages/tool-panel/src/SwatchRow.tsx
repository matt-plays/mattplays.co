"use client";

import { useId, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { cx } from "./utils";

export interface SwatchOption<T extends string = string> {
  value: T;
  /** Any CSS color. */
  color: string;
  /** Accessible name, also shown as the tooltip. */
  label: string;
}

export interface SwatchRowProps<T extends string = string> {
  label: string;
  value: T;
  options: ReadonlyArray<SwatchOption<T>>;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}

/** Pick one from a fixed set of colors. */
export function SwatchRow<T extends string = string>({
  label,
  value,
  options,
  onChange,
  disabled,
  className,
}: SwatchRowProps<T>) {
  const labelId = useId();
  const groupRef = useRef<HTMLDivElement>(null);
  const selectedIndex = options.findIndex((option) => option.value === value);
  // With no match, the first swatch takes the tab stop.
  const tabStop = selectedIndex === -1 ? 0 : selectedIndex;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = options.length - 1;
    let next: number;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = tabStop >= last ? 0 : tabStop + 1;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = tabStop <= 0 ? last : tabStop - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
      default:
        return;
    }

    event.preventDefault();
    const option = options[next];
    if (!option) return;
    onChange(option.value);
    groupRef.current?.querySelectorAll<HTMLButtonElement>("[role=radio]")[next]?.focus();
  };

  return (
    <div className={cx("tp-row tp-swatch-row", className)}>
      <span className="tp-label" id={labelId}>
        {label}
      </span>
      <div
        ref={groupRef}
        className="tp-trailing tp-swatches"
        role="radiogroup"
        aria-labelledby={labelId}
        onKeyDown={onKeyDown}
      >
        {options.map((option, index) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            className="tp-swatch"
            aria-checked={option.value === value}
            aria-label={option.label}
            title={option.label}
            tabIndex={index === tabStop ? 0 : -1}
            disabled={disabled}
            style={{ "--tp-swatch-color": option.color } as CSSProperties}
            onClick={() => onChange(option.value)}
          />
        ))}
      </div>
    </div>
  );
}
