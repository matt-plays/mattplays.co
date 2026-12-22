import type { ComponentPropsWithoutRef, ReactNode } from "react";

/**
 * Checkbox (2772:6335) and Chip (2772:6265), as the file's UI Elements draw
 * them. Both are a real checkbox with its label: the checkbox a 20 square
 * that fills with ink and takes a tick, the chip a pill that fills with ink
 * when it is chosen. Their states are the field's own -- :hover, :checked,
 * :focus-visible, :disabled -- in styles/components.css (Checkbox, Chip).
 */

type Props = Omit<ComponentPropsWithoutRef<"input">, "type" | "children"> & {
  children: ReactNode;
};

export default function Checkbox({ children, className, ...input }: Props) {
  return (
    <label className={["checkbox", className].filter(Boolean).join(" ")}>
      <input type="checkbox" className="checkbox__input" {...input} />
      <span className="checkbox__label">{children}</span>
    </label>
  );
}

/** One choice among a few, as a pill. Several can be chosen at once. */
export function Chip({ children, className, ...input }: Props) {
  return (
    <label className={["chip", className].filter(Boolean).join(" ")}>
      <input type="checkbox" className="chip__input" {...input} />
      <span className="chip__label">{children}</span>
    </label>
  );
}
