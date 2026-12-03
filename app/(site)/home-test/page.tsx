/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import SnakeGallery, { type SnakeTile } from "@/components/SnakeGallery";
import { sanityFetch } from "@/sanity/lib/fetch";
import { urlFor } from "@/sanity/lib/image";
import { allProjectsQuery } from "@/sanity/lib/queries";

export const metadata: Metadata = {
  title: "Gallery",
  robots: { index: false },
};

/**
 * The snake gallery, parked.
 *
 * This was the home page's run of work until the 2026 home design replaced it
 * with a carousel per body of work. The component and its controls are kept
 * whole and mounted here, at the URL the prototype was first reviewed at, so
 * the two can be compared and the gallery can go back in or move elsewhere.
 * Not linked from anywhere and not indexed.
 */

interface ProjectForTiles {
  _id: string;
  title: string | null;
  slug: string | null;
  color: string | null;
  heroVisual?: unknown;
  primaryThumbnail?: unknown;
  secondaryThumbnail?: unknown;
}

/*
 * STAND-IN. There is no category on the project schema, so this is a hand
 * written map of what each project would be tagged as -- enough to make the
 * chips real. When the idea settles this becomes a field in Studio and this
 * map goes away. A project missing from here falls back to "brand".
 */
const CATEGORIES: Record<string, string[]> = {
  "rock-dove": ["brand", "freelance"],
  "help-scout-brand-evolution": ["brand", "web"],
  "help-scout-microbrands": ["brand", "web"],
  "delight-labs": ["brand", "freelance"],
  "burton-seasonal-identities": ["brand", "print"],
  "burton-campaigns": ["brand", "print"],
  "burton-web-design": ["web"],
  "epicurrence": ["brand", "personal"],
  "icon-snowskates": ["brand", "print", "freelance"],
  "in-the-works": ["web", "personal"],
  "acadia-type-hike": ["print", "personal"],
  "the-island-of-misfit-work": ["personal", "print"],
};

/*
 * STAND-IN. The Image Placeholder component (2650:1691) locks an aspect ratio
 * per variant, and a run of work is meant to mix them -- that mix is what
 * gives the snake its silhouette above each baseline. Dealt out in a
 * repeating pattern so the rhythm is designed rather than random, and so the
 * page renders the same on the server as in the browser. Real assets would
 * bring their own.
 */
const RATIOS = ["3 / 2", "3 / 4", "1 / 1", "4 / 3", "16 / 9", "2 / 3", "1 / 1", "3 / 2"];

const TILE_COUNT = 24;

export default async function HomeTest() {
  const projects = await sanityFetch<ProjectForTiles[]>({
    query: allProjectsQuery,
    tags: ["project"],
  });

  /*
   * Taken a slot at a time rather than a project at a time -- every project's
   * first image, then every project's second -- so one project's three images
   * are twelve tiles apart instead of sitting next to each other.
   */
  const slots = ["primaryThumbnail", "heroVisual", "secondaryThumbnail"] as const;
  const tiles: SnakeTile[] = [];
  for (const slot of slots) {
    for (const project of projects) {
      const source = project[slot];
      if (!source || !project.slug || tiles.length >= TILE_COUNT) continue;
      tiles.push({
        id: `${project.slug}-${slot}`,
        title: project.title ?? project.slug,
        href: `/work/${project.slug}`,
        src: urlFor(source).width(900).auto("format").url(),
        color: project.color ?? undefined,
        categories: CATEGORIES[project.slug] ?? ["brand"],
        ratio: RATIOS[tiles.length % RATIOS.length],
      });
    }
  }

  return (
    <main>
      {/*
        The statement from the 2026 home design. It is what the work hangs
        under, so it lives here rather than inside HomeHero.
      */}
      <section className="section-padding">
        <div className="container-width w-container">
          <p className="headline size-5xl home-statement">
            A designer who ships. Bringing an owner/builder mindset to in-house
            teams and projects
          </p>
        </div>
      </section>

      <SnakeGallery tiles={tiles} />

    </main>
  );
}
