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

export const metadata: Metadata = {
  title: "Coming soon",
  description: "A new site, not quite done.",
};

/**
 * Home, grayboxed.
 *
 * The 2026 page (2650:1691), top to bottom as it is on redesign/2026 — the
 * hero collage, the logo row, the statement, the zigzag, three feature rows,
 * the testimonial and the ring — but with every picture an empty box
 * (lib/homeVisuals has no filled slots on this branch) and every word a
 * stand-in. Nothing is fetched from Sanity and nothing links to a project:
 * the interior pages are all Coming Soon.
 */

/* GRAYBOX: the zigzag's words. */
const ZIGZAG = {
  title: "Select wumbles",
  year: "20XX",
  tags: ["Zib", "Zab", "Wumbling", "Floo"],
  href: "/work",
  description:
    "A cross-section of zibs, zabs and wumbles for in-house sneeps and freelance floozles.",
};

/* GRAYBOX: the feature rows' lines, with nowhere to go and no colour to
   wipe in by — the wipe falls back to the surface. */
const FEATURES: {
  layout: FeatureRowLayout;
  items: { leadIn: string; statement: string }[];
}[] = [
  {
    layout: "large-right",
    items: [
      {
        leadIn: "Celebrating the glunk",
        statement: "with a new wumble-works launching in 20XX",
      },
      {
        leadIn: "Accelerating the zizzle economy",
        statement: "by bringing a whatsit to life online, at events, and out-of-home",
      },
    ],
  },
  {
    layout: "large-left",
    items: [
      {
        leadIn: "Humanizing robot snoozles",
        statement: "on a marketing site (and beyond)",
      },
      {
        leadIn: "Shipping snow snoozles",
        statement: "worldwide for over a decade after co-founding a thing with a name",
      },
    ],
  },
  {
    layout: "full",
    items: [
      {
        leadIn: "Creating expressive flumments",
        statement: "and seasonal identities for a legendary somebody",
      },
    ],
  },
];

export default function Home() {
  /* The file's five feature slots, dealt to the rows in order — all empty
     here, so each item draws the file's Image Placeholder. */
  let slot = 0;
  const features = FEATURES.map((row) => ({
    layout: row.layout,
    items: row.items.map((item) => {
      const { src, more } = HOME_FEATURES[slot++];
      return {
        leadIn: item.leadIn,
        statement: item.statement,
        image: src ? { src, alt: "", more } : undefined,
      };
    }),
  }));

  return (
    <main>
      <HomeHero stack={HOME_STACK} />
      <LogoRow />
      <HomeIntro />
      <WorkZigzag id="select-work" {...ZIGZAG} images={HOME_CAROUSEL} />
      {features.map((row) => (
        <FeatureRow key={row.layout} layout={row.layout} items={row.items} />
      ))}
      <HomeProof />
      <RingCta images={homeRing(RING_COUNT)} />
      {/* A panel for trying motion values on the page; only with ?tune. */}
      <MotionTuner />
    </main>
  );
}
