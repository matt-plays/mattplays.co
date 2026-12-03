import type { MetadataRoute } from "next";

const BASE_URL = "https://mattplays.co";

/**
 * GRAYBOX: the homepage is the only page there is; everything else is
 * Coming Soon and marked noindex. The full sitemap lives on redesign/2026.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: BASE_URL }];
}
