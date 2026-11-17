import type { Metadata } from "next";
import FeatureRow, { type FeatureRowLayout } from "@/components/FeatureRow";
import HomeHero from "@/components/HomeHero";
import MotionTuner from "@/components/MotionTuner";
import type { StackImage, StackRatio } from "@/components/home/HeroStack";
import HomeIntro from "@/components/home/HomeIntro";
import HomeProof from "@/components/home/HomeProof";
import LogoRow from "@/components/home/LogoRow";
import RingCta, { type RingImage } from "@/components/home/RingCta";
import { RING_COUNT, RING_SLOTS } from "@/components/home/ring";
import type { CarouselImage } from "@/components/home/WorkCarousel";
import WorkZigzag from "@/components/home/WorkZigzag";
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
 * Top to bottom: the hero collage, the logo row, the statement, the zigzag
 * of selected work, three feature rows, a testimonial with four numbers, and
 * the ring.
 *
 * Every image on the page below the hero's resting three comes from the
 * projects in Sanity. The file draws its zigzag, its feature rows and its
 * ring with empty placeholders in fixed shapes, so each project image is
 * asked for cropped to the shape of the slot it lands in -- the composition
 * is the file's, the pictures are real. The zigzag is the exception: its
 * images move from slot to slot, so they are asked for whole and cropped on
 * the page.
 *
 * What is NOT real yet is marked STAND-IN where it is declared: the zigzag's
 * year, tags and description, and the feature rows' lines and which project
 * each one points at. None of that has a field in Sanity; it is written here
 * so the page can be judged with words in it.
 *
 * The snake gallery this page used to carry is parked at /home-test.
 */

interface Project {
  _id: string;
  title: string | null;
  slug: string | null;
  description: string | null;
  /** The project's brand colour: what its feature picture is wiped in by. */
  color?: string | null;
  heroVisual?: unknown;
  primaryThumbnail?: unknown;
  secondaryThumbnail?: unknown;
}

const SLOTS = ["primaryThumbnail", "heroVisual", "secondaryThumbnail"] as const;

/** An image from Sanity, cropped to exactly this many pixels. */
/** Only a plain colour value goes into an inline style. */
const safeColor = (color?: string | null) =>
  color && /^[#a-zA-Z0-9(),.%\s-]+$/.test(color) ? color.trim() : undefined;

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
 * The shapes the zigzag's images take on a phone, where it is one line of
 * images to swipe: the file's first row (3:2, 3:4, 1:1, 4:3), round again.
 */
const ZIGZAG_SHAPES = ["3 / 2", "3 / 4", "1 / 1", "4 / 3", "1 / 1"];

/* STAND-IN. The zigzag's words; nothing in Sanity holds them. */
const ZIGZAG = {
  title: "Select work",
  year: "2026",
  tags: ["Web", "Brand", "Art direction", "UX"],
  href: "/work",
  description:
    "A cross-section of brand, web and print work for in-house teams and freelance clients.",
};

/* Pixels across to ask for. A cut is 432 of the 1600 container at its widest,
   a little over doubled for dense screens; the height follows the picture. */
const ZIGZAG_WIDTH = 1000;

/*
 * STAND-IN. The lines are the file's (3021:6937, 3021:6960, 3021:6981).
 * `slug` is the project a piece opens and borrows its picture from; without
 * one the piece draws the file's placeholder and is not a link -- there is no
 * Watershed project yet, and nothing in Sanity is the home-goods shop.
 */
const FEATURES: {
  layout: FeatureRowLayout;
  /* `color` is for a piece with no project to take one from: the colour its
     picture is wiped in by. STAND-IN, both of them. */
  items: { leadIn: string; statement: string; slug?: string; color?: string }[];
}[] = [
  {
    layout: "large-right",
    items: [
      {
        leadIn: "Celebrating home",
        statement: "with a new ecomm business launching in 2027",
        color: "#FAAF6A",
      },
      {
        leadIn: "Accelerating the climate economy",
        statement: "by bringing Watershed to life online, at events, and out-of-home",
        color: "#0D5560",
      },
    ],
  },
  {
    layout: "large-left",
    items: [
      {
        leadIn: "Humanizing AI customer support",
        statement: "on Help Scout’s marketing site (and beyond)",
        slug: "help-scout-brand-evolution",
      },
      {
        leadIn: "Shipping snow skateboards",
        statement: "worldwide for over a decade after co-founding Icon Snowskates",
        slug: "icon-snowskates",
      },
    ],
  },
  {
    layout: "full",
    items: [
      {
        leadIn: "Creating expressive systems",
        statement: "and seasonal identities for the legendary Burton Snowboards",
        slug: "burton-seasonal-identities",
      },
    ],
  },
];

/* What to crop a feature's picture to, by layout and then by place in it. */
const FEATURE_CROPS: Record<FeatureRowLayout, [number, number][]> = {
  "large-right": [
    [1200, 800],
    [1280, 1600],
  ],
  "large-left": [
    [1280, 1600],
    [1200, 800],
  ],
  full: [[2400, 1350]],
};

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

  const zigzag: CarouselImage[] = everything.map((item, i) => ({
    id: `${item.project.slug}-${item.slot}`,
    src: urlFor(item.source as never).width(ZIGZAG_WIDTH).auto("format").url(),
    ratio: ZIGZAG_SHAPES[i % ZIGZAG_SHAPES.length],
    href: `/work/${item.project.slug}`,
    title: item.project.title ?? "",
  }));

  const features = FEATURES.map((row) => ({
    layout: row.layout,
    items: row.items.map((item, i) => {
      const project = projects.find((candidate) => candidate.slug === item.slug);
      /* The widest slot wants the widest picture a project has. */
      const source =
        (row.layout === "full" ? project?.heroVisual : undefined) ?? project?.primaryThumbnail;
      return {
        leadIn: item.leadIn,
        statement: item.statement,
        href: project ? `/work/${project.slug}` : undefined,
        color: safeColor(project?.color) ?? item.color,
        image: source
          ? {
              src: crop(source, ...FEATURE_CROPS[row.layout][i]),
              alt: project?.title ?? "",
              /* What the hover shows: the project's other thumbnail, cut to
                 the same shape. */
              more: project?.secondaryThumbnail
                ? crop(project.secondaryThumbnail, ...FEATURE_CROPS[row.layout][i])
                : undefined,
            }
          : undefined,
      };
    }),
  }));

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
      <WorkZigzag id="select-work" {...ZIGZAG} images={zigzag} />
      {features.map((row) => (
        <FeatureRow key={row.layout} layout={row.layout} items={row.items} />
      ))}
      <HomeProof />
      <RingCta images={ring} />
      {/* A panel for trying motion values on the page; only with ?tune. */}
      <MotionTuner />
    </main>
  );
}
