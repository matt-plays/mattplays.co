/*
 * The ring's slots, shared by the page (which crops an image for each) and
 * the component (which places them). Kept out of RingCta.tsx because that is
 * a client module, and a server component cannot read values from one.
 *
 * These are the four Image Placeholder shapes the file deals round the ring,
 * in its order: widths in hundredths of the 1600 container (380, 340, 506 and
 * 329 in the file), and the pixel size to ask the image pipeline for.
 */
export const RING_SLOTS = [
  { ratio: "1 / 1", width: 23.75, crop: [900, 900] },
  { ratio: "4 / 5", width: 21.25, crop: [820, 1025] },
  { ratio: "16 / 9", width: 31.625, crop: [1200, 675] },
  { ratio: "3 / 4", width: 20.5625, crop: [780, 1040] },
] as const;

/** The file draws 15: fewer than the 21 it started with, and each larger. */
export const RING_COUNT = 15;
