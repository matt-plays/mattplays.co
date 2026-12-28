/**
 * The Sanity Border switch (sanity/schemaTypes/imageBorder.ts) as a class.
 *
 * Put the result on whatever wraps the picture and carries its radius; the
 * line is drawn over the picture, inside that frame (.image-border,
 * styles/sections.css).
 */
export const IMAGE_BORDER_CLASS = "image-border";

export function imageBorderClass(bordered?: boolean | null) {
  return bordered ? IMAGE_BORDER_CLASS : undefined;
}
