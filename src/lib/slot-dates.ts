import { MAX_BOOKING_WINDOW_DAYS } from "@/lib/booking-config";
import { addStudioDays, parseStudioDateOnly, studioDateStrFromUtc } from "@/lib/timezone";

export const MAX_SLOT_BATCH_DATES = MAX_BOOKING_WINDOW_DAYS;

export function chunkDates(dates: string[], size = MAX_SLOT_BATCH_DATES): string[][] {
  if (size <= 0) return dates.length ? [dates] : [];
  const chunks: string[][] = [];
  for (let i = 0; i < dates.length; i += size) {
    chunks.push(dates.slice(i, i + size));
  }
  return chunks;
}

export function parseSlotDates(datesParam: string | null): string[] {
  if (!datesParam) return [];
  const unique = [...new Set(datesParam.split(",").map((d) => d.trim()).filter(Boolean))];
  return unique.filter((d) => isValidSlotDate(d));
}

export function isValidSlotDate(date: string): boolean {
  return parseStudioDateOnly(date) !== null;
}

/** Inclusive studio booking window: today through `weeksAhead * 7 - 1` days ahead. */
export function isStudioDateInBookingWindow(
  dateStr: string,
  weeksAhead: number,
  now = new Date()
): boolean {
  if (!isValidSlotDate(dateStr)) return false;
  const today = studioDateStrFromUtc(now);
  if (dateStr < today) return false;
  const last = addStudioDays(today, Math.max(1, weeksAhead) * 7 - 1);
  return dateStr <= last;
}
