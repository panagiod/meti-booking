import { describe, it, expect } from "vitest";
import {
  validateStudioSchedule,
  countWeeklyTimeSlots,
  weeklyScheduleTemplate,
  mergeScheduleFromDb,
  studioScheduleSeedRows,
  formatScheduleHoursForLocale,
  STUDIO_DEMO_ACTIVE_DAYS,
  STUDIO_SESSION_DURATION_MIN,
} from "@/lib/studio-schedule";
import { generateAvailableSlots } from "@/lib/slots";
import { schedulePayloadSchema } from "@/lib/schedule-schema";

describe("studio-schedule", () => {
  it("empty template has no active days", () => {
    const schedule = weeklyScheduleTemplate();
    expect(schedule.filter((d) => d.isActive)).toHaveLength(0);
  });

  it("demo seed uses Tue, Thu, Sat", () => {
    expect(STUDIO_DEMO_ACTIVE_DAYS).toEqual([2, 4, 6]);
    expect(studioScheduleSeedRows()).toHaveLength(3);
  });

  it("generates Tue/Thu afternoon slots at 15:45, 16:30, 17:15, 18:00", () => {
    const row = studioScheduleSeedRows().find((r) => r.dayOfWeek === 2)!;
    const slots = generateAvailableSlots(
      { ...row, dayOfWeek: 2 },
      STUDIO_SESSION_DURATION_MIN,
      [],
      [],
      new Date("2026-09-08"),
      undefined,
      3
    );
    expect(slots.map((s) => s.time)).toEqual(["15:45", "16:30", "17:15", "18:00"]);
  });

  it("generates Saturday morning slots with mid-morning break", () => {
    const row = studioScheduleSeedRows().find((r) => r.dayOfWeek === 6)!;
    const slots = generateAvailableSlots(
      { ...row, dayOfWeek: 6 },
      STUDIO_SESSION_DURATION_MIN,
      [],
      [],
      new Date("2026-09-06"),
      undefined,
      3
    );
    expect(slots.map((s) => s.time)).toEqual([
      "08:00",
      "08:45",
      "09:30",
      "10:30",
      "11:15",
      "12:00",
      "12:45",
    ]);
  });

  it("counts 15 time slots across the demo week", () => {
    expect(
      countWeeklyTimeSlots(
        studioScheduleSeedRows().map((row) => ({
          ...row,
          lunchStart: row.lunchStart || "",
          lunchEnd: row.lunchEnd || "",
        }))
      )
    ).toBe(15);
  });

  it("rejects schedule with no active days", () => {
    const schedule = weeklyScheduleTemplate();
    expect(validateStudioSchedule(schedule)).toMatch(/at least one day/);
  });

  it("rejects duplicate weekdays", () => {
    const schedule = weeklyScheduleTemplate().map((d) => ({
      ...d,
      isActive: d.dayOfWeek === 2,
    }));
    expect(validateStudioSchedule([...schedule, schedule[1]])).toMatch(/only once/);
  });

  it("accepts Tue/Thu/Sat seed days", () => {
    const schedule = weeklyScheduleTemplate().map((d) => ({
      ...d,
      isActive: [2, 4, 6].includes(d.dayOfWeek),
    }));
    expect(validateStudioSchedule(schedule)).toBeNull();
  });

  it("mergeScheduleFromDb reflects all saved active days", () => {
    const merged = mergeScheduleFromDb([
      { dayOfWeek: 2, isActive: true, startTime: "15:45", endTime: "18:45", lunchStart: null, lunchEnd: null, gapMinutes: 0 },
      { dayOfWeek: 4, isActive: true, startTime: "15:45", endTime: "18:45", lunchStart: null, lunchEnd: null, gapMinutes: 0 },
      { dayOfWeek: 6, isActive: true, startTime: "08:00", endTime: "13:30", lunchStart: "10:15", lunchEnd: "10:30", gapMinutes: 0 },
    ]);
    const active = merged.filter((d) => d.isActive);
    expect(active).toHaveLength(3);
    expect(active.map((d) => d.dayOfWeek)).toEqual([2, 4, 6]);
  });

  it("formats hours line for English and Greek", () => {
    const schedule = weeklyScheduleTemplate().map((d) => {
      const row = studioScheduleSeedRows().find((r) => r.dayOfWeek === d.dayOfWeek);
      return {
        ...d,
        isActive: Boolean(row),
        startTime: row?.startTime ?? d.startTime,
        endTime: row?.endTime ?? d.endTime,
        lunchStart: row?.lunchStart ?? "",
        lunchEnd: row?.lunchEnd ?? "",
        gapMinutes: row?.gapMinutes ?? d.gapMinutes,
      };
    });

    expect(formatScheduleHoursForLocale(schedule, "en")).toBe(
      "Tue, Thu 3:45pm–6:45pm · Sat 8am–1:30pm"
    );
    expect(formatScheduleHoursForLocale(schedule, "el")).toBe(
      "Τρί, Πέμ 15:45–18:45 · Σάβ 08:00–13:30"
    );
  });
});

describe("schedule payload", () => {
  it("accepts a cancel window between 1 and 72 hours", () => {
    const parsed = schedulePayloadSchema.parse({
      schedules: [
        {
          dayOfWeek: 2,
          isActive: true,
          startTime: "15:45",
          endTime: "18:00",
          gapMinutes: 10,
        },
      ],
      cancelHours: 12,
      bookingLeadHours: 0,
      slotCapacity: 3,
      bookingWeeksAhead: 8,
      maxUpcomingBookings: 12,
      dailyBookingLimit: 4,
    });
    expect(parsed.cancelHours).toBe(12);
    expect(parsed.bookingLeadHours).toBe(0);
    expect(parsed.slotCapacity).toBe(3);
    expect(parsed.bookingWeeksAhead).toBe(8);
    expect(parsed.maxUpcomingBookings).toBe(12);
    expect(parsed.dailyBookingLimit).toBe(4);
  });

  it("rejects slot capacity and booking window outside range", () => {
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [],
        slotCapacity: 0,
      })
    ).toThrow();
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [],
        bookingWeeksAhead: 20,
      })
    ).toThrow();
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [],
        maxUpcomingBookings: 0,
      })
    ).toThrow();
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [],
        maxUpcomingBookings: 41,
      })
    ).toThrow();
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [],
        dailyBookingLimit: 0,
      })
    ).toThrow();
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [],
        dailyBookingLimit: 41,
      })
    ).toThrow();
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [],
        bookingLeadHours: -1,
      })
    ).toThrow();
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [],
        bookingLeadHours: 73,
      })
    ).toThrow();
    expect(
      schedulePayloadSchema.parse({ schedules: [], bookingLeadHours: "1" }).bookingLeadHours
    ).toBe(1);
  });

  it("rejects schedule times that are not HH:mm", () => {
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [
          {
            dayOfWeek: 2,
            isActive: true,
            startTime: "9:00",
            endTime: "18:00",
          },
        ],
      })
    ).toThrow();
  });

  it("rejects cancel windows outside 1–72 hours", () => {
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [],
        cancelHours: 0,
      })
    ).toThrow();
    expect(() =>
      schedulePayloadSchema.parse({
        schedules: [],
        cancelHours: 96,
      })
    ).toThrow();
  });
});
