import type { Metadata } from "next";
import Button from "@/components/Button";
import ContactForm from "@/components/ContactForm";
import CopyLink from "@/components/CopyLink";
import ListSection, { NumberedRow } from "@/components/ListSection";
import PageHeader from "@/components/PageHeader";
import PreFooter from "@/components/PreFooter";
import ProjectGrid from "@/components/ProjectGrid";
import { EMAIL } from "@/components/SiteLinks";
import type { ProjectCard } from "@/components/blocks/types";
import { sanityFetch } from "@/sanity/lib/fetch";
import { allProjectsQuery } from "@/sanity/lib/queries";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Matt Plays about brand identity, art direction, and web design.",
  openGraph: { title: "Contact" },
  twitter: { title: "Contact" },
};

/**
 * Contact.
 *
 * Top to bottom: the page's name, the form, what there is to hire me for,
 * how that tends to go, a few pieces of work, and the ring.
 *
 * The form is the page: it is the first thing under the name, and the ring's
 * "Get in touch" at the foot of the page goes back up to it.
 *
 * DRAFT COPY. The services and the approach are written here, from the About
 * page's own words, to be read in place and rewritten; neither has a home in
 * Sanity.
 */

const SERVICES = [
  {
    title: "Brand identity",
    body: "Logos, type, color, and the\u00a0system that ties them together. Built to look the\u00a0part on day one\u00a0— and hold up for years after.",
  },
  {
    title: "Art direction",
    body: "Setting the\u00a0tone for a\u00a0campaign, a\u00a0launch, or a\u00a0shoot. Then sweating the\u00a0delivery, right down to production\u00a0cuts.",
  },
  {
    title: "Web design",
    body: "Marketing sites and portfolios, designed in Figma and built for real. Expressive up front, systematic underneath.",
  },
  {
    title: "Design systems",
    body: "Components, tokens, and guidelines that help a team go deeper and faster. Less reinventing, more making.",
  },
];

const APPROACH = [
  {
    title: "A point of view",
    body: "I’ll bring opinions, ask the obvious questions, and stay curious about what you bring to the table. Projects are better when\u00a0woven.",
  },
  {
    title: "Systems underneath",
    body: "The fun part up top, the\u00a0sturdy part below. Every project leaves with the\u00a0tools to keep it going\u00a0— with or without\u00a0me.",
  },
  {
    title: "Start to finish",
    body: "From the\u00a0first direction doc to the\u00a0last export. It matters most wherever the\u00a0work comes to life, so that’s where I\u00a0stay.",
  },
];

/* How many pieces of work the page shows: two rows of the grid. */
const WORK_COUNT = 4;

export default async function ContactPage() {
  let projects: ProjectCard[] = [];
  try {
    projects = await sanityFetch<ProjectCard[]>({ query: allProjectsQuery, tags: ["project"] });
  } catch {
    // The page stands without its work.
  }

  return (
    <main className="contact">
      <PageHeader
        title="Contact"
        subhead="Got a brand to build, a site to shape, or a sidequest in mind? Fill in the form, or write to me directly — whichever’s easier."
      />

      <section className="contact__form">
        <div className="container-width w-container">
          <ContactForm />
          <p className="site-label contact__direct">
            Or skip the form:{" "}
            <CopyLink value={EMAIL} href={`mailto:${EMAIL}`}>
              {EMAIL}
            </CopyLink>
          </p>
        </div>
      </section>

      <ListSection label="Services" id="services">
        {SERVICES.map((service, i) => (
          <NumberedRow key={service.title} index={i + 1} title={service.title}>
            {service.body}
          </NumberedRow>
        ))}
      </ListSection>

      <ListSection label="Approach" id="approach">
        {APPROACH.map((step, i) => (
          <NumberedRow key={step.title} index={i + 1} title={step.title}>
            {step.body}
          </NumberedRow>
        ))}
      </ListSection>

      {projects.length ? (
        <section className="contact__work">
          <div className="container-width w-container">
            <div className="contact__work-head">
              <h2 className="site-title-lg contact__work-title">Work</h2>
              <Button href="/work" variant="outline" arrow>
                See all
              </Button>
            </div>
            <ProjectGrid projects={projects.slice(0, WORK_COUNT)} />
          </div>
        </section>
      ) : null}

      <PreFooter contactHref="#form" />
    </main>
  );
}
