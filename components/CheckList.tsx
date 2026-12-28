import type { ReactNode } from "react";
import { CheckIcon } from "@/components/IconButton";

/**
 * CheckList -- a list of things done (Figma 3814:40396). Each item is a bare
 * tick, then its copy.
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
      <CheckIcon className="check-list__marker" />
      <span className="check-list__text">{children}</span>
    </li>
  );
}
