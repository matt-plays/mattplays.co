import RingCta from "@/components/home/RingCta";
import { ringImages } from "@/lib/ringImages";

/**
 * PreFooterCTA (2969:9179) for any page: the ring of work, with its own
 * pictures. The home page renders RingCta directly, with the list it already
 * has; every other page that closes with the ring uses this.
 */
export default async function PreFooter() {
  return <RingCta images={await ringImages()} />;
}
