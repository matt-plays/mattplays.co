/*
 * Ink for a brand-coloured surface.
 *
 * Case study heroes paint themselves with the project's own brand colour out
 * of Sanity. That surface is mode-independent — it is the same lavender or
 * clay in light and dark — so the text on it cannot use the semantic content
 * tokens, which flip. Doing that is what put near-white type on a pale
 * lavender hero at 1.16:1.
 *
 * So the ink is chosen from the surface's own luminance and locked to a raw
 * palette value. Every brand colour in the dataset today is light and gets
 * the dark ink; the light branch is here so a dark brand colour added later
 * stays readable without anyone remembering this file.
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

/** The ink to use on `surface`, as a token for the cascade to resolve. */
export function inkOnBrandSurface(surface?: string | null): string {
  return pickInk(surface).token;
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
 * Only safe CSS colour values pass, on the same rule the case study page
 * itself uses: these end up in a style attribute.
 */
export function surfaceOf(color?: string | null) {
  if (!color || !/^[#a-zA-Z0-9(),.%\s-]+$/.test(color)) return undefined;
  return {
    "data-surface": color.trim(),
    "data-surface-ink": inkOnBrandSurface(color),
  } as const;
}
