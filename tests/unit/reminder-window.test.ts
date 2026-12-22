import { describe, expect, it } from "vitest";
import { tomorrowStudioBounds } from "@/lib/reminder-window";
import { studioDayBoundsUTC } from "@/lib/timezone";

describe("tomorrowStudioBounds", () => {
  it("covers the next Cyprus calendar day", () => {
    const now = new Date("2026-12-22T12:00:00.000Z");
    const bounds = tomorrowStudioBounds(now);
    expect(bounds.start.toISOString()).toBe(studioDayBoundsUTC("2026-12-23").start.toISOString());
    expect(bounds.end.toISOString()).toBe(studioDayBoundsUTC("2026-12-23").end.toISOString());
  });
});
