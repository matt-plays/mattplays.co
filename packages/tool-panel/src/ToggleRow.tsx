import { cx } from "./utils";

export interface ToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/** The whole row is the switch. */
export function ToggleRow({ label, checked, onChange, disabled, className }: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      className={cx("tp-row tp-toggle", className)}
      onClick={() => onChange(!checked)}
    >
      <span className="tp-label">{label}</span>
      <span className="tp-switch" aria-hidden="true" />
    </button>
  );
}
