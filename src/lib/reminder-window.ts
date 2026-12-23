import { addStudioDays, studioDateStrFromUtc, studioDayBoundsUTC } from "@/lib/timezone";

/** Studio calendar day after `now`, as UTC bounds. Matches the “tomorrow” reminder copy. */
export function tomorrowStudioBounds(now = new Date()): { start: Date; end: Date } {
  const tomorrow = addStudioDays(studioDateStrFromUtc(now), 1);
  return studioDayBoundsUTC(tomorrow);
}
