export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function decimalsOf(step: number): number {
  const text = String(step);
  if (text.includes("e-")) return Number(text.split("e-")[1]);
  const dot = text.indexOf(".");
  return dot === -1 ? 0 : text.length - dot - 1;
}

/** Clamp to [min, max] and snap to the step grid that starts at origin (min by default). */
export function snap(value: number, min: number, max: number, step: number, origin: number = min): number {
  if (!(step > 0)) return clamp(value, min, max);
  const snapped = Math.round((value - origin) / step) * step + origin;
  const places = Math.max(decimalsOf(step), decimalsOf(origin));
  return clamp(Number(snapped.toFixed(places)), min, max);
}

/** Pull the first number out of free text such as "50%" or "1.25×". */
export function parseNumber(text: string): number {
  const match = text.replace(",", ".").match(/-?\d*\.?\d+(?:e-?\d+)?/i);
  return match ? Number(match[0]) : Number.NaN;
}
