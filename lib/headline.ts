/**
 * Text block headlines.
 *
 * These are the `overline` field on a text block and a credits block. The
 * name is the old one: the style used to be Spezia Extended, upper case and
 * tracked out, so the copy behind it was typed however it fell -- "burton
 * for the holidays", "strength training for every body" -- and the CSS did
 * the shouting. The style is a heading in Site/Title/Small now and sets the
 * words as they are, which left a few dozen lines opening in lower case.
 *
 * Rather than rewrite the content and hope the next one is typed right, the
 * rule lives here and runs on the way to the page.
 */

/**
 * Give a headline a capital first letter, and change nothing else.
 *
 * Leading punctuation is stepped over, so `'round the clock` capitalises the
 * R and not the quote -- but only punctuation, so `2026 in review` is left
 * as it is rather than having its second word capitalised. A first word
 * that already carries a capital further in -- iPhone, eBay, iOS -- is left
 * alone too, since the small letter there is the point.
 */
export function withCapitalFirstLetter(value: string): string {
  const at = value.search(/\p{L}/u);
  if (at === -1) return value;

  // Only opening punctuation, symbols and space may come first. Anything
  // else before the letter -- a number, most of all -- means the line has
  // already begun and this letter is not its first.
  if (!/^[\p{P}\p{S}\s]*$/u.test(value.slice(0, at))) return value;

  const firstWord = value.slice(at).split(/\s/, 1)[0];
  if (/\p{Lu}/u.test(firstWord)) return value;

  const letter = String.fromCodePoint(value.codePointAt(at) as number);
  const capital = letter.toLocaleUpperCase();
  if (capital === letter) return value;

  return value.slice(0, at) + capital + value.slice(at + letter.length);
}
