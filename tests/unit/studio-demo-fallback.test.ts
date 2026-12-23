import { afterEach, describe, expect, it, vi } from "vitest";
import { addStudioDays, getDayOfWeekForStudioDate, studioDateStrFromUtc } from "@/lib/timezone";
import {
  DEMO_REFORMER_SERVICE_ID,
  DEMO_STUDIO_INSTRUCTOR_ID,
  getDemoSlotsForDates,
  getDemoStudioResponse,
  isDemoBookingMode,
} from "@/lib/studio-demo-fallback";

function upcomingDemoDates(): [string, string] {
  let cursor = addStudioDays(studioDateStrFromUtc(new Date()), 7);
  const found: string[] = [];
  while (found.length < 2) {
    const dow = getDayOfWeekForStudioDate(cursor);
    if (dow === 2 || dow === 4) found.push(cursor);
    cursor = addStudioDays(cursor, 1);
  }
  return [found[0], found[1]];
}

describe("studio-demo-fallback", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("enables demo mode for localhost DATABASE_URL", () => {
    vi.stubEnv("DATABASE_URL", "file:./data.db");
    expect(isDemoBookingMode()).toBe(true);
  });

  it("returns demo studio payload with instructor and services", () => {
    const studio = getDemoStudioResponse();
    expect(studio.studio.instructorId).toBe(DEMO_STUDIO_INSTRUCTOR_ID);
    expect(studio.studio.services[0]?.id).toBe(DEMO_REFORMER_SERVICE_ID);
    expect(studio.studio.slotCapacity).toBe(3);
    expect(studio.studio.bookingWeeksAhead).toBe(8);
    expect(studio.studio.schedule.length).toBeGreaterThan(0);
  });

  it("generates slots for active demo days", () => {
    vi.stubEnv("STUDIO_TIMEZONE", "Asia/Nicosia");
    vi.stubEnv("BOOKING_DEMO_FALLBACK", "1");

    const [tuesday, thursday] = upcomingDemoDates();
    const slots = getDemoSlotsForDates([tuesday, thursday]);
    expect(slots[tuesday]?.length).toBeGreaterThan(0);
    expect(slots[thursday]?.length).toBeGreaterThan(0);
  });
});
