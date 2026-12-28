import type { ReactNode } from "react";
import IconButton, { CheckIcon } from "@/components/IconButton";

/**
 * CheckList -- a list of things done (Figma 3814:40396). Each item is a tick
 * in an extra-small recessed Icon Button, then its copy.
 *
 * The tick is decoration: the list is still a <ul>, so it is still announced
 * as a list of however many items, and a tick read aloud before each would
 * say nothing the list has not.
 */
export function CheckList({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={["check-list", className].filter(Boolean).join(" ")}>{children}</ul>;
}

export function CheckListItem({ children }: { children: ReactNode }) {
  return (
    <li className="check-list__item">
      <IconButton decorative variant="recessed" size="xs" className="check-list__marker">
        <CheckIcon />
      </IconButton>
      <span className="check-list__text">{children}</span>
    </li>
  );
}
