import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";

/**
 * LineField -- a field that is only a line (Input, Style=Line, in the file's
 * UI Elements beside the pill Input).
 *
 * The label is in the field, where a placeholder would be, at the size of
 * what will be typed. Give the field the focus, or anything to hold, and the
 * label draws back to two thirds of its size and goes up above the line the
 * value is written on. Nothing else is drawn: no box, no fill, one rule
 * underneath.
 *
 *   resting   the label on the line, a hairline under it
 *   hover     the hairline in ink
 *   focus     the label up; the rule in ink, and three times the weight
 *   filled    the label up; the hairline as it was
 *   error     the rule in the error colour, and a line under it saying why
 *   disabled  everything in the disabled colours
 *
 * The label moving is CSS alone: the field has a placeholder of one space,
 * so `:placeholder-shown` says whether it is empty (styles/components.css,
 * Line field). So this is a server component, and works before the page
 * runs.
 *
 * `multiline` is the same field as a textarea, which grows with what is
 * written in it.
 */

type Shared = {
  label: ReactNode;
  /** Said under the field, in the error colour; also marks the field invalid. */
  error?: string | null;
  /** Adds "(optional)" after the label. */
  optional?: boolean;
  className?: string;
};

type InputProps = Shared &
  Omit<ComponentPropsWithoutRef<"input">, keyof Shared | "placeholder"> & { multiline?: false };

type AreaProps = Shared &
  Omit<ComponentPropsWithoutRef<"textarea">, keyof Shared | "placeholder"> & { multiline: true };

export type LineFieldProps = InputProps | AreaProps;

export default function LineField(props: LineFieldProps) {
  const auto = useId();
  const { label, error, optional, className, id = auto, multiline, ...rest } = props;
  const errorId = `${id}-error`;
  const shared = {
    id,
    className: "line-field__control",
    /* One space: never seen, and what tells the stylesheet the field is empty. */
    placeholder: " ",
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? errorId : undefined,
  };

  return (
    <div className={["line-field", className].filter(Boolean).join(" ")}>
      {multiline ? (
        <textarea rows={1} {...(rest as ComponentPropsWithoutRef<"textarea">)} {...shared} />
      ) : (
        <input type="text" {...(rest as ComponentPropsWithoutRef<"input">)} {...shared} />
      )}
      <label className="line-field__label" htmlFor={id}>
        {label}
        {optional ? <span className="line-field__optional"> (optional)</span> : null}
      </label>
      {error ? (
        <p className="site-body-xs line-field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
