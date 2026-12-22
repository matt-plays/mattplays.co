import { defineArrayMember, defineType } from "sanity";

import { spaceAfterField } from "./spaceAfter";

/**
 * Mirrors Webflow's image grids: `image-grid-3x3` (flexible spans),
 * `image-grid-2-upgrid`, and `image-fullviewport-container`.
 */
export const mediaGrid = defineType({
  name: "mediaGrid",
  title: "Media grid",
  type: "object",
  fields: [
    {
      name: "layout",
      type: "string",
      title: "Layout",
      options: {
        list: [
          { title: "Single / stacked (3x3 grid)", value: "grid" },
          { title: "Two-up", value: "twoUp" },
          { title: "Full viewport", value: "fullViewport" },
          { title: "Two-up, asymmetric (one large beside two)", value: "asymm" },
        ],
        layout: "radio",
      },
      initialValue: "grid",
    },
    {
      name: "items",
      type: "array",
      title: "Media",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [
            { name: "alt", type: "string", title: "Alt text" },
            { name: "rounded", type: "boolean", title: "Rounded corners", initialValue: true },
            /*
             * Off by default, and that is the point. A picture that reaches
             * its own edges needs no line round it; one that fades to near
             * white, or is a screenshot of a near-white interface, otherwise
             * dissolves into the page. The file draws that line as
             * border/default at stroke/default -- see styles/sections.css.
             */
            {
              name: "bordered",
              type: "boolean",
              title: "Border",
              description:
                "A hairline in border/default, for a picture whose own edges do not hold against the page.",
              initialValue: false,
            },
            {
              name: "width",
              type: "string",
              title: "Width",
              options: { list: ["full", "half"] },
              initialValue: "full",
            },
          ],
        }),
        defineArrayMember({ type: "videoEmbed" }),
        defineArrayMember({ type: "videoLoop" }),
      ],
    },
    spaceAfterField,
  ],
  preview: {
    select: { layout: "layout", items: "items" },
    prepare: ({ layout, items }) => ({
      title: `Media grid — ${layout}`,
      subtitle: `${items?.length ?? 0} item(s)`,
      media: items?.[0],
    }),
  },
});
