/**
 * The duotone the 2026 case study hero puts on its flanking images.
 *
 * In Figma this is a WebGPU shader (Duotone, on nodes 2836:12808 and
 * 2836:12812). What it does is the classic duotone: throw away the hue, bend
 * the luminance with a curve, and use what is left to mix between two
 * colours. That is all expressible as an SVG filter, which costs nothing at
 * runtime, renders on the server, needs no canvas and no WebGPU -- and,
 * unlike the shader, works in browsers that have not shipped HTML-in-Canvas.
 * The numbers below are the shader's own, so the two match.
 *
 * The pair of colours is the project's: Figma uses the project colour as the
 * highlight and the page's near-black as the shadow, which is what makes the
 * flanking images read as the project's own material rather than as stock.
 * Here the two are ordered by luminance instead of fixed, so a project with a
 * dark brand colour duotones towards its light ink rather than inverting.
 */

/** mix(0.1, 0.9, midpoint/100) with the shader's midpoint of 5. */
const MIDPOINT = 0.14;
/** mix(0.3, 3.0, contrast/100) with the shader's contrast of 79. */
const CONTRAST_EXPONENT = 2.433;

const HEX = /^#(?:([0-9a-f]{3})|([0-9a-f]{6}))$/i;

/** sRGB channel (0-1) to linear light, the sRGB transfer function. */
function toLinear(channel: number) {
  return channel <= 0.04045
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

/** Parses the hex forms Sanity's colour field accepts; null for anything else. */
function parseHex(color: string): [number, number, number] | null {
  const match = HEX.exec(color.trim());
  if (!match) return null;
  const hex = match[1]
    ? match[1]
        .split("")
        .map((c) => c + c)
        .join("")
    : match[2];
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
}

function luminance([r, g, b]: [number, number, number]) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export interface Duotone {
  /** Linear-light RGB, because the filter runs in linearRGB. */
  shadow: [number, number, number];
  highlight: [number, number, number];
  /** The shader's luminance curve, as feComponentTransfer arguments. */
  intercept: number;
  exponent: number;
}

/**
 * The two ends of the ramp, darker first. Returns null when neither colour is
 * a hex value we can read, in which case the caller should render the image
 * untreated rather than guess.
 */
export function duotoneRamp(
  a?: string | null,
  b?: string | null,
): Duotone | null {
  const first = a ? parseHex(a) : null;
  const second = b ? parseHex(b) : null;
  if (!first || !second) return null;

  const [dark, light] =
    luminance(first) <= luminance(second) ? [first, second] : [second, first];

  return {
    shadow: dark.map(toLinear) as [number, number, number],
    highlight: light.map(toLinear) as [number, number, number],
    intercept: 0.5 - MIDPOINT,
    exponent: CONTRAST_EXPONENT,
  };
}
