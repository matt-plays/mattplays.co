import type { StackImage } from "@/components/home/HeroStack";
import type { RingImage } from "@/components/home/RingCta";
import type { CarouselImage } from "@/components/home/WorkCarousel";

/**
 * The home page's pictures, slot by slot, as they stand in the file ("Home --
 * visuals in situ", 3238:6347).
 *
 * The file has a named slot for every picture on the page: Home--Hero-Stack-01
 * to 06, Home--Carousel-01 to 15, Home--Feature-01 to 05 (each with a second,
 * -Hover, and any number after it, -Hover-02, -Hover-03..., for what the
 * picture goes through under the pointer) and Home--CTA-01 to 15. A slot that has been mocked up is exported from the file, under its own
 * export settings, and kept as
 *
 *   public/images/home/personal--portfolio-home-<slot>.webp
 *
 * (the JPGs they were made from are in the project's Deliverables folder,
 * under the same names). A slot that has nothing in it yet has no picture
 * here either, and the page draws it as the file does: an empty box on the
 * subtle surface.
 *
 * A slot can also be a video in the file. It is exported twice: the still,
 * like any other slot, and one turn of the video as an .mp4 of the same name
 * beside it. The page plays the video and uses the still as its poster
 * (components/home/SlotFilm).
 *
 * So this file is the record of how far the mock-ups have got. To fill a
 * slot: export it, put the .webp beside the others, and add its number to
 * the list below.
 *
 * None of these come from Sanity. Until the page is art-directed for real,
 * the projects' own images are not used on it.
 */

const FILLED = {
  "hero-stack": [1, 2, 3, 4, 5, 6],
  carousel: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  /* 06 and 07 are the wedding and prAna: the rows are wired, the comps are
     not drawn, so the page gives them the file's empty box. */
  feature: [1, 2, 3, 4, 5],
  cta: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
} as const;

/* The slots that are videos in the file. Each is also in FILLED: its still
   is its poster. */
const VIDEOS: Partial<Record<keyof typeof FILLED, readonly number[]>> = {
  "hero-stack": [3],
  carousel: [1, 4],
  feature: [1],
};

/* How many pictures each feature slot goes through after its own: 1 is the
   slot's -Hover alone, 2 adds -Hover-02, and so on. To add one: export it,
   put the .webp beside the others, and raise the slot's number here. */
const FEATURE_HOVERS: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };

type Group = keyof typeof FILLED;

const two = (n: number) => String(n).padStart(2, "0");

/** The picture for a slot, or nothing if the slot is still empty. */
function picture(group: Group, n: number) {
  if (!(FILLED[group] as readonly number[]).includes(n)) return undefined;
  return `/images/home/personal--portfolio-home-${group}-${two(n)}.webp`;
}

/** The pictures a feature slot goes through after its own, named for the
    slot: feature-01-hover, then feature-01-hover-02, feature-01-hover-03... */
function hovers(n: number) {
  return Array.from({ length: FEATURE_HOVERS[n] ?? 0 }, (_, i) => {
    const name = i === 0 ? `feature-${two(n)}-hover` : `feature-${two(n)}-hover-${two(i + 1)}`;
    return `/images/home/personal--portfolio-home-${name}.webp`;
  });
}

/** The video for a slot, if the slot is one. */
function video(group: Group, n: number) {
  return VIDEOS[group]?.includes(n)
    ? `/images/home/personal--portfolio-home-${group}-${two(n)}.mp4`
    : undefined;
}

/*
 * Hero stack. Bottom to top; the first three are what the stack rests on and
 * the others are dealt on to it. The three are the top three of the file's
 * pile: slot 01 the top card, 02 the same shape, set a little to one side so
 * it is seen, and 03 the wide one under them, which the file sets well to
 * the left. Under those the file has 04, 05 and 06, and they are what is
 * dealt.
 */
const STACK: { slot: number; ratio: StackImage["ratio"]; ox?: number; oy?: number }[] = [
  { slot: 3, ratio: "16/9", ox: -8.6 },
  { slot: 2, ratio: "4/5", ox: 2.5, oy: 0.5 },
  { slot: 1, ratio: "4/5" },
  { slot: 4, ratio: "3/2", oy: -2.7 },
  { slot: 5, ratio: "4/5" },
  { slot: 6, ratio: "4/5" },
];

export const HOME_STACK: StackImage[] = STACK.flatMap(({ slot, ...shape }) => {
  const src = picture("hero-stack", slot);
  return src ? [{ id: `hero-stack-${two(slot)}`, src, video: video("hero-stack", slot), ...shape }] : [];
});

/*
 * Carousel. The file numbers its slots by row; the zigzag wants them in the
 * order of its path (in at the top left, along row one, round the turn, back
 * along row two, out at the bottom left), starting from the first tile of
 * row one. The two cuts that lead in come at the end of the list, which is
 * where the path puts them, and the two places before them are off the path:
 * they are what waits to come in, and are empty.
 */
const CAROUSEL: [slot: number | null, ratio: string][] = [
  [1, "1 / 1"],
  [2, "3 / 4"],
  [3, "1 / 1"],
  [4, "4 / 3"],
  [5, "16 / 9"],
  [8, "4 / 5"],
  [9, "1 / 1"],
  [13, "1 / 1"],
  [12, "3 / 4"],
  [11, "4 / 3"],
  [10, "1 / 1"],
  [14, "1 / 1"],
  [15, "3 / 2"],
  [null, "1 / 1"],
  [null, "3 / 2"],
  [7, "1 / 1"],
  [6, "3 / 2"],
];

export const HOME_CAROUSEL: CarouselImage[] = CAROUSEL.map(([slot, ratio], i) => ({
  id: slot ? `carousel-${two(slot)}` : `carousel-waiting-${i}`,
  src: slot ? picture("carousel", slot) : undefined,
  video: slot ? video("carousel", slot) : undefined,
  ratio,
}));

/* Feature rows, in the order they come down the page: the two of the first
   row, the two of the second, and the one across. `more` is the slot's
   -Hovers: the pictures it goes through under the pointer. */
export const HOME_FEATURES = [1, 2, 3, 4, 5, 6, 7].map((slot) => ({
  src: picture("feature", slot),
  video: video("feature", slot),
  more: hovers(slot),
}));

/*
 * The ring. The file draws fifteen places round it; the ring on the site is
 * dealt `count` (components/home/ring), so the ones past fifteen are empty
 * too.
 */
export function homeRing(count: number): RingImage[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `cta-${two(i + 1)}`,
    src: i < 15 ? picture("cta", i + 1) : undefined,
  }));
}
