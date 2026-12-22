import LineReveal from "@/components/LineReveal";
import type { ReactNode } from "react";

/**
 * PageHeader -- the top of a page (TextRow / Page Header, 2783:5655): its
 * name in Site/Display, with the open section space (208) above it and the
 * default section space (128) below. Every page that opens with a name opens
 * with this, so they all start at the same height and hand over to their
 * content at the same distance.
 *
 * `subhead` is the file's Show Subhead: a few lines in Site/Subhead on the
 * last six columns, standing on the headline's last line. The case study and
 * blog post heroes are the same row with more under it, and use these same
 * classes (styles/sections.css, Page header).
 */
export interface PageHeaderProps {
  title: ReactNode;
  subhead?: ReactNode;
}

export default function PageHeader({ title, subhead }: PageHeaderProps) {
  return (
    <header className="page-header" data-hero="">
      <div className="container-width w-container">
        <div className="page-header__row">
          <h1 className="site-display page-header__title">
            {/* Every page's headline arrives as the home hero's does. Only a
                line of text can: anything else is put there as it is. */}
            {typeof title === "string" ? (
              <LineReveal text={title} autoplay delay="var(--hero-headline-delay)" />
            ) : (
              title
            )}
          </h1>
          {subhead ? <p className="site-subhead page-header__subhead">{subhead}</p> : null}
        </div>
      </div>
    </header>
  );
}
