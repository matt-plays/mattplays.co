/*
 * Shared by the two text loaders (MatrixText, LineReveal). Both draw a line
 * twice: once whole, as it will finally stand, and once as loose letters laid
 * over it. A letter in a box of its own is not kerned against its
 * neighbours, so left alone it sits a fraction of a pixel -- two whole pixels
 * for a pair like "Ke" at headline size -- from where the whole line has it,
 * and the moment the loose letters give way to the line, everything twitches.
 *
 * fitLetters measures both and moves each loose letter on to its place in
 * the line. It returns where each letter stands in the line, in order, for
 * a caller that wants to know which line a letter is on.
 *
 * Measure only while the loose letters are standing still: a letter caught
 * part-way through a move is measured where it is, not where it belongs.
 */
export function fitLetters(
  /** The text node of the whole line. */
  line: Node,
  /** One box for each letter that is not a space, in order. */
  boxes: ArrayLike<HTMLElement>,
  text: string,
  /** The text node inside a letter's box. */
  glyphOf: (box: HTMLElement) => Node | null | undefined,
): DOMRect[] {
  /* Measure them where the page puts them, not where they were last moved to. */
  for (let b = 0; b < boxes.length; b++) boxes[b].style.removeProperty("translate");

  const range = document.createRange();
  const wants: DOMRect[] = [];
  const moves: string[] = [];
  let at = 0;
  let i = 0;
  for (const letter of text) {
    const box = boxes[i];
    const glyph = box && glyphOf(box);
    if (!/\s/.test(letter) && glyph) {
      range.setStart(line, at);
      range.setEnd(line, at + letter.length);
      const want = range.getBoundingClientRect();
      range.selectNodeContents(glyph);
      const have = range.getBoundingClientRect();
      wants[i] = want;
      moves[i] = `${(want.left - have.left).toFixed(2)}px ${(want.top - have.top).toFixed(2)}px`;
      i++;
    }
    at += letter.length;
  }
  moves.forEach((move, m) => boxes[m].style.setProperty("translate", move));
  return wants;
}
