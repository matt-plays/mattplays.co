import type { ReactNode } from "react";
import { ArrowUpRightIcon, BrokenLinkIcon } from "@/components/IconButton";

/**
 * ListSection — the shell the 2026 About page is built from (2811:5723 and
 * its two siblings): a label in Site/Title/Large on the first eight columns,
 * content on the other sixteen, and the whole 208 of section padding below.
 *
 * Values, Experience and Press differ only in what fills the right column.
 * Experience and Press are one `.ListSection-Item` in the file, and their two
 * row shapes are exported from here for the same reason: they are not
 * independent components, they are this section's rows. Values fills the
 * column with an accordion (components/Accordion).
 */

export interface ListSectionProps {
  /** The section's name. */
  label: ReactNode;
  id?: string;
  children: ReactNode;
  /** Spans the whole container below the grid rather than sitting in the
      content column. */
  footer?: ReactNode;
  /**
   * Something of the section's own follows it on the page -- the logo row
   * under Experience. The space it closes with is set on its own for that
   * case (styles/sections.css), apart from every other list section's.
   */
  followed?: boolean;
}

export default function ListSection({ label, id, children, footer, followed }: ListSectionProps) {
  return (
    <section className={`list-section${followed ? " list-section--followed" : ""}`} id={id}>
      <div className="container-width w-container">
        <div className="list-section__grid">
          <h2 className="site-title-lg list-section__label">{label}</h2>
          <div className="list-section__content">{children}</div>
        </div>
        {footer ? <div className="list-section__footer">{footer}</div> : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Experience */

export interface ExperienceRowProps {
  years: string;
  company: string;
  role: string;
  location: string;
}

/**
 * One line: who it was for in Site/Body/Small, with the job after it in
 * Site/Micro, then when, then where. The years are an outlined tag and the
 * place a quiet one (Tag, 2765:5876).
 *
 * The name is Site/Body/Small (18) and not Site/Subhead (21), which is what
 * it was: at 21 the name was a heading with metadata hung off it, and the
 * row read as a stack of small headlines rather than as a list. The file
 * sets both lists' names on Body/Small (2811:6226).
 */
export function ExperienceRow({ years, company, role, location }: ExperienceRowProps) {
  return (
    <div className="list-row">
      <div className="list-row__main list-row__role">
        <h3 className="site-body-sm list-row__name">{company}</h3>
        <p className="site-micro list-row__meta">{role}</p>
      </div>
      <div className="list-row__mid">
        <span className="site-micro tag list-row__tag list-row__tag--outline">{years}</span>
      </div>
      <span className="site-micro tag list-row__tag">{location}</span>
    </div>
  );
}

/* ----------------------------------------------------------------- Press */

export interface PressRowProps {
  label: string;
  /** A few words after the name, in Site/Micro: what was featured, or what
      kind of piece it was. */
  note?: string;
  /** Whose work it was about: the tag. */
  source?: string;
  /** Where it is. A piece with nowhere to go is a row and not a link. */
  href?: string;
  /** It was somewhere once and the page is gone: the row ends in a broken
      link, and the pointer over it says there is no way in. */
  gone?: boolean;
}

/**
 * The file draws a row ending in a small arrow button; here the whole row is
 * the link and the button is its decoration, which gives a target the size
 * of the row and an accessible name that reads "Inside Marketing Design at
 * Help Scout, Help Scout".
 *
 * A piece whose page no longer exists keeps its row, since it still
 * happened: the button at the end is a broken link, named as one for
 * anything that reads the page.
 */
export function PressRow({ source, label, note, href, gone }: PressRowProps) {
  const content = (
    <>
      <span className="list-row__main list-row__role">
        <span className="site-body-sm list-row__name">{label}</span>
        {note ? <span className="site-micro list-row__meta">{note}</span> : null}
      </span>
      <span className="list-row__mid">
        {source ? (
          <span className="site-micro tag list-row__tag list-row__tag--outline">{source}</span>
        ) : null}
      </span>
    </>
  );

  if (gone) {
    return (
      <div className="list-row list-row--press list-row--gone">
        {content}
        <span
          className="icon-button icon-button--outline list-row__go"
          role="img"
          aria-label="Link no longer available"
        >
          <BrokenLinkIcon />
        </span>
      </div>
    );
  }

  if (!href || href === "#") {
    return <div className="list-row list-row--press">{content}</div>;
  }

  return (
    <a
      className="list-row list-row--press"
      href={href}
      {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {content}
      <span className="icon-button icon-button--outline list-row__go" aria-hidden="true">
        <ArrowUpRightIcon />
      </span>
    </a>
  );
}

/* --------------------------------------------------------------- Numbered */

export interface NumberedRowProps {
  /** Where it comes in its list, from 1. */
  index: number;
  title: string;
  children: ReactNode;
}

/**
 * A numbered line with a paragraph beside it: its place in the list in
 * Site/Micro, a name in Site/Subhead, and a few sentences in Site/Body/Extra
 * Small. The contact page's services and approach are lists of these.
 */
export function NumberedRow({ index, title, children }: NumberedRowProps) {
  return (
    <div className="list-row list-row--numbered">
      <span className="site-micro list-row__index">{String(index).padStart(2, "0")}</span>
      <h3 className="site-subhead list-row__title">{title}</h3>
      <p className="site-body-xs list-row__body">{children}</p>
    </div>
  );
}
