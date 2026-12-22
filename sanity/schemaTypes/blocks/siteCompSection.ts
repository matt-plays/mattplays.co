import { defineArrayMember, defineType } from "sanity";

import { spaceAfterField } from "./spaceAfter";

/**
 * Mirrors Webflow's bespoke `sitecompsection-*` compositions — a set of
 * screenshots/devices arranged on a colored background. The variant key maps
 * to a per-project layout in code; media supplies the imagery.
 */
export const siteCompSection = defineType({
  name: "siteCompSection",
  title: "Site comp section",
  type: "object",
  fields: [
    {
      name: "variant",
      type: "string",
      title: "Layout variant",
      description: "Maps to a named composition in code (e.g. rockdove, hswd, icon, epic)",
    },
    { name: "background", type: "string", title: "Background color (CSS value)" },
    {
      name: "liveUrl",
      type: "url",
      title: "Live site",
      description:
        "Shows this site itself, whole and scaled down, as the first screen: laid out 1920 wide, not clickable. It has to allow being framed.",
      validation: (rule) => rule.uri({ scheme: ["https"] }),
    },
    {
      name: "liveHeight",
      type: "number",
      title: "Live site: page height",
      description:
        "How tall the page is at 1920 wide, in px. The frame is cut to this, so measure again if the site gets longer or shorter.",
      hidden: ({ parent }) => !parent?.liveUrl,
      validation: (rule) => rule.min(200).max(30000).integer(),
    },
    {
      name: "liveLabel",
      type: "string",
      title: "Live site: description",
      description: "Read out in place of the site, which is hidden from screen readers.",
      hidden: ({ parent }) => !parent?.liveUrl,
    },
    {
      name: "media",
      type: "array",
      title: "Media",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [{ name: "alt", type: "string", title: "Alt text" }],
        }),
      ],
    },
    spaceAfterField,
  ],
  preview: {
    select: { variant: "variant", media: "media", liveUrl: "liveUrl" },
    prepare: ({ variant, media, liveUrl }) => ({
      title: `Site comp — ${variant ?? "unset"}`,
      subtitle: liveUrl ? `Live: ${liveUrl}` : undefined,
      media: media?.[0],
    }),
  },
});
