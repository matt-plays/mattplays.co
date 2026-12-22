import Link from "next/link";
import FooterBanner from "@/components/FooterBanner";
import HoverTag from "@/components/HoverTag";
import Mark from "@/components/Mark";
import { LinkLists, NAV_LINKS, Newsletter } from "@/components/SiteLinks";
import { getCopy } from "@/lib/copy/server";
import type { SocialLink } from "@/sanity/lib/types";

export interface FooterProps {
  socials?: SocialLink[] | null;
}

/*
 * Footer/Default (2509:9493). The large links are the nav's, in the nav's
 * order: Work / About / Blog / Shop. Like the nav's they are part of the
 * design and live in the code (components/SiteLinks, which also has the
 * small lists and the newsletter that this shares with the nav's menu); the
 * footerLinks field in Sanity is no longer read.
 */
export default async function Footer({ socials }: FooterProps) {
  const navLinks = NAV_LINKS;
  const copy = await getCopy();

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

      {/* No drawn grid over the clay. The columns are exposed on the
          picture above and nowhere else: over the banner they are an accent
          on a photograph, and over a flat clay panel of links they were a
          texture behind the words. components/FooterBanner draws them. */}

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

          <Newsletter copy={copy} />
        </div>

        <hr className="footer__rule" />

        <div className="footer__base">
          <LinkLists socials={socials} copy={copy} />

          <div className="footer__signoff">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/portfolio-footer-arrow.svg"
              loading="lazy"
              decoding="async"
              alt=""
              className="footer__arrow"
            />
            <p className="site-label-caps footer__tagline" {...copy.e("footer_signoff")}>
              {copy.t("footer_signoff")}
            </p>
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
