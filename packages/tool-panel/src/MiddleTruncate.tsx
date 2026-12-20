import { cx } from "./utils";

export interface MiddleTruncateProps {
  text: string;
  /** Characters kept at the end, so a file extension stays visible. */
  tailLength?: number;
  className?: string;
}

/**
 * Truncates in the middle: the start gives way to an ellipsis and the last
 * few characters always stay. Both halves stay in the DOM, so the full text
 * is still read out, copied and found.
 */
export function MiddleTruncate({ text, tailLength = 12, className }: MiddleTruncateProps) {
  const cut = Math.max(0, text.length - Math.max(0, tailLength));
  return (
    <span className={cx("tp-middle", className)} title={text}>
      <span className="tp-middle-head">{text.slice(0, cut)}</span>
      <span className="tp-middle-tail">{text.slice(cut)}</span>
    </span>
  );
}
