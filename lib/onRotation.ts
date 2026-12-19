/**
 * Who the status line says Matt is listening to, until Spotify can say so
 * itself (MP-294).
 *
 * The real answer needs three secrets only Matt can make -- see lib/spotify.ts
 * -- so in the meantime the line names someone from this list: artists he
 * does in fact have on rotation, in no particular order.
 *
 * WHY IT DOES NOT CHANGE ON REFRESH
 *
 * A name that changed with every reload would give the game away: nobody gets
 * through a song in the time it takes to press Cmd-R. So the pick is not
 * random. It is a function of the clock, read in five-minute windows, and
 * everybody who loads the site inside the same window is told the same artist.
 * Five minutes is about a long song, which is the rate the real thing would
 * change at.
 *
 * WHY IT IS SHUFFLED
 *
 * Stepping down the list in order would put Waxahatchee after Kevin Morby
 * every time round, for ever, and a reader who came back would
 * notice. Each pass through the list is instead dealt in its own order, seeded
 * by the pass's number: every artist comes up exactly once per pass, and no
 * two passes run the same way.
 *
 * That leaves the seam. A fresh deal knows nothing of the last one, so a name
 * that closed one pass could open the next, minutes later. Whoever played in
 * the last hour of a pass is therefore kept out of the first hour of the one
 * after it, traded back into the middle of the deal -- and so nobody is heard
 * twice inside an hour, anywhere.
 */
export const ON_ROTATION = [
  "Kevin Morby",
  "Waxahatchee",
  "Al Nicol",
  "Hiss Golden Messenger",
  "Michael Nau",
  "Truman Sinclair",
  "Lizzy McAlpine",
  "Bon Iver",
  "Fruit Bats",
  "Gracie Abrams",
  "Sarah Klang",
  "Jess Williamson",
  "Khruangbin",
  "Big Thief",
  "Leon Bridges",
  "Soccer Mommy",
  "Chappell Roan",
  "Van Morrison",
  "Bill Fay",
  "Bonny Light Horseman",
  "Iron & Wine",
  "Kacey Musgraves",
  "Tame Impala",
  "Anna Ash",
  "Grateful Dead",
  "Caamp",
  "Allah-Las",
  "The War on Drugs",
  "Dinosaur Jr.",
  "My Morning Jacket",
  "Dr. Dog",
  "Papercuts",
  "Richard Swift",
  "Fleet Foxes",
  "Hieroglyphics",
  "Souls of Mischief",
  "Sufjan Stevens",
  "Phoebe Bridgers",
  "Laura Marling",
  "Joni Mitchell",
  "Cotton Jones",
  "Oasis",
  "Bob Dylan",
  "Floating Action",
  "Counting Crows",
  "Taylor Swift",
  "Songs: Ohia",
  "Magnolia Electric Co.",
  "Wilco",
  "Guster",
  "Mercury Rev",
  "Talking Heads",
  "Arcade Fire",
  "Strand of Oaks",
  "William Tyler",
  "The Growlers",
  "Beach House",
  "The Tallest Man on Earth",
] as const;

/** How long one artist holds the line. */
export const ROTATION_SECONDS = 300;

/* mulberry32: a small seeded generator, so a pass's order is the same on every
   server and every render without anything having to be stored. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** No artist twice within this many windows: twelve of them is an hour. */
const SPACING = Math.min(12, Math.floor(ON_ROTATION.length / 3));

/** One raw pass through the list: a Fisher-Yates deal, seeded by the pass. */
function deal(pass: number): number[] {
  const order = ON_ROTATION.map((_, i) => i);
  const random = seeded(pass);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * The artist for a moment in time. Pure: the same five-minute window always
 * gives the same name, which is the whole point.
 */
export function onRotationAt(now: number): string {
  const size = ON_ROTATION.length;
  const window = Math.floor(now / (ROTATION_SECONDS * 1000));
  const pass = Math.floor(window / size);
  const seat = window % size;

  const order = deal(pass);
  /* Mind the seam: anyone from the last hour of the previous pass who was
     dealt into the first hour of this one trades places with someone from the
     middle. Only the head and the middle ever move, so the tail of a pass is
     always its raw deal -- which is why the previous pass can be read here
     without first working out what the pass before it did to it. */
  if (pass > 0 && SPACING > 0) {
    const recent = new Set(deal(pass - 1).slice(size - SPACING));
    let spare = SPACING;
    for (let i = 0; i < SPACING; i += 1) {
      if (!recent.has(order[i])) continue;
      while (spare < size - SPACING && recent.has(order[spare])) spare += 1;
      if (spare >= size - SPACING) break;
      [order[i], order[spare]] = [order[spare], order[i]];
      spare += 1;
    }
  }
  return ON_ROTATION[order[seat]];
}

/**
 * Who is on, now.
 *
 * Deliberately not cached. A cache would hold a name for five minutes from
 * whenever it happened to be filled, not until the window turned, and then
 * hand the stale one out once more while it refilled -- so the line would
 * drift off the clock and two pages could disagree. The arithmetic is the
 * cache: it costs nothing and is the same everywhere.
 *
 * What that leaves undone is telling a static page to be made again. The two
 * pages that carry the status line say so themselves, with
 * `export const revalidate = 300` -- a page's own setting, which Next will
 * not read from an import. Keep that number and ROTATION_SECONDS the same.
 */
export function onRotation(): string {
  return onRotationAt(Date.now());
}
