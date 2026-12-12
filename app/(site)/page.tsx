import type { Metadata } from "next";
import FeatureRow, { type FeatureRowLayout } from "@/components/FeatureRow";
import HomeHero from "@/components/HomeHero";
import MotionTuner from "@/components/MotionTuner";
import HomeIntro from "@/components/home/HomeIntro";
import HomeProof from "@/components/home/HomeProof";
import LogoRow from "@/components/home/LogoRow";
import RingCta from "@/components/home/RingCta";
import { RING_COUNT } from "@/components/home/ring";
import WorkZigzag from "@/components/home/WorkZigzag";
import { HOME_CAROUSEL, HOME_FEATURES, HOME_STACK, homeRing } from "@/lib/homeVisuals";
import { sanityFetch } from "@/sanity/lib/fetch";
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
 * Every picture on the page is one of the file's slots (lib/homeVisuals):
 * the ones that have been mocked up are shown, and the ones that have not
 * are empty boxes, as they are in the file. Nothing here is a project's
 * image from Sanity any more; the projects are only asked for so a feature
 * can link to its case study and take its colour.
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
  /** The project's brand colour: what its feature picture is wiped in by. */
  color?: string | null;
}

/** Only a plain colour value goes into an inline style. */
const safeColor = (color?: string | null) =>
  color && /^[#a-zA-Z0-9(),.%\s-]+$/.test(color) ? color.trim() : undefined;

/* STAND-IN. The zigzag's words; nothing in Sanity holds them. */
const ZIGZAG = {
  title: "Select work",
  year: "2026",
  tags: ["Web", "Brand", "Art direction", "UX"],
  href: "/work",
  description:
    "A cross-section of brand, web and print work for in-house teams and freelance clients.",
};

/*
 * STAND-IN. The lines are the file's (3021:6937, 3021:6960, 3021:6981).
 * `slug` is the project a piece opens; without one the piece is not a link --
 * there is no Watershed project yet, and nothing in Sanity is the home-goods
 * shop. The pictures are the file's Home--Feature slots, in this order.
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
        /* project/stake-and-heap in the file; this piece was called
           Celebrating Home while the project was. */
        color: "#C2B4AC",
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
    layout: "20-col",
    items: [
      {
        leadIn: "Creating expressive systems",
        statement: "and seasonal identities for the legendary Burton Snowboards",
        slug: "burton-seasonal-identities",
      },
    ],
  },
  /*
   * The two newest pieces, on slots 06 and 07. They are last so that the
   * five above keep the slots their pictures were exported for; moving them
   * up would deal every picture to a different shape.
   *
   * STAND-IN copy, both of them, waiting on the comps. The wedding takes
   * project/sarah-and-matt-wedding; there is no colour for prAna yet and no
   * project behind either, so neither is a link.
   */
  {
    layout: "large-right",
    items: [
      {
        leadIn: "Making a day our own",
        statement: "with an identity for a wedding in Vermont",
        color: "#EAC5C0",
      },
      {
        leadIn: "Moving with prAna",
        statement: "on brand and product work for a lifestyle label",
        /* project/prana in the file. Darker than the other project colours,
           so the ink on it clears large text and not body copy -- see
           lib/brandSurface, which picks the ink from the surface. */
        color: "#538A8A",
      },
    ],
  },
];

export default async function Home() {
  let projects: Project[] = [];
  try {
    projects = await sanityFetch<Project[]>({ query: allProjectsQuery, tags: ["project"] });
  } catch {
    // The features stand without their links.
  }

  /* The file's five feature slots, dealt to the rows in order. */
  let slot = 0;
  const features = FEATURES.map((row) => ({
    layout: row.layout,
    items: row.items.map((item) => {
      const project = projects.find((candidate) => candidate.slug === item.slug);
      const { src, video } = HOME_FEATURES[slot++];
      return {
        leadIn: item.leadIn,
        statement: item.statement,
        href: project ? `/work/${project.slug}` : undefined,
        color: safeColor(project?.color) ?? item.color,
        image: src ? { src, video, alt: project?.title ?? "" } : undefined,
      };
    }),
  }));

  return (
    <main>
      <HomeHero stack={HOME_STACK} />
      <LogoRow />
      <HomeIntro />
      <WorkZigzag id="select-work" {...ZIGZAG} images={HOME_CAROUSEL} />
      {features.map((row, i) => (
        /* Keyed by position, not layout: two rows share a layout now. */
        <FeatureRow key={i} layout={row.layout} items={row.items} index={i} />
      ))}
      <HomeProof />
      <RingCta images={homeRing(RING_COUNT)} />
      {/* A panel for trying motion values on the page; only with ?tune. */}
      <MotionTuner />
    </main>
  );
}
