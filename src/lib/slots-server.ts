import { prisma } from "@/lib/prisma";
import { generateAvailableSlots, isStudioDateBlocked, type TimeSlot } from "@/lib/slots";
import { getDayOfWeekForStudioDate, studioDayBoundsUTC } from "@/lib/timezone";
import {
  bookingMinStartTime,
  resolveBookingLeadHours,
  resolveBookingWeeksAhead,
  resolveSlotCapacity,
} from "@/lib/booking-config";

import { isStudioDateInBookingWindow, isValidSlotDate } from "@/lib/slot-dates";

type AppointmentSlot = { scheduledAt: Date; durationMin: number };
type BlockedSlot = { startDate: Date; endDate: Date; isAllDay: boolean };
type ScheduleRow = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  lunchStart: string | null;
  lunchEnd: string | null;
  gapMinutes: number;
};

export async function getSlotsForDate(
  instructorId: string,
  serviceId: string,
  date: string
): Promise<TimeSlot[]> {
  const result = await getSlotsForDates(instructorId, serviceId, [date]);
  return result[date] ?? [];
}

export async function getSlotsForDates(
  instructorId: string,
  serviceId: string,
  dates: string[]
): Promise<Record<string, TimeSlot[]>> {
  if (dates.length === 0) return {};

  const requestedDates = dates.filter((d) => isValidSlotDate(d));
  if (requestedDates.length === 0) return {};

  const service = await prisma.instructorService.findUnique({
    where: { id: serviceId },
  });

  if (!service?.isActive || service.instructorId !== instructorId) {
    throw new Error("SERVICE_NOT_FOUND");
  }

  const instructorProfile = await prisma.instructorProfile.findUnique({
    where: { id: instructorId },
    select: { isActive: true, bookingLeadHours: true, slotCapacity: true, bookingWeeksAhead: true },
  });

  if (!instructorProfile?.isActive) {
    return Object.fromEntries(requestedDates.map((date) => [date, []]));
  }

  const weeksAhead = resolveBookingWeeksAhead(instructorProfile.bookingWeeksAhead);
  const validDates = requestedDates.filter((date) => isStudioDateInBookingWindow(date, weeksAhead));
  const outOfWindow = requestedDates.filter((date) => !validDates.includes(date));

  const leadHours = resolveBookingLeadHours(instructorProfile.bookingLeadHours);
  const slotCapacity = resolveSlotCapacity(instructorProfile.slotCapacity);
  const minStartTime = bookingMinStartTime(leadHours);

  const result: Record<string, TimeSlot[]> = {};
  for (const date of outOfWindow) {
    result[date] = [];
  }
  if (validDates.length === 0) return result;

  const dayOfWeeks = [...new Set(validDates.map((d) => getDayOfWeekForStudioDate(d)))];
  const schedules = await prisma.instructorSchedule.findMany({
    where: {
      instructorId,
      dayOfWeek: { in: dayOfWeeks },
      isActive: true,
    },
  });

  const scheduleByDay = new Map<number, ScheduleRow>(
    schedules.map((s: ScheduleRow) => [s.dayOfWeek, s])
  );

  const sortedDates = [...validDates].sort();
  const rangeStart = studioDayBoundsUTC(sortedDates[0]).start;
  const rangeEnd = studioDayBoundsUTC(sortedDates[sortedDates.length - 1]).end;

  const existingAppointments = await prisma.appointment.findMany({
    where: {
      instructorId,
      scheduledAt: {
        gte: rangeStart,
        lte: rangeEnd,
      },
      status: {
        in: ["CONFIRMED", "IN_PROGRESS", "PENDING"],
      },
    },
    select: {
      scheduledAt: true,
      durationMin: true,
    },
  });

  const blockedTimesRaw = await prisma.blockedTime.findMany({
    where: {
      instructorId,
      startDate: { lte: rangeEnd },
      endDate: { gte: rangeStart },
    },
  });

  const blockedTimes = blockedTimesRaw.map((bt: BlockedSlot) => ({
    startDate: bt.startDate,
    endDate: bt.endDate,
    isAllDay: bt.isAllDay,
  }));

  const appointments = existingAppointments.map((apt: AppointmentSlot) => ({
    start: apt.scheduledAt,
    end: new Date(apt.scheduledAt.getTime() + apt.durationMin * 60 * 1000),
  }));

  for (const date of validDates) {
    const dayOfWeek = getDayOfWeekForStudioDate(date);
    const daySchedule = scheduleByDay.get(dayOfWeek);

    if (!daySchedule) {
      result[date] = [];
      continue;
    }

    const { start: startOfDay, end: endOfDay } = studioDayBoundsUTC(date);
    const dayAppointments = appointments.filter(
      (apt: { start: Date; end: Date }) => apt.start >= startOfDay && apt.start <= endOfDay
    );

    const dayBlocked = blockedTimes.filter(
      (bt: BlockedSlot) => bt.startDate <= endOfDay && bt.endDate >= startOfDay
    );

    if (isStudioDateBlocked(date, dayBlocked)) {
      result[date] = [];
      continue;
    }

    const scheduleData = {
      dayOfWeek: daySchedule.dayOfWeek,
      startTime: daySchedule.startTime,
      endTime: daySchedule.endTime,
      lunchStart: daySchedule.lunchStart,
      lunchEnd: daySchedule.lunchEnd,
      gapMinutes: daySchedule.gapMinutes,
    };

    result[date] = generateAvailableSlots(
      scheduleData,
      service.durationMin,
      dayAppointments,
      dayBlocked,
      new Date(`${date}T12:00:00`),
      minStartTime,
      slotCapacity
    );
  }

  return result;
}
