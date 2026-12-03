import { RING_COUNT } from "@/components/home/ring";
import type { RingImage } from "@/components/home/RingCta";
import { homeRing } from "@/lib/homeVisuals";

/**
 * The pictures for the ring at the foot of a page (PreFooterCTA), on every
 * page. They are the file's own, slot by slot, and a place with nothing in
 * it yet is an empty box (lib/homeVisuals).
 */
export async function ringImages(): Promise<RingImage[]> {
  return homeRing(RING_COUNT);
}
