/**
 * Names that are two words and one thing, and must not be split across a
 * line: "Help Scout" with "Help" at the end of one line and "Scout" at the
 * start of the next reads as two words that happen to be neighbours.
 *
 * The space between them is made a non-breaking one where the words are read
 * for the page -- site copy (lib/copy/core.ts) and Sanity content
 * (sanity/lib/fetch.ts) -- so it holds wherever the name turns up, without
 * anyone having to type the character into a field. It is not done while
 * editing: what is edited is what is stored, and the stored words keep their
 * ordinary space.
 *
 * To hold another name together, add it here.
 */
const NAMES = ["Help Scout"];

const NBSP = "\u00a0";
const PATTERN = new RegExp(NAMES.map((name) => name.replace(/ /g, "[ ]")).join("|"), "g");

function keepString(value: string): string {
  return value.includes(" ") ? value.replace(PATTERN, (name) => name.replace(/ /g, NBSP)) : value;
}

/**
 * The same value with every listed name held together, through objects and
 * arrays. Keys that begin with an underscore are Sanity's own (_id, _ref,
 * _key, _type) and are left exactly as they are.
 */
export function keepTogether<T>(value: T): T {
  if (typeof value === "string") return keepString(value) as T;
  if (Array.isArray(value)) return value.map((item) => keepTogether(item)) as T;
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      out[key] = key.startsWith("_") ? item : keepTogether(item);
    }
    return out as T;
  }
  return value;
}
