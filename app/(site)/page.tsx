import type { Metadata } from "next";
import HomeHero from "@/components/HomeHero";
import type { StackImage, StackRatio } from "@/components/home/HeroStack";
import HomeIntro from "@/components/home/HomeIntro";
import HomeProof from "@/components/home/HomeProof";
import LogoRow from "@/components/home/LogoRow";
import RingCta, { type RingImage } from "@/components/home/RingCta";
import { RING_COUNT, RING_SLOTS } from "@/components/home/ring";
import WorkCarousel, { type CarouselImage } from "@/components/home/WorkCarousel";
import { sanityFetch } from "@/sanity/lib/fetch";
import { urlFor } from "@/sanity/lib/image";
import { allProjectsQuery } from "@/sanity/lib/queries";

export const metadata: Metadata = {
  title: "Design for Brands by Matt Plays",
  description: "System-minded design and art direction for purpose-driven brands.",
};

/**
 * Home, from the 2026 design (2650:1691).
 *
 * Top to bottom: the hero collage, the logo row, the statement, a carousel
 * per body of work, a testimonial with four numbers, and the ring.
 *
 * Every image on the page below the hero's resting three comes from the
 * projects in Sanity. The file draws its carousels and its ring with empty
 * placeholders in fixed shapes, so each project image is asked for cropped to
 * the shape of the slot it lands in -- the composition is the file's, the
 * pictures are real.
 *
 * What is NOT real yet is marked STAND-IN where it is declared: which
 * projects belong to which carousel, and each carousel's year, tags and
 * (for Select work and Watershed) description. None of that has a field in
 * Sanity; it is written here so the page can be judged with words in it.
 *
 * The snake gallery this page used to carry is parked at /home-test.
 */

interface Project {
  _id: string;
  title: string | null;
  slug: string | null;
  description: string | null;
  heroVisual?: unknown;
  primaryThumbnail?: unknown;
  secondaryThumbnail?: unknown;
}

const SLOTS = ["primaryThumbnail", "heroVisual", "secondaryThumbnail"] as const;

/** An image from Sanity, cropped to exactly this many pixels. */
const crop = (source: unknown, width: number, height: number) =>
  urlFor(source as never).width(width).height(height).fit("crop").auto("format").url();

/* The stack turns over through these shapes, in this order. */
const STACK_SHAPES: { ratio: StackRatio; size: [number, number]; ox?: number }[] = [
  { ratio: "4/5", size: [1100, 1375] },
  { ratio: "3/2", size: [1500, 1000], ox: 6 },
  { ratio: "4/5", size: [1100, 1375] },
  { ratio: "16/9", size: [1600, 900], ox: -8 },
];

/*
 * The shapes a carousel deals its images in. The first row is the file's
 * (3:2, 3:4, 1:1, 4:3, 1:1); the others start the same run somewhere else so
 * four carousels in a row do not share a silhouette.
 */
const CAROUSEL_SHAPES: [string, number][] = [
  ["3 / 2", 2 / 3],
  ["3 / 4", 4 / 3],
  ["1 / 1", 1],
  ["4 / 3", 3 / 4],
  ["1 / 1", 1],
];

/*
 * STAND-IN. There is no field on a project for the body of work it belongs
 * to, or for a year or disciplines, so the carousels are described here.
 * `match` picks the projects by slug; an empty match is a carousel with
 * nothing in Sanity yet, which draws the file's placeholders.
 */
const CAROUSELS: {
  title: string;
  year: string;
  tags: string[];
  href: string;
  description?: string;
  match: (slug: string) => boolean;
  /** One image per project rather than all three. */
  sample?: boolean;
}[] = [
  {
    title: "Select work",
    year: "2026",
    tags: ["Web", "Brand", "Art direction", "UX"],
    href: "/work",
    description:
      "A cross-section of brand, web and print work for in-house teams and freelance clients.",
    match: () => true,
    sample: true,
  },
  {
    title: "Watershed",
    year: "2026",
    tags: ["Brand", "Web", "Art direction"],
    href: "/work",
    description: "Creative direction and brand design for the enterprise sustainability platform.",
    match: () => false,
  },
  {
    title: "Help Scout",
    year: "2023",
    tags: ["Brand", "Web", "Art direction"],
    href: "/work/help-scout-brand-evolution",
    match: (slug) => slug.startsWith("help-scout") || slug === "delight-labs",
  },
  {
    title: "Burton Snowboards",
    year: "2017",
    tags: ["Brand", "Print", "Web"],
    href: "/work/burton-seasonal-identities",
    match: (slug) => slug.startsWith("burton"),
  },
];

const PLACEHOLDERS = 5;

export default async function Home() {
  const projects = (
    await sanityFetch<Project[]>({ query: allProjectsQuery, tags: ["project"] })
  ).filter((project): project is Project & { slug: string } => Boolean(project.slug));

  /* Every image there is, a slot at a time, so a project's three are spread
     through the list instead of sitting together. */
  const seen = new Set<string>();
  const everything = SLOTS.flatMap((slot) =>
    projects
      .filter((project) => project[slot])
      .map((project) => ({ project, slot, source: project[slot] })),
  ).filter((item) => {
    /* A project often uses one asset in two of its slots; show it once. */
    const ref = (item.source as { asset?: { _ref?: string } }).asset?._ref;
    if (!ref) return true;
    if (seen.has(ref)) return false;
    seen.add(ref);
    return true;
  });

  const stack: StackImage[] = projects
    .filter((project) => project.primaryThumbnail)
    .map((project, i) => {
      const shape = STACK_SHAPES[i % STACK_SHAPES.length];
      return {
        id: `stack-${project.slug}`,
        src: crop(project.primaryThumbnail, ...shape.size),
        ratio: shape.ratio,
        ox: shape.ox,
      };
    });

  const carousels = CAROUSELS.map((carousel, c) => {
    const members = projects.filter((project) => carousel.match(project.slug));
    const sources = everything.filter(
      (item) =>
        members.includes(item.project) && (!carousel.sample || item.slot === "primaryThumbnail"),
    );
    const shape = (i: number) => CAROUSEL_SHAPES[(i + c * 2) % CAROUSEL_SHAPES.length];
    const images: CarouselImage[] = sources.length
      ? sources.map((item, i) => {
          const [ratio, tall] = shape(i);
          return {
            id: `${item.project.slug}-${item.slot}`,
            src: crop(item.source, 936, Math.round(936 * tall)),
            ratio,
            href: `/work/${item.project.slug}`,
            title: item.project.title ?? "",
          };
        })
      : Array.from({ length: PLACEHOLDERS }, (_, i) => ({ id: `empty-${i}`, ratio: shape(i)[0] }));
    return {
      ...carousel,
      description: carousel.description ?? members[0]?.description ?? undefined,
      images,
    };
  });

  /* Starts from the far end of the list so the ring does not open on the same
     pictures the first carousel does. */
  const ring: RingImage[] = [...everything]
    .reverse()
    .slice(0, RING_COUNT)
    .map((item, i) => {
      const [width, height] = RING_SLOTS[i % RING_SLOTS.length].crop;
      return { id: `ring-${item.project.slug}-${item.slot}`, src: crop(item.source, width, height) };
    });

  return (
    <main>
      <HomeHero stack={stack} />
      <LogoRow />
      <HomeIntro />
      {carousels.map((carousel) => (
        <WorkCarousel
          key={carousel.title}
          title={carousel.title}
          year={carousel.year}
          tags={carousel.tags}
          description={carousel.description}
          href={carousel.href}
          images={carousel.images}
        />
      ))}
      <HomeProof />
      <RingCta images={ring} />
    </main>
  );
}
