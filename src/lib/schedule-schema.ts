import { z } from "zod";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");
const optionalHhmm = z.union([hhmm, z.literal(""), z.null()]).optional();

export const schedulePayloadSchema = z.object({
  schedules: z.array(
    z.object({
      dayOfWeek: z.number().min(0).max(6),
      isActive: z.boolean(),
      startTime: hhmm,
      endTime: hhmm,
      lunchStart: optionalHhmm,
      lunchEnd: optionalHhmm,
      gapMinutes: z.coerce.number().min(0).max(120).default(15),
    })
  ),
  cancelHours: z.coerce.number().int().min(1).max(72).optional(),
  bookingLeadHours: z.coerce.number().int().min(0).max(72).optional(),
  slotCapacity: z.coerce.number().int().min(1).max(12).optional(),
  bookingWeeksAhead: z.coerce.number().int().min(1).max(16).optional(),
  maxUpcomingBookings: z.coerce.number().int().min(1).max(40).optional(),
  dailyBookingLimit: z.coerce.number().int().min(1).max(40).optional(),
});

export const blockedTimePayloadSchema = z.object({
  title: z.string().min(1, "Title is required"),
  startDate: z.union([
    z.string().datetime(),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ]),
  endDate: z.union([
    z.string().datetime(),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ]),
  isAllDay: z.boolean().default(true),
  reason: z.string().optional(),
});
