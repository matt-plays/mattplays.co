/**
 * "5 min read" -- the one place the site works that out, so the figure on a
 * post's tile and the figure on the post's own page are the same.
 *
 * 225 words a minute is a middling adult reading speed for prose on a
 * screen. Under a hundred words there is no claim to make: a caption with a
 * few photographs under it is not a read, and "1 min read" on one reads as
 * filler, so those carry nothing.
 *
 * The post's own page has the body and counts its words exactly. The index
 * has only a character count (BLOG_CARD in sanity/lib/queries): sending
 * every post's prose to the page to count it would be the whole blog on the
 * wire. Five characters to a word, including the space after it, is the
 * usual figure for English, and it lands within a minute of the exact count
 * on anything short enough to be on the index.
 */
const PER_MINUTE = 225;
const PER_WORD = 5;
/** Under this, a post is not long enough to put a time on. */
const FLOOR = 100;

export function readTimeFromWords(words: number) {
  if (words < FLOOR) return null;
  return `${Math.max(1, Math.round(words / PER_MINUTE))} min read`;
}

export function readTimeFromCharacters(characters?: number | null) {
  if (!characters || characters < 0) return null;
  return readTimeFromWords(Math.round(characters / PER_WORD));
}
