import { defineType } from "sanity";

import { spaceAfterField } from "./spaceAfter";

/**
 * Self-hosted looping background video (Webflow's background-video and
 * `video-wrapperwidth` sections). Video files live as Sanity file assets.
 */
export const videoLoop = defineType({
  name: "videoLoop",
  title: "Video loop",
  type: "object",
  fields: [
    { name: "video", type: "file", title: "Video (mp4)", options: { accept: "video/*" } },
    { name: "poster", type: "image", title: "Poster frame" },
    {
      name: "width",
      type: "string",
      title: "Width",
      options: { list: ["full", "half"] },
      initialValue: "full",
    },
    /* The same switch an image has, for the same reason: a loop of near-white
       page scans dissolves into the page without a line round it. Off by
       default -- see the image's own field in mediaGrid. */
    {
      name: "bordered",
      type: "boolean",
      title: "Border",
      description:
        "A hairline in border/default, for a loop whose own edges do not hold against the page.",
      initialValue: false,
    },
    spaceAfterField,
  ],
  preview: {
    select: { media: "poster" },
    prepare: ({ media }) => ({ title: "Video loop", media }),
  },
});
