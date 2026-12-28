import type { FieldDefinition } from "sanity";

/**
 * The Border switch, for any picture or loop that can ask for an edge.
 *
 * Off by default, and that is the point. A picture that reaches its own edges
 * needs no line round it; one that fades to near white, or is a screenshot of
 * a near-white interface, otherwise dissolves into the page. The file draws
 * that line as border/default at stroke/default -- see "A picture that needs
 * an edge" in styles/sections.css, and components/ImageBorder.ts for the class
 * the switch turns into.
 *
 * One definition, so the switch reads the same wherever it turns up: an image
 * in a media grid, a video loop, a changelog entry's picture.
 */
export const imageBorderField: FieldDefinition = {
  name: "bordered",
  type: "boolean",
  title: "Border",
  description:
    "A hairline in border/default, for a picture whose own edges do not hold against the page.",
  initialValue: false,
};
