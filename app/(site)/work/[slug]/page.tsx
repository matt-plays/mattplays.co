import type { Metadata } from "next";
import { DEFAULT_OG_IMAGE } from "@/lib/ogImage";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import BlockRenderer from "@/components/blocks";
import CaseStudyHero from "@/components/CaseStudyHero";
import type { ProjectCard, ProjectDetail } from "@/components/blocks/types";
import PreFooter from "@/components/PreFooter";
import ProjectList from "@/components/ProjectList";
import { isEditing } from "@/lib/edit/session";
import { client } from "@/sanity/lib/client";
import { sanityFetch } from "@/sanity/lib/fetch";
import { urlFor } from "@/sanity/lib/image";
import { brandSurface, inkOnBrandSurface } from "@/lib/brandSurface";
import { allProjectsQuery, projectBySlugQuery, projectSlugsQuery } from "@/sanity/lib/queries";

export async function generateStaticParams() {
  const slugs = await client.fetch<string[]>(projectSlugsQuery);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await sanityFetch<ProjectDetail | null>({
    query: projectBySlugQuery,
    params: { slug },
    tags: ["project"],
  });
  if (!project) return {};
  // Exported pages title the tab with just the project name (og/twitter match).
  return {
    title: { absolute: project.title ?? "Work" },
    description: project.description ?? undefined,
    openGraph: {
      title: project.title ?? undefined,
      description: project.description ?? undefined,
      images: project.heroVisual
        ? [{ url: urlFor(project.heroVisual).width(1200).height(630).auto("format").url() }]
        : [DEFAULT_OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: project.title ?? undefined },
  };
}

/** Only allow safe CSS color values into the inline styles / style tag. */
function safeColor(color?: string | null) {
  if (!color) return undefined;
  return /^[#a-zA-Z0-9(),.%\s-]+$/.test(color) ? color.trim() : undefined;
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [project, projects] = await Promise.all([
    sanityFetch<ProjectDetail | null>({
      query: projectBySlugQuery,
      params: { slug },
      tags: ["project"],
    }),
    sanityFetch<ProjectCard[]>({ query: allProjectsQuery, tags: ["project"] }),
  ]);
  if (!project) notFound();

  /* In edit mode the copy on this page can be changed where it stands and
     saved to the project's draft (lib/edit/session.ts). The id is the
     published one whichever of the two the page was drawn from. */
  const edit = (await isEditing()) ? { id: project._id.replace(/^drafts\./, "") } : undefined;

  /* The hero surface flips with the mode now, so its ink has to follow it
     rather than the page's. Both arrive as one light-dark() value, resolved
     in the cascade -- see lib/brandSurface. */
  const color = safeColor(project.color);
  const colorDark = safeColor(project.colorDark);
  const surface = brandSurface(color, colorDark);
  const brandInk = inkOnBrandSurface(color, colorDark);
  /*
   * The 2026 hero is one image on all twenty-four columns, which opens out to
   * the width of the window as the page moves. 2400 wide is about twice the
   * widest it is ever drawn, for dense screens.
   *
   * heroVisual is the fallback for a project with no thumbnail set.
   */
  const heroSource = project.primaryThumbnail ?? project.heroVisual;
  /* Whatever the hero is drawn from is what describes it. */
  const heroAlt = (heroSource as { alt?: string | null } | null)?.alt ?? undefined;
  const heroImage = heroSource
    ? urlFor(heroSource).width(2400).auto("format").url()
    : undefined;

  return (
    /* .cs-page is what gives the hero's sheet of colour a layer of its own:
       it makes main a stacking context, so the sheet sits under the page and
       over the page's surface rather than behind both. It also holds the
       name of the timeline the sheet fades on, which is declared inside the
       hero (styles/sections.css).

       data-mode="on-project" is the whole page reading as a page on the
       project's colour for as long as the colour is up: the greys are cut
       from the colour's own ink instead of being the page's own opaque greys,
       so the text section that arrives under the hero while the sheet is
       still out has a muted rank that works on a colour (styles/theme.css,
       On-project mode). It is set here, on the server, rather than when the
       hero's observer first runs, so that it is already right at the first
       paint and still right in the two cases where the colour never goes --
       less motion asked for, and no scroll-driven animations. The hero takes
       it off again when the sheet has faded, which is the only case where
       the colour does go.

       Both of the mode's inputs are the pair the hero's own type already
       wears: the colour, and the ink picked at that colour's luminance. The
       ink is what makes the mode right on a dark project colour as well as a
       pale one -- see lib/brandSurface. */
    <main
      className="cs-page"
      data-mode={color ? "on-project" : undefined}
      style={
        color
          ? ({
              "--project-surface": surface,
              "--project-ink": brandInk,
            } as CSSProperties)
          : undefined
      }
    >
      {/* Background images aren't discovered until CSSOM builds; preload the
          above-fold hero so it starts alongside the document. */}
      {heroImage ? (
        <link rel="preload" as="image" href={heroImage} fetchPriority="high" />
      ) : null}
      {/*
        The 2026 hero puts the nav inside the section, over the project's
        colour, with no background of its own.

        Two things make that work, and both are route-scoped because the nav
        is global chrome. The nav gives back the room it takes (a bottom
        margin of minus its own height), so the hero's colour starts at the
        top of the screen instead of below the nav. It stays in the flow, and
        sticky, like everywhere else: it is still wherever it would have been
        anyway -- below the promo bar if that is ever switched back on -- and
        it still holds to the top of the window once the page has moved.

        Setting --ink-on-brand here is what carries the nav's contents,
        including the theme toggle, onto the brand colour: the readers in
        components.css pick it up on their own. Only the two hover/press
        tints and the resting outline border (16% of the ink, like
        border/default) have to be repeated, because theme.css can re-point them for
        the fixed surfaces it knows by class, and the nav is not one of them
        -- .hero-casestudy--nav is on the nav site-wide and only painted on
        this route.

        The fallback on the descendant rule is not decoration: once the page
        has scrolled the bar is a pill on the page's own surface, which
        clears --ink-on-brand (styles/components.css, Site nav), and these
        links sit inside it.
      */}
      {color ? (
        <style
          dangerouslySetInnerHTML={{
            __html:
              `.navigation.hero-casestudy--nav {\n                 margin-bottom: calc(-1 * var(--nav-height));\n                 background-color: transparent;\n                 --ink-on-brand: ${brandInk};\n                 --button-outline-bg-hover: color-mix(in srgb, ${brandInk} 10%, transparent);\n                 --button-outline-bg-active: color-mix(in srgb, ${brandInk} 16%, transparent);\n                 --button-outline-border: color-mix(in srgb, ${brandInk} 16%, transparent);\n                 color: var(--ink-on-brand);\n               }\n               .navigation.hero-casestudy--nav .nav-link,\n               .navigation.hero-casestudy--nav .mono,\n               .navigation.hero-casestudy--nav .text {\n                 color: var(--ink-on-brand, var(--content-primary));\n               }`,
          }}
        />
      ) : null}
      <CaseStudyHero
        title={project.title ?? "Work"}
        summary={project.description}
        year={project.year}
        roles={project.roles}
        color={surface}
        ink={brandInk}
        image={heroImage ? { src: heroImage, alt: heroAlt } : undefined}
        edit={edit}
      />
      <BlockRenderer blocks={project.body} edit={edit} />
      <ProjectList projects={projects} currentSlug={slug} />
      <PreFooter />
    </main>
  );
}
