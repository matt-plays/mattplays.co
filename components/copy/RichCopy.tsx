import { Fragment, type ReactNode } from "react";
import type { Rich } from "@/lib/copy/registry";

/**
 * Paragraphs of site copy, drawn.
 *
 * `Rich` is paragraphs of runs (lib/copy/registry.ts). This draws the runs
 * -- bold, italic, links -- and leaves what a paragraph is to whoever is
 * using it, because the site has several: a <p> in the bio, a span that
 * holds a sentence together in the status line.
 *
 * `href` is asked about every link before it is drawn and may send it
 * somewhere else, or nowhere (null draws the words without a link). That is
 * how a link to a case study that has not been published yet avoids being a
 * link to a 404.
 *
 * No hooks and no server calls, so it works in either kind of component.
 */
export function runs(paragraph: Rich[number], href?: (to: string) => string | null): ReactNode {
  return paragraph.map((run, i) => {
    let node: ReactNode = run.text.split("\n").map((piece, j, all) => (
      <Fragment key={j}>
        {piece}
        {j < all.length - 1 ? <br /> : null}
      </Fragment>
    ));
    if (run.em) node = <em>{node}</em>;
    if (run.strong) node = <strong>{node}</strong>;
    if (run.href) {
      const to = href ? href(run.href) : run.href;
      if (to) {
        const outside = /^https?:/i.test(to);
        node = (
          <a href={to} {...(run.blank || (outside && to !== run.href) ? { target: "_blank", rel: "noreferrer" } : {})}>
            {node}
          </a>
        );
      }
    }
    return <Fragment key={i}>{node}</Fragment>;
  });
}

export default function RichCopy({ value, href }: { value: Rich; href?: (to: string) => string | null }) {
  return (
    <>
      {value.map((paragraph, i) => (
        <p key={i}>{runs(paragraph, href)}</p>
      ))}
    </>
  );
}
