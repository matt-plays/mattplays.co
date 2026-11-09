import type { Metadata } from "next";
import HomeHero from "@/components/HomeHero";
import SnakeGallery, { type SnakeTile } from "@/components/SnakeGallery";
import { urlFor } from "@/sanity/lib/image";
import { sanityFetch } from "@/sanity/lib/fetch";
import { allProjectsQuery } from "@/sanity/lib/queries";

export const metadata: Metadata = {
  title: "Snake gallery — prototype",
  robots: { index: false, follow: false },
};

/**
 * A prototype, not a page: the home page with one idea bolted under it.
 *
 * The idea is to replace the home page's stack of separate image sections
 * with a single run of work that snakes down the screen -- across, down, back
 * across -- and a row of chips that filters it in place. /home-test exists so
 * that can be looked at and argued with before anything on / changes.
 *
 * Two things here are stand-ins, and both are marked where they are declared:
 * the categories, which no field in Sanity carries yet, and the aspect ratios,
 * which are dealt out in a repeating pattern rather than read from the assets.
 * Everything else -- the images, the projects, the links -- is real.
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
 * written map of what each project would be tagged as -- enough to see the
 * filtering work. If the idea survives, this becomes a field in Studio and
 * this map goes away.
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
 * per variant, and a row of work is meant to mix them -- that mix is what
 * gives the snake its silhouette. Dealt out in a repeating pattern so the
 * rhythm is designed rather than random, and so the page renders the same on
 * the server as in the browser. Real assets would bring their own.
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
      <HomeHero />

      {/*
        The statement from the 2026 home design. Built here rather than in
        HomeHero because it is the thing the snake hangs under, and the point
        of this page is what comes after it.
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
