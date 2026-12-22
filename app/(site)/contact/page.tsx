import type { Metadata } from "next";
import Button from "@/components/Button";
import ContactForm from "@/components/ContactForm";
import CopyLink from "@/components/CopyLink";
import ListSection, { NumberedRow } from "@/components/ListSection";
import PageHeader from "@/components/PageHeader";
import PreFooter from "@/components/PreFooter";
import ProjectGrid from "@/components/ProjectGrid";
import { EMAIL } from "@/components/SiteLinks";
import { getCopy } from "@/lib/copy/server";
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

/* What is offered and how the work goes are site copy now: the
   contact_services and contact_approach lists in lib/copy/registry.ts, with
   the rest of this page's words beside them. */

const WORK_COUNT = 4;

export default async function ContactPage() {
  const copy = await getCopy();
  let projects: ProjectCard[] = [];
  try {
    projects = await sanityFetch<ProjectCard[]>({ query: allProjectsQuery, tags: ["project"] });
  } catch {
    // The page stands without its work.
  }

  return (
    <main className="contact">
      <PageHeader
        title={copy.editing ? copy.span("contact_title") : copy.t("contact_title")}
        subhead={copy.span("contact_subhead")}
      />

      <section className="contact__form">
        <div className="container-width w-container">
          <ContactForm />
          <p className="site-label contact__direct">
            {copy.span("contact_direct")}{" "}
            <CopyLink value={EMAIL} href={`mailto:${EMAIL}`}>
              {EMAIL}
            </CopyLink>
          </p>
        </div>
      </section>

      <ListSection label={copy.span("contact_services_label")} id="services">
        {copy.rows("contact_services").map((service, i) => (
          <NumberedRow
            key={service._key ?? i}
            index={i + 1}
            title={service.title}
            edit={{
              title: copy.eRow("contact_services", service, "title"),
              body: copy.eRow("contact_services", service, "body"),
            }}
          >
            {service.body}
          </NumberedRow>
        ))}
      </ListSection>

      <ListSection label={copy.span("contact_approach_label")} id="approach">
        {copy.rows("contact_approach").map((step, i) => (
          <NumberedRow
            key={step._key ?? i}
            index={i + 1}
            title={step.title}
            edit={{
              title: copy.eRow("contact_approach", step, "title"),
              body: copy.eRow("contact_approach", step, "body"),
            }}
          >
            {step.body}
          </NumberedRow>
        ))}
      </ListSection>

      {projects.length ? (
        <section className="contact__work">
          <div className="container-width w-container">
            <div className="contact__work-head">
              <h2 className="site-title-lg contact__work-title" {...copy.e("contact_work_title")}>
                {copy.t("contact_work_title")}
              </h2>
              <Button href="/work" variant="outline" arrow>
                {copy.span("contact_work_button")}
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
