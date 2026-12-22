import type { FieldDefinition } from "sanity";

/**
 * How much air a block leaves under itself.
 *
 * Every block already closes with a spacer, and until now that spacer was
 * written into the component: .spacer-xl for most of them, .spacer-m plus a
 * conditional .spacer-l for the ordinary image grid. Those were the export's
 * numbers, and they are still the right default -- but the rhythm of a page
 * is a thing you feel rather than specify, and setting it meant editing a
 * component and redeploying to try one step larger.
 *
 * So the three steps that actually get used -- L, XL and 2XL -- become a
 * field. Leave it empty and the block keeps the spacer it has always had,
 * which is why every page that exists today renders unchanged. Set it and
 * it wins, including over the grid's "don't double up before another grid"
 * rule: if you have reached for this control you mean the gap to be there.
 *
 * Deliberately only three. S and M are the rhythm *inside* a block -- the
 * gap between an overline and its paragraph, between two rows of a grid --
 * and exposing those here would invite using them to close a section, which
 * is what makes a page feel cramped. 3XL is the gap before the pre-footer,
 * which belongs to the page, not to any block in it.
 */
export const SPACE_AFTER_VALUES = ["l", "xl", "2xl"] as const;

export type SpaceAfter = (typeof SPACE_AFTER_VALUES)[number];

export const spaceAfterField: FieldDefinition = {
  name: "spaceAfter",
  type: "string",
  title: "Space after",
  description:
    "The gap under this block. Leave it empty for the block's usual spacing; set it to tune the rhythm of the page.",
  options: {
    list: [
      { title: "Large", value: "l" },
      { title: "Extra large", value: "xl" },
      { title: "2XL", value: "2xl" },
    ],
    layout: "radio",
    direction: "horizontal",
  },
};
