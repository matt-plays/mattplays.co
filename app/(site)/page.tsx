/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import HomeHero from "@/components/HomeHero";
import HomeWorkCta from "@/components/HomeWorkCta";
import SnakeGallery, { type SnakeTile } from "@/components/SnakeGallery";
import { sanityFetch } from "@/sanity/lib/fetch";
import { urlFor } from "@/sanity/lib/image";
import { allProjectsQuery } from "@/sanity/lib/queries";

export const metadata: Metadata = {
  title: "Design for Brands by Matt Plays",
  description: "System-minded design and art direction for purpose-driven brands.",
};

/**
 * Home.
 *
 * The Webflow site introduced the work as seven hand-placed collage
 * sections -- one per project, each its own grid, each its own set of
 * absolutely positioned images. Adding a project meant building a section.
 * This replaces all of it with one run of work that snakes down the page
 * (components/SnakeGallery) fed from Sanity, so the composition is a
 * function of the content rather than something drawn around it. The old
 * collage is in git history if any of its pairings are worth keeping.
 *
 * Two things here are stand-ins, and both are marked where they are
 * declared: the categories the chips filter on, which no field in Sanity
 * carries yet, and the aspect ratios, which are dealt out in a repeating
 * pattern rather than read from the assets. Everything else -- the images,
 * the projects, the links -- is real.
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

export default async function Home() {
  const projects = await sanityFetch<ProjectForTiles[]>({
    query: allProjectsQuery,
    tags: ["project"],
  });
  const slugs = new Set(projects.map((project) => project.slug).filter(Boolean));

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

      <div className="section-padding">
        <div className="container-width w-container">
          <div className="w-layout-grid grid-asymm-three">
            <div
              id="w-node-_8c70fbbe-689d-24a8-dc52-b3d4866d601b-119d1161"
              className="div-block-27"
            >
              {/* Both width AND height are required here: the Webflow export
                  shipped only `width`, so the browser couldn't derive an
                  aspect ratio and the unloaded img collapsed to 0px tall —
                  and a zero-height `loading="lazy"` image never intersects
                  the viewport, so it never loaded at all (the pre-existing
                  "sometimes broken, sometimes invisible" bug). The intrinsic
                  ratio (2116x2400) reserves space and lets lazy-load fire. */}
              <img
                src="/images/newenglandbrew-6pack.webp"
                srcSet="/images/newenglandbrew-6pack-800.webp 800w, /images/newenglandbrew-6pack.webp 2000w"
                sizes="(max-width: 767px) 100vw, 1058px"
                loading="lazy"
                decoding="async"
                width={1058}
                height={1200}
                alt=""
                className="image-ne-brew"
              />
            </div>
            <div
              id="w-node-b3fd5479-31c4-6da3-4e86-6c5ae2db88e2-119d1161"
              className="pre-footer-type-container"
            >
              <div className="pre-footer-type-div">
                <HomeWorkCta />
              </div>
            </div>
            <div
              id="w-node-d1d12d55-c209-0275-9f39-508d9c36d503-119d1161"
              className="div-block-30"
            >
              <Link
                href={slugs.has("acadia-type-hike") ? "/work/acadia-type-hike" : "/work"}
                className="hide-underline w-inline-block"
              >
                <img
                  src="/images/typehike-acadia.webp"
                  loading="lazy"
                  decoding="async"
                  width={993}
                  alt="Acadia poster for Type Hike"
                  className="image-typehike-acadia img-border-radius"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
