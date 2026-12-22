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
import { getCopy } from "@/lib/copy/server";
import type { FieldKey } from "@/lib/copy/registry";
import { HOME_CAROUSEL, HOME_FEATURES, HOME_STACK, homeRing } from "@/lib/homeVisuals";
import { sanityFetch } from "@/sanity/lib/fetch";
import { allProjectsQuery } from "@/sanity/lib/queries";

/* The status line turns over every five minutes (lib/onRotation.ts), and a
   static page only finds that out by being made again. This is what makes
   the home page worth making again; it has to be a literal, so it cannot be
   imported. Keep it equal to ROTATION_SECONDS. */
export const revalidate = 300;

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

/*
 * The seven feature pieces, in the file's order (3021:6937, 3021:6960,
 * 3021:6981). What each one says is site copy -- home_feature_1 to _7 in
 * lib/copy/registry.ts, by its place here -- and this is the rest of it.
 * `slug` is the project a piece opens; without one the piece is not a link.
 * Nothing in Sanity is the home-goods shop, so that one still isn't.
 *
 * A slug that names a project which is only a draft finds nothing here, so
 * the piece stands as it did and falls back to its own colour and alt --
 * and becomes a link the moment the project is published. Watershed and
 * Our Wedding are both in that state now. Nothing has to change here when
 * they go live.
 *
 * The pictures are the file's Home--Feature slots, in this order.
 */
const FEATURES: {
  layout: FeatureRowLayout;
  /* `color` is for a piece with no project to take one from: the colour its
     picture is wiped in by. STAND-IN, both of them. */
  /* `alt` is for a piece with no project to take a title from: what its
     picture shows. The rest are links and take their project's title. */
  items: { slug?: string; color?: string; alt?: string }[];
}[] = [
  {
    layout: "large-right",
    items: [
      {
        /* project/stake-and-heap in the file; this piece was called
           Celebrating Home while the project was. */
        color: "#C2B4AC",
      },
      {
        slug: "watershed",
        /* project/watershed in the file. It was the deep teal #0D5560 until
           the file moved it; this is the one the variable carries. Kept as
           the fallback for as long as the project is a draft -- it is the
           same colour the project carries, so the piece does not change
           appearance when it starts resolving. */
        color: "#C1D2FE",
      },
    ],
  },
  {
    layout: "large-left",
    items: [
      {
        slug: "help-scout-brand-evolution",
      },
      {
        slug: "icon-snowskates",
      },
    ],
  },
  {
    layout: "20-col",
    items: [
      {
        slug: "burton-seasonal-identities",
      },
    ],
  },
  /*
   * The two newest pieces, on slots 06 and 07. They are last so that the
   * five above keep the slots their pictures were exported for; moving them
   * up would deal every picture to a different shape.
   *
   * STAND-IN copy, both of them. The comps are drawn now, so the pictures
   * are here; there is no project behind either, so neither is a link and
   * both carry their own colour and their own alt text.
   */
  {
    layout: "large-right",
    items: [
      {
        /* Was "a wedding in Vermont". The piece now opens the wedding case
           study, which is Lancaster, Pennsylvania on every page of it --
           the venue is Excelsior, on East King Street. Stand-in copy either
           way, but not a stand-in fact. */
        slug: "our-wedding",
        color: "#EAC5C0",
        alt: "Letterpress wedding invitations for Sarah Petrokonis and Matt Plays, spread face-up, each one drawn with the arched façade of the venue.",
      },
      {
        /* The prAna work lives inside the Island of Misfit Work -- there is
           no prAna project of its own -- so this is where the piece opens.
           The colour below is project/prana in the file, which is what the
           picture is wiped in until the project resolves; after that the
           Island's own colour takes over, and the two are not the same. */
        slug: "the-island-of-misfit-work",
        color: "#BBBFB9",
        alt: "A prAna block print in dark ink on sage: palm fronds, an eight-point star, a rising sun and a stack of balanced stones.",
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

  const copy = await getCopy();

  /* The file's seven feature slots, dealt to the rows in order. */
  let slot = 0;
  const features = FEATURES.map((row) => ({
    layout: row.layout,
    items: row.items.map((item) => {
      const project = projects.find((candidate) => candidate.slug === item.slug);
      const { src, video } = HOME_FEATURES[slot++];
      const leadIn = `home_feature_${slot}_leadin` as FieldKey;
      const statement = `home_feature_${slot}_statement` as FieldKey;
      return {
        leadIn: copy.t(leadIn),
        statement: copy.t(statement),
        edit: copy.editing ? { leadIn: copy.e(leadIn), statement: copy.e(statement) } : undefined,
        href: project ? `/work/${project.slug}` : undefined,
        color: safeColor(project?.color) ?? item.color,
        image: src ? { src, video, alt: project?.title ?? item.alt ?? "" } : undefined,
      };
    }),
  }));

  return (
    <main>
      <HomeHero stack={HOME_STACK} />
      <LogoRow />
      <HomeIntro />
      {/* The zigzag's words are site copy too. The tags are one line with
          commas in it, which is what the header draws as pills. */}
      <WorkZigzag
        id="select-work"
        href="/work"
        title={copy.t("home_work_title")}
        year={copy.t("home_work_year")}
        tags={copy
          .t("home_work_tags")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)}
        description={copy.t("home_work_description")}
        cta={copy.t("home_work_button")}
        edit={
          copy.editing
            ? {
                title: copy.e("home_work_title"),
                year: copy.e("home_work_year"),
                tags: copy.e("home_work_tags"),
                tagsText: copy.t("home_work_tags"),
                description: copy.e("home_work_description"),
                cta: copy.e("home_work_button"),
              }
            : undefined
        }
        images={HOME_CAROUSEL}
      />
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
