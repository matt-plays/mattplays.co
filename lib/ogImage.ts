/*
 * The site's share image, for a page that writes its own `openGraph`.
 *
 * app/opengraph-image.png reaches every page that leaves `openGraph` alone.
 * A page that sets it replaces the whole object, picture included, so one
 * that has no picture of its own names this one.
 */
export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Making brands that look the part. System-minded work by Matt Plays.",
};
