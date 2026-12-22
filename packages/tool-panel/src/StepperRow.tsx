"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { IconMinus, IconPlus } from "./icons";
import { cx, parseNumber, snap } from "./utils";

export interface StepperRowProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (value: number) => string;
  decrementLabel?: string;
  incrementLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function StepperRow({
  label,
  value,
  onChange,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  format = String,
  decrementLabel = "Decrease",
  incrementLabel = "Increase",
  disabled,
  className,
}: StepperRowProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  const emit = (raw: number) => {
    // The grid is anchored at min when it is finite, else at zero.
    const next = snap(raw, min, max, step, Number.isFinite(min) ? min : 0);
    if (next !== value) onChange(next);
  };

  const commitDraft = () => {
    if (draft === null) return;
    const parsed = parseNumber(draft);
    if (Number.isFinite(parsed)) emit(parsed);
    setDraft(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitDraft();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setDraft(null);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      setDraft(null);
      emit(value + (event.key === "ArrowUp" ? step : -step) * (event.shiftKey ? 10 : 1));
    }
  };

  return (
    <div className={cx("tp-row tp-stepper-row", className)}>
      <label className="tp-label" htmlFor={id}>
        {label}
      </label>
      <div className="tp-trailing tp-stepper">
        <button
          type="button"
          className="tp-icon-button"
          aria-label={`${decrementLabel} ${label}`}
          disabled={disabled || value <= min}
          onClick={() => emit(value - step)}
        >
          <IconMinus />
        </button>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          role="spinbutton"
          aria-valuenow={value}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          className="tp-field tp-stepper-field tp-value-xs"
          value={draft ?? format(value)}
          disabled={disabled}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onBlur={commitDraft}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          className="tp-icon-button"
          aria-label={`${incrementLabel} ${label}`}
          disabled={disabled || value >= max}
          onClick={() => emit(value + step)}
        >
          <IconPlus />
        </button>
      </div>
    </div>
  );
}
