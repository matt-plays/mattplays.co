import { defineArrayMember, defineType } from "sanity";

/**
 * Several pictures shown together in a blog post, under one caption
 * (Image Grid, 3115:7642 in the 2026 file).
 *
 * It is for pictures that only mean something beside each other -- three
 * passes at the same mark, a before and an after -- where a caption each
 * would say the same thing three times.
 *
 * Two arrangements, because the file draws both:
 *
 *   row      side by side, each as wide as its own shape needs so they
 *            all come out the same height and the row fills the width
 *   feature  the first one large on the left, the rest stacked on the
 *            right -- the arrangement the Rubber duck post's ivy leaves use
 *
 * The layout is the only thing set here. How wide the group runs on the
 * post's 24-column grid is the same `width` an image has, so a group sits
 * in the same handful of widths the rest of the pictures do.
 */
export const imageGroup = defineType({
  name: "imageGroup",
  title: "Image group",
  type: "object",
  fields: [
    {
      name: "items",
      type: "array",
      title: "Pictures",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [{ name: "alt", type: "string", title: "Alt text" }],
        }),
      ],
      validation: (rule) => rule.min(2).max(5),
    },
    {
      name: "layout",
      type: "string",
      title: "Arrangement",
      options: {
        list: [
          { title: "Row — side by side, one height", value: "row" },
          { title: "Feature — the first large, the rest stacked beside it", value: "feature" },
        ],
        layout: "radio",
      },
      initialValue: "row",
    },
    { name: "caption", type: "string", title: "Caption" },
    {
      name: "width",
      type: "string",
      title: "Width in a blog post",
      description:
        "How far the group runs past the text, on the 24-column grid. Wider when nothing is chosen.",
      options: {
        list: [
          { title: "Text (12 columns)", value: "text" },
          { title: "Wide (16 columns)", value: "wide" },
          { title: "Wider (18 columns)", value: "wider" },
          { title: "Widest (20 columns)", value: "widest" },
        ],
        layout: "radio",
      },
    },
  ],
  preview: {
    select: { items: "items", layout: "layout", caption: "caption" },
    prepare: ({ items, layout, caption }) => ({
      title: caption || `Image group — ${layout ?? "row"}`,
      subtitle: `${items?.length ?? 0} picture(s)`,
      media: items?.[0],
    }),
  },
});
