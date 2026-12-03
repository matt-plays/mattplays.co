/*
 * The ring's slots, shared by the page (which crops an image for each) and
 * the component (which places them). Kept out of RingCta.tsx because that is
 * a client module, and a server component cannot read values from one.
 *
 * These are the four Image Placeholder shapes the file deals round the ring,
 * in its order: widths in hundredths of the 1600 container (429.2, 384.1,
 * 571.9 and 371.3 in the file), and the pixel size to ask the image pipeline
 * for.
 */
export const RING_SLOTS = [
  { ratio: "1 / 1", width: 26.825, crop: [900, 900] },
  { ratio: "4 / 5", width: 24.006, crop: [820, 1025] },
  { ratio: "16 / 9", width: 35.744, crop: [1200, 675] },
  { ratio: "3 / 4", width: 23.206, crop: [780, 1040] },
] as const;

/** The file draws 15 on its own ring. The ring here is a quarter larger than
    that, and 15 left gaps in it, so it is dealt 18: the same spacing, near
    enough, and a number that does not put two of one shape side by side
    where the ring closes. */
export const RING_COUNT = 18;
