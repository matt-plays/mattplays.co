"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { MorphText } from "./MorphText";
import { clamp, cx, parseNumber, snap } from "./utils";

export interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Formats the displayed value, e.g. (v) => `${v}%`. */
  format?: (value: number) => string;
  /** Turns typed text back into a number. Defaults to the first number found. */
  parse?: (text: string) => number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
}

/** Shift slows a drag to this share of the pointer distance. */
const FINE_RATIO = 0.1;
/** Shift multiplies a keyboard step by this. */
const COARSE_STEPS = 10;

export function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  format = String,
  parse = parseNumber,
  onChange,
  disabled = false,
  className,
}: SliderRowProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ lastX: number; raw: number } | null>(null);
  const skipBlurCommit = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const editing = draft !== null;

  const span = max - min;
  const fraction = span > 0 ? clamp((value - min) / span, 0, 1) : 0;

  const emit = (raw: number) => {
    const next = snap(raw, min, max, step);
    if (next !== value) onChange(next);
  };

  // ----- Pointer: the whole row is the track -----

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || editing || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("[data-tp-slider-value]")) return;

    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);

    // A plain press jumps to the pointer. With Shift held the value stays
    // put, so a fine adjustment starts from where it already is.
    const raw = event.shiftKey ? value : min + clamp((event.clientX - rect.left) / rect.width, 0, 1) * span;
    drag.current = { lastX: event.clientX, raw };
    setDragging(true);
    if (!event.shiftKey) emit(raw);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - state.lastX;
    state.lastX = event.clientX;
    state.raw = clamp(state.raw + (dx / rect.width) * span * (event.shiftKey ? FINE_RATIO : 1), min, max);
    emit(state.raw);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // ----- Keyboard -----

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || editing) return;
    const amount = step * (event.shiftKey ? COARSE_STEPS : 1);
    let next: number | null = null;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        next = value + amount;
        break;
      case "ArrowLeft":
      case "ArrowDown":
        next = value - amount;
        break;
      case "PageUp":
        next = value + step * COARSE_STEPS;
        break;
      case "PageDown":
        next = value - step * COARSE_STEPS;
        break;
      case "Home":
        next = min;
        break;
      case "End":
        next = max;
        break;
      case "Enter":
        event.preventDefault();
        startEditing();
        return;
      default:
        return;
    }

    event.preventDefault();
    emit(next);
  };

  // ----- Direct entry -----

  const startEditing = () => {
    if (disabled) return;
    skipBlurCommit.current = false;
    setDraft(String(value));
  };

  const stopEditing = (commit: boolean) => {
    if (commit && draft !== null) {
      const parsed = parse(draft);
      if (Number.isFinite(parsed)) emit(parsed);
    }
    setDraft(null);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation();
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    skipBlurCommit.current = true;
    stopEditing(event.key === "Enter");
    rootRef.current?.focus();
  };

  const text = format(value);

  return (
    <div
      ref={rootRef}
      className={cx("tp-row tp-slider", className)}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={text}
      aria-orientation="horizontal"
      aria-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      data-editing={editing || undefined}
      style={{ "--tp-slider-fraction": fraction } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
    >
      <span className="tp-slider-fill" aria-hidden="true">
        <span className="tp-slider-handle" />
      </span>
      <span className="tp-label tp-slider-label" aria-hidden="true">
        {label}
      </span>
      {editing ? (
        <input
          className="tp-slider-input tp-value-xs"
          data-tp-slider-value=""
          type="text"
          inputMode="decimal"
          aria-label={label}
          value={draft}
          autoFocus
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={onInputKeyDown}
          onBlur={() => {
            if (!skipBlurCommit.current) stopEditing(true);
          }}
        />
      ) : (
        <button
          type="button"
          className="tp-slider-value tp-value-xs"
          data-tp-slider-value=""
          tabIndex={-1}
          aria-hidden="true"
          onClick={startEditing}
        >
          <MorphText>{text}</MorphText>
        </button>
      )}
    </div>
  );
}
