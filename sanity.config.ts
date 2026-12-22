"use client";

import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { apiVersion, dataset, projectId } from "./sanity/env";
import { schemaTypes } from "./sanity/schemaTypes";

export default defineConfig({
  name: "mattplays",
  title: "mattplays.co",
  basePath: "/studio",
  projectId,
  dataset,
  schema: { types: schemaTypes },
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Content")
          .items([
            S.documentTypeListItem("project").title("Projects"),
            S.documentTypeListItem("changelogEntry").title("Changelog"),
            S.documentTypeListItem("blogPost").title("Blog posts"),
            S.divider(),
            S.listItem()
              .title("Site settings")
              .id("siteSettings")
              .child(S.document().schemaType("siteSettings").documentId("siteSettings")),
            /* One document, like the settings: the words on the home page,
               About, contact and the footer (sanity/schemaTypes/siteCopy). */
            S.listItem()
              .title("Site copy")
              .id("siteCopy")
              .child(S.document().schemaType("siteCopy").documentId("siteCopy")),
          ]),
    }),
    visionTool({ defaultApiVersion: apiVersion }),
  ],
});
