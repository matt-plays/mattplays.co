import Link from "next/link";
import Button from "@/components/Button";
import CopyLink from "@/components/CopyLink";
import type { NavLinkItem, SocialLink } from "@/sanity/lib/types";

/*
 * The links the site's chrome is made of, and the two pieces built from them
 * that the footer and the nav's menu both show: the lists of small links and
 * the newsletter. They are part of the design and live here, in the code;
 * they change when the comp does.
 */

/*
 * Nav Links (2509:9070): Work / About / Blog / Shop. "About" is the page at
 * /info. Blog and Shop are not open yet: each is a name with nowhere to go,
 * reading as any other, that says "Coming soon" at the pointer.
 */
export const NAV_LINKS: NavLinkItem[] = [
  { label: "Work", href: "/work" },
  { label: "About", href: "/info" },
  { label: "Blog", href: "/blog", comingSoon: true },
  { label: "Shop", href: "/shop", comingSoon: true },
];

/** The address the site writes to and gives out. */
export const EMAIL = "matt@mattplays.co";

/** A link in one of the lists; `copy` makes it one that copies instead of
    opening (components/CopyLink). */
type ListLink = NavLinkItem & { copy?: string };

/*
 * Connect. Contact is the contact page. Email does not open a mail app: it
 * copies the address, and shows a copy icon on the way.
 */
export const CONNECT_LINKS: ListLink[] = [
  { label: "Contact", href: "/contact" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/mattplays" },
  { label: "Email", href: `mailto:${EMAIL}`, copy: EMAIL },
];

/* 2026 Explore column: Changelog / Styleguide / Colophon. Press is gone. */
export const EXPLORE_LINKS: NavLinkItem[] = [
  { label: "Changelog", href: "/changelog" },
  { label: "Styleguide", href: "/style-guide" },
  { label: "Colophon", href: "/info#colophon" },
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
  const className = `site-label footer__link${link.comingSoon ? " disabled" : ""}`;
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

/** Footer List (3139:15563): a caps title over a column of small links. */
export function LinkList({ title, links }: { title: string; links: ListLink[] }) {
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

/** Connect / Explore / Follow, side by side. */
export function LinkLists({ socials }: { socials?: SocialLink[] | null }) {
  return (
    <div className="footer__lists">
      <LinkList title="Connect" links={CONNECT_LINKS} />
      <LinkList title="Explore" links={EXPLORE_LINKS} />
      <LinkList title="Follow" links={followLinks(socials)} />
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
export function Newsletter({ id = "email_address" }: { id?: string }) {
  return (
    <div className="footer__newsletter">
      <label className="site-label" htmlFor={id}>
        Stay up to date with my monthly newsletter, &ldquo;One Cool Thing&rdquo;
      </label>
      <form action={NEWSLETTER_ACTION} method="post" className="footer__form">
        <input
          className="footer__input"
          maxLength={256}
          name="email_address"
          placeholder="Drop your email address here"
          type="email"
          id={id}
          required
        />
        <Button type="submit">Subscribe</Button>
      </form>
    </div>
  );
}
