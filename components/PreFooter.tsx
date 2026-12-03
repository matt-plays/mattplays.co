import RingCta from "@/components/home/RingCta";
import { ringImages } from "@/lib/ringImages";

/**
 * PreFooterCTA (2969:9179) for any page: the ring of work, with its own
 * pictures. The home page renders RingCta directly, with the list it already
 * has; every other page that closes with the ring uses this.
 *
 * Its second button is "Get in touch", to the contact page. The contact page
 * points it at its own form instead (`contactHref`).
 */
export default async function PreFooter({ contactHref }: { contactHref?: string }) {
  return <RingCta images={await ringImages()} contactHref={contactHref} />;
}
