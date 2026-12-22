/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import HeadlineRow from "@/components/HeadlineRow";
import LogoRow from "@/components/home/LogoRow";
import ImageSection from "@/components/ImageSection";
import InfoPhotoStrip from "@/components/InfoPhotoStrip";
import PageHeader from "@/components/PageHeader";
import PreFooter from "@/components/PreFooter";
import ListSection, { ExperienceRow, PressRow, ValueGrid, ValueItem } from "@/components/ListSection";
import RichCopy from "@/components/copy/RichCopy";
import StatusLine from "@/components/StatusLine";
import { getCopy } from "@/lib/copy/server";
import { sanityFetch } from "@/sanity/lib/fetch";
import { allProjectsQuery } from "@/sanity/lib/queries";

/* The status line turns over every five minutes (lib/onRotation.ts), and a
   static page only finds that out by being made again. This is what makes
   the About page worth making again; it has to be a literal, so it cannot be imported.
   Keep it equal to ROTATION_SECONDS. */
export const revalidate = 300;

/**
 * The About page, from the 2026 design (2661:5357).
 *
 * It opens as every page does, with its name; then the bio: a statement over
 * two columns of copy, beside a portrait. After that the file stacks content and
 * photography alternately -- strip, values, collage, experience, photo,
 * press, photo, colophon, photo -- and three of those content sections are
 * the same ListSection with different things in it: the values set out two
 * across, the experience and the press as one-line rows. It closes with the
 * ring.
 *
 * Every section closes on space-2xl, which is how the file punctuates this
 * page; the last photograph closes on space-3xl, as the pre-footer does.
 *
 * The bio is the file's copy. The values are the site's wording where the two
 * differ. The experience list is the site's, not the file's: the draft has no Watershed row and one placeholder date on every
 * line. Where the two disagree the real copy wins.
 *
 * The page is "About" in the nav and lives at /about.
 */

export const metadata: Metadata = {
  title: "About",
  openGraph: {
    title: "About",
    images: [
      "https://uploads-ssl.webflow.com/61168d8d7bfc7bb8d1da7df2/63bad0f8e91f66a343384a92_Personal-MetaImage.png",
    ],
  },
  twitter: {
    title: "About",
    images: [
      "https://uploads-ssl.webflow.com/61168d8d7bfc7bb8d1da7df2/63bad0f8e91f66a343384a92_Personal-MetaImage.png",
    ],
  },
};

/*
 * The words on this page are site copy (lib/copy/registry.ts, the about_*
 * names): the statement, the bio, the four section headings, the colophon,
 * and the three lists -- values, experience, press -- whose rows the Studio
 * can add to and reorder. What is left here is the page: which section
 * follows which, and the photographs between them.
 *
 * Each value's marker is a project's colour, as the file has them: Help
 * Scout Brand Evolution, Burton Web Design, Acadia Type Hike, Epicurrence,
 * Icon Snowskates, Help Scout Microbrands. A press piece marked `gone` had
 * a page that no longer exists, and is drawn with a broken link.
 */

/** A press row as the list holds it: only the title is always there. */
type PressItem = { _key?: string; label: string; note?: string; source?: string; href?: string; gone?: boolean };

export default async function AboutPage() {
  /*
   * The bio's links go to project pages, and a project that is still a draft
   * has no page: /work/watershed is a 404 until Watershed is published. So
   * the link is asked for rather than assumed -- the same bargain the home
   * page's feature rows strike -- and until the project is there the name
   * goes out to the company's own site, as it did before. Nothing has to
   * change here the day it is published.
   */
  const copy = await getCopy();
  let slugs: string[] | null = null;
  try {
    const projects = await sanityFetch<{ slug: string | null }[]>({
      query: allProjectsQuery,
      tags: ["project"],
    });
    slugs = projects.flatMap((project) => (project.slug ? [project.slug] : []));
  } catch {
    // Not knowing is not the same as knowing it is missing: links stand.
  }
  /* Where a link in the copy really goes. A case study that is there, or
     anything that is not a case study, goes where it says. One that is not
     published goes to the company instead if there is one to go to, and
     otherwise is drawn as plain words. */
  const elsewhere: Record<string, string> = { watershed: "https://watershed.com/" };
  const href = (to: string): string | null => {
    const slug = to.match(/^\/work\/([^/?#]+)/)?.[1];
    if (!slug || !slugs || slugs.includes(slug)) return to;
    return elsewhere[slug] ?? null;
  };
  const bio = copy.eRich("about_bio");
  const colophon = copy.eRich("about_colophon");

  return (
    <main>
      {/* Hero/About (3109:7564): the page header, then the bio -- a statement
          over two columns of copy on fourteen columns, standing on the same
          line as what is on the last eight: the portrait, and the status
          line under it as its caption. */}
      <PageHeader title={copy.editing ? copy.span("about_title") : copy.t("about_title")} />

      <section className="about-bio">
        <div className="container-width w-container">
          <div className="about-bio__grid">
            <div className="about-bio__copy">
              {/* One sentence, one ink: no lead-in and muted remainder. */}
              <p className="site-title-lg statement" {...copy.e("about_statement")}>
                {copy.t("about_statement")}
              </p>
              {/*
                The bio, in the two layers the file sets it in (Hero/About,
                3109:7565): four paragraphs, two to a column. The columns
                here are the browser's, balanced by height rather than cut
                where the file cuts them, and a paragraph is never split
                across the gutter (styles/sections.css).

                The links are the copy's own, and each is asked about before
                it is drawn (`href` above), so one to a case study that is
                still a draft does not become a link to a 404.
              */}
              {bio ? (
                <div className="site-body-sm about-bio__body" {...bio} />
              ) : (
                <div className="site-body-sm about-bio__body">
                  <RichCopy value={copy.rich("about_bio")} href={href} />
                </div>
              )}
            </div>
            <div className="about-bio__aside">
              {/* 2:3, as the file draws it, and the photograph is 2:3 too. */}
              <div className="about-bio__portrait">
                <img
                  src="/images/About-Portrait.webp"
                  srcSet="/images/About-Portrait-800.webp 800w, /images/About-Portrait.webp 1600w"
                  width={1600}
                  height={2400}
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  loading="eager"
                  decoding="async"
                  alt="Matt Plays"
                />
              </div>
              {/* The live line, under the portrait: the sky over Hopkinton and
                  what is playing. It renders nothing at all when there is
                  neither, and the portrait then stands on the row's foot. */}
              <StatusLine className="about-bio__status" />
            </div>
          </div>
        </div>
      </section>

      <InfoPhotoStrip />

      {/* About-Values (2811:6197): all six at once, two across. Each has a
          marker in a project's colour that is only seen under the pointer,
          when the other five step back. */}
      <ListSection label={copy.span("about_values_label")}>
        <ValueGrid>
          {copy.rows("about_values").map((value, i) => (
            <ValueItem
              key={value._key ?? i}
              title={value.title}
              body={value.body}
              color={value.color}
              edit={{
                title: copy.eRow("about_values", value, "title"),
                body: copy.eRow("about_values", value, "body"),
              }}
            />
          ))}
        </ValueGrid>
      </ListSection>

      <ImageSection
        layout="collage"
        images={[
          { src: "/images/Info-PhotoGrid-01.webp", width: 1506, height: 1132 },
          { src: "/images/Info-PhotoGrid-02.webp", width: 1006, height: 754 },
          { src: "/images/Info-PhotoGrid-03.webp", width: 564, height: 564 },
        ]}
      />

      {/* About-Experience (2811:6226): the list, then the home page's row of
          marks under it, with the section's own space after that. */}
      <ListSection label={copy.span("about_experience_label")} id="experience" followed>
        {copy.rows("about_experience").map((item, i) => (
          <ExperienceRow
            key={item._key ?? i}
            years={item.years}
            company={item.company}
            role={item.role}
            location={item.location}
            edit={{
              years: copy.eRow("about_experience", item, "years"),
              company: copy.eRow("about_experience", item, "company"),
              role: copy.eRow("about_experience", item, "role"),
              location: copy.eRow("about_experience", item, "location"),
            }}
          />
        ))}
      </ListSection>
      <div className="about-logos">
        <LogoRow />
      </div>

      <ImageSection
        images={[{ src: "/images/Personal-WoodStreet-Office-5505.webp", width: 2000, height: 1333 }]}
      />

      <ListSection label={copy.span("about_press_label")} id="press-mentions">
        {(copy.rows("about_press") as PressItem[]).map((item, i) => (
          <PressRow
            key={item._key ?? i}
            label={item.label}
            note={item.note}
            source={item.source}
            href={item.href}
            gone={item.gone}
            edit={
              copy.editing
                ? {
                    label: copy.eRow("about_press", item, "label"),
                    note: copy.eRow("about_press", item, "note"),
                    source: copy.eRow("about_press", item, "source"),
                  }
                : undefined
            }
          />
        ))}
      </ListSection>

      <ImageSection
        layout="bleed"
        ratio="4 / 3"
        images={[{ src: "/images/Personal-WoodStreet-Office-5442.webp", width: 2000, height: 1333 }]}
      />

      {/*
        Colophon: the same headline row the bio is set in. What the site is
        set in and what it is made with, as it is built now: the faces are
        the ones in styles/typography.css, and the rest is the stack in
        package.json and where it is hosted.
      */}
      <HeadlineRow
        head={copy.span("about_colophon_label")}
        id="colophon"
        flow
        bodyEdit={colophon ?? undefined}
      >
        <RichCopy value={copy.rich("about_colophon")} />
      </HeadlineRow>

      <ImageSection
        closing
        images={[{ src: "/images/Info-Photo-03.webp", width: 2000, height: 1125 }]}
      />

      <PreFooter />
    </main>
  );
}
