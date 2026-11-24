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
}

export default function HeadlineRow({ head, id, children }: HeadlineRowProps) {
  return (
    <section className="headline-row" id={id}>
      <div className="container-width w-container">
        <div className="headline-row__grid">
          <h2 className="site-title-lg headline-row__head">{head}</h2>
          <div className="site-body-sm headline-row__body">{children}</div>
        </div>
      </div>
    </section>
  );
}
