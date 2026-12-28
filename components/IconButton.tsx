import type { ComponentPropsWithoutRef, ReactNode } from "react";

/**
 * Up-and-to-the-right arrow, 20px. The path is traced from the 2026 icon set
 * (the icon the Figma project card hands its Icon Button), drawn with
 * `currentColor` so it inherits the control's ink and flips with the mode.
 */
export function ArrowUpRightIcon({ className = "icon-button__icon" }: { className?: string } = {}) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14.375 5C14.72 5.00018 15 5.27993 15 5.625V12.708C15 13.0531 14.72 13.3328 14.375 13.333C14.03 13.3328 13.75 13.0531 13.75 12.708V7.13379L6.06738 14.8164C5.82331 15.0605 5.42669 15.0605 5.18262 14.8164C4.93908 14.5723 4.93887 14.1765 5.18262 13.9326L12.8652 6.25H7.29199C6.94681 6.25 6.66699 5.97018 6.66699 5.625C6.66699 5.27982 6.94681 5 7.29199 5H14.375Z" />
    </svg>
  );
}

/**
 * A chain link that has come apart, for a link that no longer goes anywhere.
 * The icon set's broken-chain-link-3 (outline, 1.5, square), drawn on its own
 * 24 grid in `currentColor`.
 */
export function BrokenLinkIcon({ className = "icon-button__icon" }: { className?: string } = {}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M9.75024 5.52371L10.7167 4.55722C13.1264 2.14759 17.0331 2.14759 19.4428 4.55722C21.8524 6.96684 21.8524 10.8736 19.4428 13.2832L18.4741 14.2519" />
      <path d="M14.2478 18.4782L13.2832 19.4428C10.8736 21.8524 6.96684 21.8524 4.55722 19.4428C2.1476 17.0331 2.14759 13.1264 4.55722 10.7168L5.52886 9.74512" />
      <path d="M3.8 6.36211L1.75 5.84961" />
      <path d="M6.36248 3.8L5.84998 1.75" />
      <path d="M20.2 17.6377L22.25 18.1502" />
      <path d="M17.6375 20.2002L18.15 22.2502" />
    </svg>
  );
}

/**
 * A tick, on the 18 grid the checked list draws it on (Figma 3814:40384): the
 * file's own path and its 1.5 square-capped stroke, in `currentColor`.
 */
export function CheckIcon({ className = "icon-button__icon" }: { className?: string } = {}) {
  return (
    <svg
      className={className}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4.5 10.6125L7.52406 13.5L13.5 5.25" />
    </svg>
  );
}

/**
 * The Figma component's styles are Primary / Secondary / Outlined. They are
 * named to match components/Button.tsx instead, so the codebase keeps one
 * button vocabulary and both controls read from the same `--button-*` tokens.
 */
type Variant = "solid" | "secondary" | "outline" | "recessed";

/**
 * The control's three sizes, each a padding round an icon:
 *
 *   md  12 round 20  = 44   the default, and the smallest touch target
 *   sm   8 round 16  = 32   Figma's Small: a row's own arrow or toggle
 *   xs   4 round 18  = 26   a marker in running copy (the checked list).
 *                           Those are its numbers beside 21px type; it is set
 *                           in ems, so it scales with the copy it sits in
 *
 * sm and xs are under the 44px touch target, so they belong on decoration and
 * on rows that are themselves the target -- not on a control that stands alone.
 * The numbers live in styles/components.css (.icon-button--sm / --xs).
 */
export type IconButtonSize = "md" | "sm" | "xs";

/** The classes for an icon button drawn by hand, on an element of its own. */
export function iconButtonClass(
  variant: Variant = "solid",
  size: IconButtonSize = "md",
  className?: string,
) {
  return [
    "icon-button",
    `icon-button--${variant}`,
    size === "md" ? null : `icon-button--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

type SharedProps = {
  variant?: Variant;
  size?: IconButtonSize;
  /** The icon. Defaults to the up-right arrow the design ships it with. */
  children?: ReactNode;
  className?: string;
};

/**
 * `label` is required on every interactive form: the control is icon-only, so
 * it has no text to name it, and the Figma component's own note says to give
 * it an accessible label in code.
 */
type LabelledProps = SharedProps & { label: string; decorative?: false };

type ButtonElementProps = LabelledProps &
  Omit<ComponentPropsWithoutRef<"button">, keyof LabelledProps> & { href?: undefined };

type AnchorElementProps = LabelledProps &
  Omit<ComponentPropsWithoutRef<"a">, keyof LabelledProps> & { href: string };

/**
 * An arrow that sits inside an enclosing link — a project card, say. It must
 * not be a nested interactive element, and the link around it already carries
 * the accessible name, so this form renders an inert, hidden <span> and takes
 * no label.
 */
type DecorativeProps = SharedProps & {
  decorative: true;
  label?: undefined;
  href?: undefined;
};

export type IconButtonProps = ButtonElementProps | AnchorElementProps | DecorativeProps;

/**
 * IconButton — the circular icon-only control from the 2026 library
 * (Figma "Icon Button", 2771:6343, which replaces the old Slider Arrow).
 *
 * 12px of padding around a 20px icon gives the 44px control the design draws,
 * which is also the smallest comfortable touch target. Both are fixed rather
 * than fluid: this control is sized by its icon, not by a text step. `size`
 * picks one of the two smaller pairs (see IconButtonSize).
 *
 * Colour is entirely semantic tokens, so every variant is correct in light and
 * dark without a mode branch here — the same arrangement as Button.
 */
export default function IconButton(props: IconButtonProps) {
  const { variant = "solid", size = "md", children, className } = props;
  const cls = iconButtonClass(variant, size, className);
  const icon = children ?? <ArrowUpRightIcon />;

  if (props.decorative) {
    return (
      <span className={cls} aria-hidden="true">
        {icon}
      </span>
    );
  }

  if (props.href !== undefined) {
    const {
      variant: _v,
      size: _s,
      children: _c,
      className: _cn,
      label,
      decorative: _d,
      ...anchorProps
    } = props;
    return (
      <a className={cls} aria-label={label} {...anchorProps}>
        {icon}
      </a>
    );
  }

  const {
    variant: _v,
    size: _s,
    children: _c,
    className: _cn,
    label,
    decorative: _d,
    type = "button",
    ...buttonProps
  } = props;
  return (
    <button className={cls} type={type} aria-label={label} {...buttonProps}>
      {icon}
    </button>
  );
}
