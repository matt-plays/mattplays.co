"use client";

import { TextMorph } from "torph/react";

export interface MorphTextProps {
  children: string;
  className?: string;
}

/**
 * The kit's single point of contact with torph. Text that changes in place
 * (slider values, section summaries) morphs between states. Swap the body of
 * this component for a plain <span> to drop the dependency.
 */
export function MorphText({ children, className }: MorphTextProps) {
  return (
    <TextMorph as="span" className={className} duration={160}>
      {children}
    </TextMorph>
  );
}
