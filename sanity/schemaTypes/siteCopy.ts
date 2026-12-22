import { defineArrayMember, defineField, defineType } from "sanity";
import { FIELDS, GROUPS, LISTS, SITE_COPY_TYPE, type Rich } from "@/lib/copy/registry";

/**
 * Site copy: the words on every page that is not a case study or a post.
 *
 * One document, one field to a line of copy, grouped by page. The fields are
 * not written here. They are made from the list in lib/copy/registry.ts, the
 * same list the site reads its defaults from and edit mode takes its
 * addresses from, so the three cannot drift: a line added there is a field
 * here and a place on the page at once.
 *
 * A field left empty falls back to the site's built-in line, and the
 * placeholder is that line -- so an empty field shows what the page is
 * saying, and clearing one is how to get the built-in line back.
 *
 * Paragraph fields are deliberately narrow: paragraphs, bold, italics and
 * links. That is everything the page editor can draw and write
 * (lib/edit/portable.ts), which is what lets the same copy be changed here
 * or on the page without one undoing what the other understands.
 */

const text = (value: Rich) => value.map((paragraph) => paragraph.map((run) => run.text).join("")).join(" ¶ ");

const paragraphs = defineArrayMember({
  type: "block",
  styles: [{ title: "Normal", value: "normal" }],
  lists: [],
  marks: {
    decorators: [
      { title: "Bold", value: "strong" },
      { title: "Italic", value: "em" },
    ],
    annotations: [
      {
        name: "link",
        type: "object",
        title: "Link",
        fields: [
          {
            name: "href",
            type: "url",
            title: "URL",
            validation: (rule) => rule.uri({ allowRelative: true, scheme: ["http", "https", "mailto"] }),
          },
          { name: "blank", type: "boolean", title: "Open in new tab", initialValue: false },
        ],
      },
    ],
  },
});

const fields = Object.entries(FIELDS).map(([name, field]) => {
  if (field.kind === "rich") {
    return defineField({
      name,
      title: field.title,
      group: field.group,
      type: "array",
      of: [paragraphs],
      description: `Built in: ${text(field.value as Rich)}`,
    });
  }
  return defineField({
    name,
    title: field.title,
    group: field.group,
    type: field.kind === "lines" ? "text" : "string",
    ...(field.kind === "lines" ? { rows: 3 } : {}),
    placeholder: field.value as string,
  });
});

const lists = Object.entries(LISTS).map(([name, list]) =>
  defineField({
    name,
    title: list.title,
    group: list.group,
    type: "array",
    description: "Rows can be added, removed and dragged into order. Left empty, the site shows its built-in list.",
    of: [
      defineArrayMember({
        type: "object",
        name: `${name}_row`,
        fields: list.fields.map((field) => {
          const base = { name: field.name, title: field.title };
          if (field.kind === "flag") return defineField({ ...base, type: "boolean" });
          if (field.kind === "lines") return defineField({ ...base, type: "text", rows: 3 });
          if (field.kind === "url") {
            return defineField({
              ...base,
              type: "url",
              validation: (rule) => rule.uri({ allowRelative: true, scheme: ["http", "https", "mailto"] }),
            });
          }
          return defineField({ ...base, type: "string" });
        }),
        preview: {
          select: { title: list.fields[0].name, subtitle: list.fields[1]?.name ?? list.fields[0].name },
        },
      }),
    ],
  }),
);

export const siteCopy = defineType({
  name: SITE_COPY_TYPE,
  title: "Site copy",
  type: "document",
  groups: GROUPS.map((group, i) => ({ name: group.name, title: group.title, default: i === 0 })),
  fields: [...fields, ...lists],
  preview: { prepare: () => ({ title: "Site copy" }) },
});
