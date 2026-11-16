import Link from "next/link";
import Button from "@/components/Button";
import type { NavLinkItem, SocialLink } from "@/sanity/lib/types";

export interface FooterProps {
  footerLinks?: NavLinkItem[] | null;
  socials?: SocialLink[] | null;
}

/**
 * Fallbacks mirror the live Webflow footer. The newsletter form posts to the
 * same Kit (ConvertKit) endpoint the export uses.
 */
/*
 * These now mirror the 2026 footer (2739:5643) — Work / Info / Blog / Shop,
 * with Changelog moved down into the Explore column, matching Nav.tsx.
 *
 * NOTE: siteSettings defines footerLinks today, so this list does not render
 * on the live site. Adding Blog to the footer is a content edit in the Studio.
 */
const FALLBACK_NAV: NavLinkItem[] = [
  { label: "Work", href: "/work" },
  { label: "Info", href: "/info" },
  { label: "Blog", href: "/blog" },
  { label: "Shop", href: "/shop" },
];

const CONNECT_LINKS: NavLinkItem[] = [
  { label: "Contact", href: "mailto:matt@mattplays.co" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/mattplays" },
  { label: "Email", href: "mailto:matt@mattplays.co" },
];

/* 2026 Explore column: Changelog / Styleguide / Colophon. Press is gone. */
const EXPLORE_LINKS: NavLinkItem[] = [
  { label: "Changelog", href: "/changelog" },
  { label: "Styleguide", href: "/style-guide" },
  { label: "Colophon", href: "/info#colophon" },
];

const FALLBACK_SOCIALS: SocialLink[] = [
  { label: "Instagram", url: "https://www.instagram.com/mattplays.co/" },
  { label: "Dribbble", url: "https://dribbble.com/mattplays" },
  { label: "Twitter", url: "https://twitter.com/mattplays_" },
];

const NEWSLETTER_ACTION = "https://app.kit.com/forms/7829009/subscriptions";

function TextLink({ link }: { link: NavLinkItem }) {
  const href = link.href ?? "#";
  const className = `site-label footer__link${link.comingSoon ? " disabled" : ""}`;
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {link.label}
      </Link>
    );
  }
  return (
    <a
      href={href}
      className={className}
      {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {link.label}
    </a>
  );
}

function LinkList({ title, links }: { title: string; links: NavLinkItem[] }) {
  return (
    <div className="footer__list">
      <h2 className="site-label-caps footer__list-title">{title}</h2>
      <ul>
        {links.map((link) => (
          <li key={link.label}>
            <TextLink link={link} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer({ footerLinks, socials }: FooterProps) {
  // Webflow parity: the live footer marks Changelog `.disabled` (hidden on
  // mobile). If the Sanity nav items don't carry the comingSoon flag, inherit
  // it from the fallback entry with the same label.
  const fallbackComingSoon = new Map(
    FALLBACK_NAV.map((l) => [(l.label ?? "").toLowerCase(), l.comingSoon]),
  );
  const navLinks = (footerLinks?.length ? footerLinks : FALLBACK_NAV).map((link) => ({
    ...link,
    comingSoon:
      link.comingSoon ?? fallbackComingSoon.get((link.label ?? "").toLowerCase()),
  }));
  // Webflow parity: the FOLLOW column omits networks already listed under
  // CONNECT (LinkedIn), even though the Sanity socials list includes them.
  const connectLabels = new Set(CONNECT_LINKS.map((l) => (l.label ?? "").toLowerCase()));
  const allSocials = socials?.length ? socials : FALLBACK_SOCIALS;
  const followLinks = allSocials.filter(
    (s) => !connectLabels.has((s.label ?? "").toLowerCase()),
  );

  /*
   * Footer/Default (2509:9493). Top to bottom on the container: the mark; the
   * site's sections set large beside the newsletter; a hairline; three lists
   * of small links beside the sign-off.
   *
   * The root keeps the `footer` class: styles/theme.css hangs the footer's
   * own ink and button tints on it.
   */
  return (
    <footer className="footer">
      <div className="container-width w-container footer__container">
        <Link href="/" className="footer__mark">
          {/* The mark, turning. A plain img: it is an animated gif. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/Portfolio-Logo.gif" loading="lazy" decoding="async" alt="Matt Plays home" />
        </Link>

        <div className="footer__lead">
          <nav className="footer__nav" aria-label="Footer">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href ?? "#"}
                className={`site-title-md footer__nav-link${link.comingSoon ? " disabled" : ""}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="footer__newsletter">
            <label className="site-label" htmlFor="email_address">
              Stay up to date with my new monthly newsletter, &ldquo;One Cool Thing&rdquo;
            </label>
            <form
              id="email-form"
              name="email-form"
              action={NEWSLETTER_ACTION}
              method="post"
              className="footer__form"
            >
              <input
                className="footer__input"
                maxLength={256}
                name="email_address"
                placeholder="Drop your email address here"
                type="email"
                id="email_address"
                required
              />
              <Button type="submit">Subscribe</Button>
            </form>
          </div>
        </div>

        <hr className="footer__rule" />

        <div className="footer__base">
          <div className="footer__lists">
            <LinkList title="Connect" links={CONNECT_LINKS} />
            <LinkList title="Explore" links={EXPLORE_LINKS} />
            <LinkList
              title="Follow"
              links={followLinks.map((social) => ({ label: social.label, href: social.url }))}
            />
          </div>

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
