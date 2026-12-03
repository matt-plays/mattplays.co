import PromoBarLoader from "@/components/PromoBarLoader";

/**
 * Promo banner — graybox edition.
 *
 * The banner from the main branch (Portfolio Core 2026, 3243:9255), carried
 * over with its 5x5 dot loader, pinned to the top of the window and saying
 * the one true thing on a page of stand-ins. No Sanity, no overrides, no
 * link: the message is the message.
 */
const MESSAGE = "News site coming soon";

export default function PromoBar() {
  return (
    <aside className="promo-banner">
      <div className="container-width promo-banner__inner">
        <p className="promo-banner__text">{MESSAGE}</p>
        <PromoBarLoader />
      </div>
    </aside>
  );
}
