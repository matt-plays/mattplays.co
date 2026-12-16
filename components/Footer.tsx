import Link from "next/link";
import FooterBanner from "@/components/FooterBanner";
import HoverTag from "@/components/HoverTag";
import Mark from "@/components/Mark";
import { LinkLists, NAV_LINKS, Newsletter } from "@/components/SiteLinks";
import type { SocialLink } from "@/sanity/lib/types";

export interface FooterProps {
  socials?: SocialLink[] | null;
}

/*
 * The grid is always drawn as twenty-four and the stylesheet puts away the
 * ones that are not there: twelve below 991, six below 767 (styles/tokens.css,
 * --grid-columns). The columns that remain are flex items that grow, so the
 * twelve left at tablet land exactly on the twelve-column lines -- the three
 * grids nest, so this is the same geometry read coarser, not a second grid
 * drawn over the first.
 *
 * One number here and in components/FooterBanner, which draws the same
 * twenty-four over its picture.
 */
const GRID_COLUMNS = 24;

/*
 * Footer/Default (2509:9493). The large links are the nav's, in the nav's
 * order: Work / About / Blog / Shop. Like the nav's they are part of the
 * design and live in the code (components/SiteLinks, which also has the
 * small lists and the newsletter that this shares with the nav's menu); the
 * footerLinks field in Sanity is no longer read.
 */
export default function Footer({ socials }: FooterProps) {
  const navLinks = NAV_LINKS;

  /*
   * Footer/Default (2509:9493). Top to bottom on the container: the mark; the
   * site's sections set large beside the newsletter; a hairline; three lists
   * of small links beside the sign-off.
   *
   * The root keeps the `footer` class: styles/theme.css hangs the footer's
   * own ink and button tints on it.
   */
  return (
    <footer className="footer" data-mode="clay">
      <FooterBanner />

      {/* The grid, exposed. The footer is where the page admits how it is
          built, so the columns everything else is set on are drawn here
          rather than implied. Behind the content and out of the accessibility
          tree: it is the page's construction lines, not information. */}
      <div className="footer__grid" aria-hidden="true">
        <div className="footer__grid-track">
          {Array.from({ length: GRID_COLUMNS }, (_, i) => (
            <span key={i} className="footer__column" />
          ))}
        </div>
      </div>

      {/* The footer's own content. RevealFooter measures this to know how
          much of the window is left for the banner over it.

          .container-width alone, not .w-container: this is a flex column, and
          the clearfix ::before and ::after the ported sheet gives .w-container
          become items of it, each taking a gap -- 48 more over the mark and 48
          more under the sign-off than the padding asks for. */}
      <div className="container-width footer__container" data-footer-body="">
        <Link href="/" className="footer__mark">
          <Mark label="Matt Plays home" />
        </Link>

        <div className="footer__lead">
          <nav className="footer__nav" aria-label="Footer">
            {navLinks.map((link) =>
              /* Not open yet: the name, with nowhere to go (see Nav.tsx). */
              link.comingSoon ? (
                <HoverTag key={link.label}>
                  <span
                    aria-disabled="true"
                    aria-label={`${link.label}, coming soon`}
                    className="site-title-md footer__nav-link footer__nav-link--soon"
                  >
                    {link.label}
                  </span>
                </HoverTag>
              ) : (
                <Link
                  key={link.label}
                  href={link.href ?? "#"}
                  className="site-title-md footer__nav-link"
                >
                  {link.label}
                </Link>
              ),
            )}
          </nav>

          <Newsletter />
        </div>

        <hr className="footer__rule" />

        <div className="footer__base">
          <LinkLists socials={socials} />

          <div className="footer__signoff">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/portfolio-footer-arrow.svg"
              loading="lazy"
              decoding="async"
              alt=""
              className="footer__arrow"
            />
            <p className="site-label-caps footer__tagline">made remotely in new england, usa</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/portfolio-footer-logo-new-eng.webp"
              loading="lazy"
              decoding="async"
              alt=""
              className="footer__new-england"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
