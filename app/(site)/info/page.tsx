/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import HeadlineRow from "@/components/HeadlineRow";
import LogoRow from "@/components/home/LogoRow";
import ImageSection from "@/components/ImageSection";
import InfoPhotoStrip from "@/components/InfoPhotoStrip";
import PageHeader from "@/components/PageHeader";
import PreFooter from "@/components/PreFooter";
import ListSection, { ExperienceRow, PressRow, ValueGrid, ValueItem } from "@/components/ListSection";
import StatusLine from "@/components/StatusLine";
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
 * The page is "About" in the nav and lives at /info.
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

const experience = [
  { years: "2026 – Present", company: "Watershed", role: "Principal Brand Designer", location: "Remote" },
  { years: "2022 – 25", company: "Help Scout", role: "Creative Director", location: "Remote" },
  { years: "2022", company: "Thrive Global", role: "Staff Designer → Creative Director", location: "Remote" },
  { years: "2019 – 21", company: "Help Scout", role: "Senior Brand Designer → Lead Brand Designer", location: "Remote" },
  { years: "2015 – 19", company: "Burton Snowboards", role: "Digital Designer → Lead Designer", location: "Burlington, VT" },
  { years: "2012 – 15", company: "HubSpot", role: "Design & Video Associate", location: "Cambridge, MA" },
  { years: "2008 – 20", company: "Icon Snowskates", role: "Co-founder & Creative Lead", location: "New England" },
  { years: "2006 – Present", company: "Freelance & self-directed work", role: "Designer & Art Director", location: "New England" },
];

/*
 * Each value's marker is a project's colour, as the file has them: Help Scout
 * Brand Evolution, Burton Web Design, Acadia Type Hike, Epicurrence, Icon
 * Snowskates, Help Scout Microbrands.
 */
const values = [
  {
    color: "#D9CAE5",
    title: "Work wherever",
    body: "Good work happens anywhere. With the right remote environment, people can find focus, foster real connection, and do their best work.",
  },
  {
    color: "#C4A25F",
    title: "Sweat the delivery",
    body: "Follow through on craft, from creative direction right down to production cuts. It matters most wherever work comes\u00a0to\u00a0life.",
  },
  {
    color: "#FF957A",
    title: "Bring your whole self",
    body: "Tap into your own experiences & perspectives and be curious about what others bring to the table. Projects are better when woven.",
  },
  {
    color: "#9CB1B4",
    title: "Create a safe space",
    body: "The best work comes out of rooms where it’s okay to be wrong before you’re right. Build that room—for you and for\u00a0others.",
  },
  {
    color: "#E6D2A2",
    title: "Trust the process",
    body: "Process creates room for discovery. Even the most complex projects become possible by breaking things up into manageable chunks.",
  },
  {
    color: "#BEB0BF",
    title: "Take the scenic route",
    body: "You really gotta make room for play. The\u00a0better ideas show up when you’re holding on loosely enough for a\u00a0happy accident to happen.",
  },
];

/*
 * In the file's order, tagged as the file tags them. `note` is the few words
 * the file sets after each name: what was featured, or what kind of piece it
 * was. The first nine are the file's own; the rest are from the press list
 * in the stats inventory, where the file still has a placeholder.
 *
 * A piece marked `gone` had a page that no longer exists, and is drawn with
 * a broken link.
 */
const press: { label: string; note?: string; source?: string; href?: string; gone?: boolean }[] = [
  { source: "Personal", href: "https://www.a1.gallery/website/sarah-matt", label: "A1 Gallery", note: "Sarah & Matt wedding site" },
  { source: "Personal", href: "https://workspaces.xyz/p/503-matt-plays", label: "Workspaces Desk Setup", note: "Hopkinton, MA office" },
  { source: "Personal", href: "https://thelist.thenounproject.com/thelist/matt-plays", label: "Noun Project’s The List", note: "Best Designers of 2024" },
  { source: "Help Scout", href: "https://www.typewolf.com/site-of-the-day/help-scout-2023", label: "Typewolf Site of the Day", note: "helpscout.com" },
  { source: "Help Scout", href: "https://www.navbar.gallery/navbar/help-scout", label: "Navbar Gallery", note: "helpscout.com navigation" },
  { source: "Personal", href: "https://www.killerportfolio.com/by/matt-plays", label: "Killer Portfolio", note: "mattplays.co" },
  { source: "Help Scout", href: "https://insidemarketingdesign.co/at/help-scout", label: "Inside Marketing Design at Help Scout", note: "Podcast" },
  { source: "Help Scout", href: "https://www.typewolf.com/site-of-the-day/in-the-works", label: "Typewolf Site of the Day", note: "In the Works blog" },
  { source: "Help Scout", href: "https://onepagelove.com/against-the-grain", label: "One Page Love", note: "Against the Grain series" },
  { source: "Help Scout", href: "https://youtu.be/MgM7Lad8TNw", label: "Figma Remote Design Critiques", note: "Talk" },
  { source: "Type Hike", href: "http://typehike.com/exhibitions/", label: "Poler Portland & Laguna Exhibits", note: "Exhibit" },
  { source: "Type Hike", href: "https://www.fastcodesign.com/3064964/60-designers-create-posters-for-their-favorite-national-parks", label: "Fast Company Design", note: "Feature" },
  { source: "Type Hike", href: "http://gearpatrol.com/2016/10/27/type-hike-national-parks-posters/", label: "Gear Patrol", note: "Feature" },
  { source: "Type Hike", href: "https://huckberry.com/store/type-hike", label: "Huckberry", note: "Feature" },
  { source: "Type Hike", href: "http://www.typeroom.eu/article/type-hike-typography-service-great-wide-usa-nature", label: "Typeroom", note: "Feature" },
  { source: "Type Hike", href: "http://typehike.com/exhibitions/2017/4/26/rei", label: "REI", note: "Feature" },
  { source: "Icon Snowskates", gone: true, label: "Honorable Mention on The Berrics" },
  { source: "Icon Snowskates", href: "http://www.webdesign-inspiration.com/web-design/iconsnowskates-com-20500", label: "Webdesign Inspiration", note: "Feature" },
  { source: "Icon Snowskates", href: "https://ecomm.design/site/icon-snowskates/", label: "eComm Design", note: "Feature" },
  { source: "Icon Snowskates", gone: true, label: "The Chive" },
];

export default async function InfoPage() {
  /*
   * The bio's links go to project pages, and a project that is still a draft
   * has no page: /work/watershed is a 404 until Watershed is published. So
   * the link is asked for rather than assumed -- the same bargain the home
   * page's feature rows strike -- and until the project is there the name
   * goes out to the company's own site, as it did before. Nothing has to
   * change here the day it is published.
   */
  let slugs: string[] = [];
  try {
    const projects = await sanityFetch<{ slug: string | null }[]>({
      query: allProjectsQuery,
      tags: ["project"],
    });
    slugs = projects.flatMap((project) => (project.slug ? [project.slug] : []));
  } catch {
    // Every link falls back to somewhere that exists.
  }
  const watershed = slugs.includes("watershed");

  return (
    <main>
      {/* Hero/About (3109:7564): the page header, then the bio -- a statement
          over two columns of copy on fourteen columns, standing on the same
          line as what is on the last eight: the portrait, and the status
          line under it as its caption. */}
      <PageHeader title="About" />

      <section className="about-bio">
        <div className="container-width w-container">
          <div className="about-bio__grid">
            <div className="about-bio__copy">
              {/* One sentence, one ink: no lead-in and muted remainder. */}
              <p className="site-title-lg statement">
                New England-based designer with a thing for skateboarding, rock climbing,
                and chicken parm&rsquo;
              </p>
              {/*
                The file's copy (Hero/About, 3109:7565), which sets it as two
                layers of two paragraphs: Body and Body (Column 2). The two
                columns here are the browser's, balanced by height rather than
                cut where the file cuts them -- with four paragraphs of about
                one length it falls the same way, and a paragraph is never
                split across the gutter (styles/sections.css).

                The links are the site copy's, not the file's: five, all to
                project pages. The file draws one, on Watershed, and takes it
                out to watershed.com; here it goes to the case study once
                there is one (see `watershed` above).
              */}
              <div className="site-body-sm about-bio__body">
                <p>
                  I&rsquo;m Matt Plays. I make brands that look the part and live up to their
                  missions. I&rsquo;ve spent over a decade in-house at category-defining brands
                  like HubSpot, <a href="/work/burton-seasonal-identities">Burton</a>,{" "}
                  <a href="/work/help-scout-brand-evolution">Help Scout</a>, and now{" "}
                  {watershed ? (
                    <a href="/work/watershed">Watershed</a>
                  ) : (
                    <a href="https://watershed.com/" target="_blank" rel="noreferrer">
                      Watershed
                    </a>
                  )}
                  .
                </p>
                <p>
                  Well-made brands create virtuous cycles. They communicate a product&rsquo;s
                  value, deliver on the promise, and earn trust along the way. My design practice
                  is all about making those stars align.
                </p>
                <p>
                  Right now, I&rsquo;m finding fun in emerging technologies, playing with
                  juxtapositions (like art and science), and bouncing from one medium to another.
                </p>
                <p>
                  Away from the desk, I stay curious and inspired by music, art, and{" "}
                  <a href="/work/acadia-type-hike">getting outside</a>. Most days, you can find me{" "}
                  <a href="/work/the-island-of-misfit-work">tinkering on a project</a> or being
                  comfy at home with my wife and two cats. Hopefully basking in the sun to good tunes. See
                  you out there.
                </p>
              </div>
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
      <ListSection label="Values">
        <ValueGrid>
          {values.map((value) => (
            <ValueItem key={value.title} {...value} />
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
      <ListSection label="Experience" id="experience" followed>
        {experience.map((item) => (
          <ExperienceRow key={`${item.years}-${item.company}`} {...item} />
        ))}
      </ListSection>
      <div className="about-logos">
        <LogoRow />
      </div>

      <ImageSection
        images={[{ src: "/images/Personal-WoodStreet-Office-5505.webp", width: 2000, height: 1333 }]}
      />

      <ListSection label="Press and mentions" id="press-mentions">
        {press.map((item) => (
          <PressRow key={`${item.label}-${item.note ?? ""}`} {...item} />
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
      <HeadlineRow head="Colophon" id="colophon" flow>
        <p>
          This site is typeset in four typefaces.{" "}
          <a href="https://universalsans.com/" target="_blank" rel="noreferrer">
            Universal Sans Display
          </a>{" "}
          does most of the talking, from the headlines down to the body copy.{" "}
          <a href="https://fonts.floriankarsten.com/fk-grotesk" target="_blank" rel="noreferrer">
            FK Grotesk Mono
          </a>{" "}
          handles the small stuff: labels, dates, and metadata.{" "}
          <a href="https://www.luzi-type.ch/spezia" target="_blank" rel="noreferrer">
            Spezia Extended Bold
          </a>{" "}
          shows up as an all-caps label face, and{" "}
          <a href="https://klim.co.nz/retail-fonts/tiempos-text/" target="_blank" rel="noreferrer">
            Tiempos Text
          </a>{" "}
          steps in whenever someone is being quoted.
        </p>
        <p>
          The design foundation is MPDS, my personal design system and token library. Layouts
          and components were designed by hand in{" "}
          <a href="https://figma.com/" target="_blank" rel="noreferrer">
            Figma
          </a>{" "}
          and built in{" "}
          <a href="https://nextjs.org/" target="_blank" rel="noreferrer">
            Next.js 16
          </a>{" "}
          with React 19, and most of the motion is plain CSS. Case studies and blog posts live
          in{" "}
          <a href="https://www.sanity.io/" target="_blank" rel="noreferrer">
            Sanity
          </a>
          , the logo row is balanced by Logo Soup, and the newsletter runs through{" "}
          <a href="https://kit.com/" target="_blank" rel="noreferrer">
            Kit
          </a>
          . The site is hosted on{" "}
          <a href="https://vercel.com/" target="_blank" rel="noreferrer">
            Vercel
          </a>{" "}
          and was developed with{" "}
          <a href="https://claude.com/claude-code" target="_blank" rel="noreferrer">
            Claude Code
          </a>
          .
        </p>
      </HeadlineRow>

      <ImageSection
        closing
        images={[{ src: "/images/Info-Photo-03.webp", width: 2000, height: 1125 }]}
      />

      <PreFooter />
    </main>
  );
}
