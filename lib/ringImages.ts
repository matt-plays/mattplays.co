import { RING_COUNT, RING_SLOTS } from "@/components/home/ring";
import type { RingImage } from "@/components/home/RingCta";
import { sanityFetch } from "@/sanity/lib/fetch";
import { urlFor } from "@/sanity/lib/image";
import { allProjectsQuery } from "@/sanity/lib/queries";

/**
 * The pictures for the ring at the foot of a page (PreFooterCTA), for the
 * pages that are not the home page.
 *
 * They are the projects' own images, a slot at a time so one project's three
 * are spread round the ring, each asset once, and each cropped to the shape
 * of the place it lands in. The home page gathers the same list for itself,
 * because it shares it with its carousel.
 */
interface Project {
  slug: string | null;
  heroVisual?: unknown;
  primaryThumbnail?: unknown;
  secondaryThumbnail?: unknown;
}

const SLOTS = ["primaryThumbnail", "heroVisual", "secondaryThumbnail"] as const;

export async function ringImages(): Promise<RingImage[]> {
  const projects = (await sanityFetch<Project[]>({ query: allProjectsQuery, tags: ["project"] })).filter(
    (project) => project.slug,
  );

  const seen = new Set<string>();
  const all = SLOTS.flatMap((slot) =>
    projects
      .filter((project) => project[slot])
      .map((project) => ({ project, slot, source: project[slot] })),
  ).filter((item) => {
    const ref = (item.source as { asset?: { _ref?: string } }).asset?._ref;
    if (!ref) return true;
    if (seen.has(ref)) return false;
    seen.add(ref);
    return true;
  });

  return all
    .reverse()
    .slice(0, RING_COUNT)
    .map((item, i) => {
      const [width, height] = RING_SLOTS[i % RING_SLOTS.length].crop;
      return {
        id: `ring-${item.project.slug}-${item.slot}`,
        src: urlFor(item.source as never).width(width).height(height).fit("crop").auto("format").url(),
      };
    });
}
