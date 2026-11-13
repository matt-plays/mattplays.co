/*
 * The ring's slots, shared by the page (which crops an image for each) and
 * the component (which places them). Kept out of RingCta.tsx because that is
 * a client module, and a server component cannot read values from one.
 *
 * These are the four Image Placeholder shapes the file deals round the ring,
 * in its order: widths in hundredths of the 1920 container, and the pixel
 * size to ask the image pipeline for.
 */
export const RING_SLOTS = [
  { ratio: "1 / 1", width: 17.995, crop: [800, 800] },
  { ratio: "4 / 5", width: 16.105, crop: [720, 900] },
  { ratio: "16 / 9", width: 23.978, crop: [1040, 585] },
  { ratio: "3 / 4", width: 15.566, crop: [690, 920] },
] as const;

/** The file draws 21. */
export const RING_COUNT = 21;
