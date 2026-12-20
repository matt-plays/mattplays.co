import { defineArrayMember, defineField, defineType } from "sanity";

export const project = defineType({
  name: "project",
  title: "Project",
  type: "document",
  groups: [
    { name: "card", title: "Card & metadata", default: true },
    { name: "content", title: "Case study content" },
  ],
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required(), group: "card" }),
    defineField({
      name: "slug",
      type: "slug",
      options: { source: "title" },
      validation: (r) => r.required(),
      group: "card",
    }),
    defineField({
      name: "description",
      type: "text",
      rows: 2,
      description: "Short blurb shown on cards and the work grid",
      group: "card",
    }),
    defineField({
      name: "roles",
      type: "string",
      title: "Fields / roles",
      description: 'e.g. "Art Direction, Design"',
      group: "card",
    }),
    defineField({
      name: "year",
      type: "string",
      title: "Year",
      description:
        'When the work was made. One year ("2024") or a span ("2019 – 21") -- it is ' +
        "set beside the fields in the case study hero, so write it as it should read.",
      group: "card",
    }),
    defineField({
      name: "color",
      type: "string",
      title: "Project color",
      description: "CSS color used for hovers/accents in light mode (hex or hsl)",
      group: "card",
    }),
    defineField({
      name: "colorDark",
      type: "string",
      title: "Project color (dark mode)",
      description:
        "The same colour deepened for dark mode — project/<slug> Dark in the 2026 file. Left empty, the light colour is used in both modes.",
      group: "card",
    }),
    /*
     * Alt text on all three, because the same picture plays two parts. As a
     * case study's hero it is content and wants describing; as a thumbnail
     * inside a link that already carries the project's title it is
     * decoration, and the list renders it with an empty alt so a screen
     * reader does not read the project twice.
     */
    defineField({
      name: "heroVisual",
      type: "image",
      options: { hotspot: true },
      group: "card",
      fields: [{ name: "alt", type: "string", title: "Alt text" }],
    }),
    defineField({
      name: "primaryThumbnail",
      type: "image",
      options: { hotspot: true },
      group: "card",
      fields: [{ name: "alt", type: "string", title: "Alt text" }],
    }),
    defineField({
      name: "secondaryThumbnail",
      type: "image",
      options: { hotspot: true },
      group: "card",
      fields: [{ name: "alt", type: "string", title: "Alt text" }],
    }),
    defineField({
      name: "order",
      type: "number",
      description: "Position in project lists (1 = first)",
      group: "card",
    }),
    defineField({
      name: "body",
      title: "Case study body",
      type: "array",
      group: "content",
      of: [
        defineArrayMember({ type: "textSection" }),
        defineArrayMember({ type: "mediaGrid" }),
        defineArrayMember({ type: "siteCompSection" }),
        defineArrayMember({ type: "socialProof" }),
        defineArrayMember({ type: "creditGrid" }),
        defineArrayMember({ type: "quote" }),
        defineArrayMember({ type: "videoEmbed" }),
        defineArrayMember({ type: "videoLoop" }),
      ],
    }),
  ],
  orderings: [
    {
      title: "Project order",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: { title: "title", subtitle: "description", media: "primaryThumbnail" },
  },
});
