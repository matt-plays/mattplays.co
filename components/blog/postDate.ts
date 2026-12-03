/**
 * "2025-07-29" as the design sets it: "July 29, 2025". Fixed to UTC so a post
 * dated 2016-12-31 cannot read as the 30th for someone west of Greenwich.
 */
export function formatPostDate(date?: string | null) {
  if (!date) return null;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
