import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import { getCopy } from "@/lib/copy/server";
import PreFooter from "@/components/PreFooter";
import ProjectGrid from "@/components/ProjectGrid";
import type { ProjectCard } from "@/components/blocks/types";
import { sanityFetch } from "@/sanity/lib/fetch";
import { allProjectsQuery } from "@/sanity/lib/queries";

export const metadata: Metadata = {
  title: "Work",
  openGraph: { title: "Work" },
  twitter: { title: "Work" },
};

/**
 * Work index: the "Select work" headline over every project, in the
 * two-column grid (components/ProjectGrid).
 */
export default async function WorkPage() {
  const projects = await sanityFetch<ProjectCard[]>({
    query: allProjectsQuery,
    tags: ["project"],
  });

  const copy = await getCopy();

  return (
    <main>
      <PageHeader title={copy.editing ? copy.span("work_title") : copy.t("work_title")} />
      <div className="section-padding">
        <div className="container-width w-container">
          <ProjectGrid projects={projects} />
        </div>
      </div>
      <PreFooter />
    </main>
  );
}
