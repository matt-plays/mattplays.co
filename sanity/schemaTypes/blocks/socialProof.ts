import { defineArrayMember, defineType } from "sanity";

import { spaceAfterField } from "./spaceAfter";

/**
 * A row of numbers a project can point at (SocialProof, 4886:162705).
 *
 * The same component the home page closes its testimonial with -- four
 * figures, each with a line saying what it counts -- but on a case study it
 * is the project's own evidence rather than a career's, so it is content on
 * the project instead of a constant in a component.
 *
 * Four is the shape the file draws and the shape the grid is built for; it
 * falls to two columns at 1024 and one at 560. Fewer than four reads as a
 * row with holes in it, so the validation asks for two, three or four and
 * lets the grid do the rest.
 *
 * The figure is a short string, not a number: "+42%", "5.8x" and "1,931"
 * are all figures, and none of them is arithmetic. Nothing adds these up.
 */
export const socialProof = defineType({
  name: "socialProof",
  title: "Social proof",
  type: "object",
  fields: [
    {
      name: "stats",
      type: "array",
      title: "Figures",
      validation: (rule) => rule.min(2).max(4),
      of: [
        defineArrayMember({
          type: "object",
          name: "stat",
          fields: [
            {
              name: "value",
              type: "string",
              title: "Figure",
              description: 'As it should read: "38", "+42%", "1,931".',
              validation: (rule) => rule.required(),
            },
            {
              name: "label",
              type: "string",
              title: "What it counts",
              description: "A line or two, sentence case, no full stop.",
              validation: (rule) => rule.required(),
            },
          ],
          preview: { select: { title: "value", subtitle: "label" } },
        }),
      ],
    },
    spaceAfterField,
  ],
  preview: {
    select: { stats: "stats" },
    prepare: ({ stats }) => ({
      title: "Social proof",
      subtitle: (stats ?? []).map((s: { value?: string }) => s?.value).filter(Boolean).join(" · "),
    }),
  },
});
