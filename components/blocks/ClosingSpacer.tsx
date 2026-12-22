import type { SpaceAfter } from "@/sanity/schemaTypes/blocks/spaceAfter";

/**
 * The gap a block leaves under itself.
 *
 * `fallback` is the spacer the block closed with before this field existed,
 * so a block nobody has touched renders exactly as it did. `space` is the
 * author's choice from Sanity, and it wins when it is there.
 *
 * See sanity/schemaTypes/blocks/spaceAfter.ts for why the choice is only
 * L, XL and 2XL.
 */
export function ClosingSpacer({
  space,
  fallback = "xl",
}: {
  space?: SpaceAfter | null;
  fallback?: SpaceAfter | "m";
}) {
  return <div className={`spacer-${space ?? fallback}`}></div>;
}
