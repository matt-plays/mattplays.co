/** A CSS time, as written in a custom property ("420ms", "0.4s"), in milliseconds. */
export function ms(value: string) {
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return 0;
  return value.trim().endsWith("ms") ? n : n * 1000;
}
