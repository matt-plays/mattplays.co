import type { ReactNode } from "react";

/**
 * HeadlineRow -- TextRow / Headline Row (2 Col), 2811:6187: a headline in
 * Site/Title/Large on the first eight columns, and copy on the other sixteen
 * that runs in two columns of eight.
 *
 * The first eight columns are the same eight a ListSection gives its label,
 * so down a page the headings share one edge and the content another.
 */
export interface HeadlineRowProps {
  head: ReactNode;
  id?: string;
  children: ReactNode;
  /**
   * The copy is one continuous piece of prose rather than a set of separate
   * statements, so a paragraph may break across the two columns and the
   * columns can come out even. Off by default: a row whose paragraphs are
   * each their own point keeps each one whole (styles/sections.css).
   */
  flow?: boolean;
  /**
   * In edit mode, what makes the copy an editing region (lib/copy/core.ts
   * `eRich`). It brings its own contents, so `children` is not drawn then.
   */
  bodyEdit?: Record<string, unknown>;
}

export default function HeadlineRow({ head, id, children, flow, bodyEdit }: HeadlineRowProps) {
  return (
    <section className={`headline-row${flow ? " headline-row--flow" : ""}`} id={id}>
      <div className="container-width w-container">
        <div className="headline-row__grid">
          <h2 className="site-title-lg headline-row__head">{head}</h2>
          {bodyEdit ? (
            <div className="site-body-sm headline-row__body" {...bodyEdit} />
          ) : (
            <div className="site-body-sm headline-row__body">{children}</div>
          )}
        </div>
      </div>
    </section>
  );
}
