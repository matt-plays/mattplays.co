/*
 * A brand-coloured surface, and the ink that reads on it.
 *
 * Case study heroes, the work list's hover card and the menu's rows paint
 * themselves with the project's own colour out of Sanity. A project now
 * carries two: `color` for light mode and `colorDark` for dark, the pair the
 * 2026 file keeps as project/<slug> in Website / Semantic.
 *
 * The surface used to be mode-independent -- the same lavender in both -- so
 * the text on it could not use the semantic content tokens, which flip.
 * Ignoring that is what once put near-white type on a pale lavender hero at
 * 1.16:1. The ink is still not a semantic token for exactly that reason: it
 * is chosen from whichever surface is actually showing, and locked to a raw
 * palette value.
 *
 * Both halves travel as one CSS value, `light-dark(light, dark)`, rather than
 * as a choice made in JavaScript. These colours are server-rendered into
 * style attributes and a <style> tag, where nothing knows the mode yet, and a
 * value that resolves in the cascade cannot flash the wrong colour on first
 * paint or go stale when the system flips at sunset. styles/theme.css sets
 * color-scheme on :root in all three paths -- light, the dark media query,
 * and [data-theme="dark"] -- which is what light-dark() reads.
 *
 * A project with no dark twin gets its one colour in both modes, which is
 * where every project started.
 */

/*
 * Each ink twice: as the token the stylesheet should use, and as the literal
 * it resolves to. The literal is for the places that cannot wait for the
 * cascade -- the hero's duotone filter is built from colour values, and
 * `var(--color-slate-900)` is not one. Keep the pair in step with
 * styles/tokens.css; it is the only copy of these two values outside it.
 */
const DARK_INK = { token: "var(--color-slate-900)", value: "#132026" } as const;
const LIGHT_INK = { token: "var(--color-clay-100)", value: "#FAF8F6" } as const;

/** sRGB channel -> linear, per WCAG 2.1. */
function toLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function parseHex(value: string): [number, number, number] | null {
  const hex = value.replace("#", "").trim();
  const full =
    hex.length === 3 || hex.length === 4
      ? hex
          .slice(0, 3)
          .split("")
          .map((c) => c + c)
          .join("")
      : hex.slice(0, 6);
  if (full.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function parseRgb(value: string): [number, number, number] | null {
  const m = value.match(/rgba?\(([^)]+)\)/i);
  if (!m) return null;
  const parts = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
  if (parts.length < 3 || parts.slice(0, 3).some(Number.isNaN)) return null;
  return [parts[0], parts[1], parts[2]];
}

function parseHsl(value: string): [number, number, number] | null {
  const m = value.match(/hsla?\(([^)]+)\)/i);
  if (!m) return null;
  const parts = m[1].split(/[,\s/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const h = parseFloat(parts[0]);
  const s = parseFloat(parts[1]) / 100;
  const l = parseFloat(parts[2]) / 100;
  if ([h, s, l].some(Number.isNaN)) return null;
  // HSL -> RGB (CSS Color 4 reference implementation).
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** Only safe CSS colour values pass: these end up in a style attribute. */
function safe(color?: string | null): string | undefined {
  if (!color || !/^[#a-zA-Z0-9(),.%\s-]+$/.test(color)) return undefined;
  return color.trim();
}

/**
 * Picks the ink for `surface`. Returns the dark ink when the colour cannot be
 * parsed, since every brand colour in use is light — a readable guess beats
 * an unreadable one.
 */
function pickInk(surface?: string | null) {
  if (!surface) return DARK_INK;
  const rgb = parseHex(surface) ?? parseRgb(surface) ?? parseHsl(surface);
  if (!rgb) return DARK_INK;
  // 0.179 is the luminance at which white and black text are equally legible.
  return relativeLuminance(rgb[0], rgb[1], rgb[2]) > 0.179 ? DARK_INK : LIGHT_INK;
}

/**
 * The project's colour as one CSS value: its light colour in light mode, its
 * dark one in dark. Undefined for a project with no colour at all, so the
 * caller leaves the surface alone rather than painting it with nothing.
 */
export function brandSurface(
  color?: string | null,
  colorDark?: string | null,
): string | undefined {
  const light = safe(color);
  if (!light) return undefined;
  const dark = safe(colorDark);
  return dark ? `light-dark(${light}, ${dark})` : light;
}

/**
 * The ink to use on that surface, as a token for the cascade to resolve. A
 * pale light colour and a deep dark one want opposite ink, so this is a pair
 * too -- unless both ends land on the same ink, which is the common case and
 * does not need the extra function around it.
 */
export function inkOnBrandSurface(
  color?: string | null,
  colorDark?: string | null,
): string {
  const light = pickInk(color).token;
  const dark = safe(colorDark) ? pickInk(colorDark).token : null;
  return dark && dark !== light ? `light-dark(${light}, ${dark})` : light;
}

/**
 * The same ink as a literal colour, for the callers that have to compute with
 * it rather than hand it to CSS — see the hero's duotone.
 */
export function inkOnBrandSurfaceValue(surface?: string | null): string {
  return pickInk(surface).value;
}

/**
 * What a link to a brand-coloured page tells the page transition: the colour
 * that page opens on, and the ink that reads on it. components/PageTransition
 * fades out to this instead of to the page's own surface, so arriving on a
 * case study is a page appearing on a colour that was already there rather
 * than a fade to white and a second fade to the colour.
 *
 * Returns nothing for a project with no colour, so the link is an ordinary
 * link and the transition is the ordinary one.
 *
 * The sheet is painted by assigning the value to `style.backgroundColor` on
 * the click, where the element has inherited color-scheme from the root, so
 * the pair resolves there the same as anywhere else.
 */
export function surfaceOf(color?: string | null, colorDark?: string | null) {
  const surface = brandSurface(color, colorDark);
  if (!surface) return undefined;
  return {
    "data-surface": surface,
    "data-surface-ink": inkOnBrandSurface(color, colorDark),
  } as const;
}
