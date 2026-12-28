import Link from "next/link";
import Button from "@/components/Button";
import CopyLink from "@/components/CopyLink";
import HoverTag from "@/components/HoverTag";
import type { ReactNode } from "react";
import type { Copy } from "@/lib/copy/core";
import type { NavLinkItem, SocialLink } from "@/sanity/lib/types";

/*
 * The links the site's chrome is made of, and the two pieces built from them
 * that the footer and the nav's menu both show: the lists of small links and
 * the newsletter. They are part of the design and live here, in the code;
 * they change when the comp does.
 */

/*
 * Nav Links (2509:9070): Work / About / Blog / Shop. "About" is the page at
 * /about. Blog and Shop are not open yet: each is a name with nowhere to go,
 * reading as any other, that says "Coming soon" at the pointer.
 */
export const NAV_LINKS: NavLinkItem[] = [
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Blog", href: "/blog", comingSoon: true },
  { label: "Shop", href: "/shop", comingSoon: true },
];

/** The address the site writes to and gives out. */
export const EMAIL = "matt@mattplays.co";

/**
 * Whether the closing CTAs offer "Get in touch" beside "See more work": the
 * pre-footer on every page and the ring on the home page. Off until the
 * contact page is up (MP-298); everything the button needs is still in both
 * components, so turning this on is all it takes to bring it back.
 */
export const CONTACT_CTA = false;

/** A link in one of the lists; `copy` makes it one that copies instead of
    opening (components/CopyLink). */
type ListLink = NavLinkItem & { copy?: string };

/*
 * Connect. Contact is not open yet -- the page exists and its form works,
 * but it has not been designed, so it is marked the way Blog and Shop are:
 * a name that reads as any other and says "Coming soon" at the pointer. The
 * address under it is the way through in the meantime, which is why Email
 * copies rather than opening a mail app, and shows a copy icon on the way.
 */
export const CONNECT_LINKS: ListLink[] = [
  { label: "Contact", href: "/contact", comingSoon: true },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/mattplays" },
  { label: "Email", href: `mailto:${EMAIL}`, copy: EMAIL },
];

/* 2026 Explore column: Changelog / Styleguide / Colophon. Press is gone. */
export const EXPLORE_LINKS: NavLinkItem[] = [
  { label: "Changelog", href: "/changelog" },
  { label: "Styleguide", href: "/style-guide" },
  { label: "Colophon", href: "/about#colophon" },
];

const FALLBACK_SOCIALS: SocialLink[] = [
  { label: "Instagram", url: "https://www.instagram.com/mattplays.co/" },
  { label: "on.design", url: "https://on.design/mattplays" },
  { label: "Twitter", url: "https://twitter.com/mattplays_" },
];

/**
 * The Follow list. Webflow parity: it leaves out networks already listed
 * under Connect (LinkedIn), even though the Sanity socials list has them.
 */
export function followLinks(socials?: SocialLink[] | null): NavLinkItem[] {
  const connect = new Set(CONNECT_LINKS.map((link) => (link.label ?? "").toLowerCase()));
  const all = socials?.length ? socials : FALLBACK_SOCIALS;
  return all
    .filter((social) => !connect.has((social.label ?? "").toLowerCase()))
    .map((social) => ({ label: social.label, href: social.url }));
}

function TextLink({ link }: { link: ListLink }) {
  const href = link.href ?? "#";
  const className = "site-body-xs footer__link";
  /*
   * Not open yet, said the way the nav and the footer's own names say it
   * (components/Nav, components/Footer): the name with nowhere to go, and
   * the tag on the pointer to say why. It used to be a working link
   * carrying a `disabled` class, which no stylesheet read and no pointer
   * felt -- it looked open and it went somewhere, which is the one thing
   * "coming soon" must not do.
   */
  if (link.comingSoon) {
    return (
      <HoverTag>
        <span
          aria-disabled="true"
          aria-label={`${link.label}, coming soon`}
          className={`${className} footer__link--soon`}
        >
          {link.label}
        </span>
      </HoverTag>
    );
  }
  if (link.copy) {
    return (
      <CopyLink value={link.copy} href={href} className={className}>
        {link.label}
      </CopyLink>
    );
  }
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

/** Footer List (3139:15563): a title in Body/Small over a column of muted
    links in Body/Extra Small. */
export function LinkList({ title, links }: { title: ReactNode; links: ListLink[] }) {
  return (
    <div className="footer__list">
      <h2 className="site-body-sm footer__list-title">{title}</h2>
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

/** Connect / Explore / Follow, side by side. */
/**
 * These two are drawn twice, by a server component (the footer) and by a
 * client one (the menu), and neither way of reading the site's copy works
 * in both. So they are handed it: `copy` is lib/copy's reader, whichever
 * kind the caller has.
 */
export function LinkLists({ socials, copy }: { socials?: SocialLink[] | null; copy: Copy }) {
  return (
    <div className="footer__lists">
      <LinkList title={copy.span("footer_connect_title")} links={CONNECT_LINKS} />
      <LinkList title={copy.span("footer_explore_title")} links={EXPLORE_LINKS} />
      <LinkList title={copy.span("footer_follow_title")} links={followLinks(socials)} />
    </div>
  );
}

export const NEWSLETTER_ACTION = "https://app.kit.com/forms/7829009/subscriptions";

/**
 * Email Catcher (2772:6404) under its line of copy. It posts to the same Kit
 * (ConvertKit) form the Webflow site used.
 *
 * `id` names the field: the footer and the nav's menu each show one of these
 * on the same page, and two fields cannot share an id.
 */
export function Newsletter({ id = "email_address", copy }: { id?: string; copy: Copy }) {
  return (
    <div className="footer__newsletter">
      {/* The span is what is edited, not the label: a label that is itself
          an editing region sends every click on it to the field instead. */}
      <label className="site-body-xs" htmlFor={id}>
        {copy.span("footer_newsletter_label")}
      </label>
      <form action={NEWSLETTER_ACTION} method="post" className="footer__form">
        <input
          className="footer__input"
          maxLength={256}
          name="email_address"
          placeholder={copy.t("footer_newsletter_placeholder")}
          type="email"
          id={id}
          required
        />
        <Button type="submit">{copy.span("footer_newsletter_button")}</Button>
      </form>
    </div>
  );
}
