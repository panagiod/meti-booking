import { prisma } from "@/lib/prisma";
import { isCyprusPublicHoliday } from "@/lib/cyprus-holidays";
import { generateAvailableSlots, isStudioDateBlocked } from "@/lib/slots";
import {
  bookingMinStartTime,
  resolveBookingLeadHours,
  resolveBookingWeeksAhead,
  resolveSlotCapacity,
} from "@/lib/booking-config";
import { isStudioDateInBookingWindow } from "@/lib/slot-dates";
import {
  getDayOfWeekForStudioDate,
  studioDayBoundsUTC,
  studioLocalMinutesFromUtc,
  utcToStudioLocal,
} from "@/lib/timezone";
import { SlotBookingError } from "@/lib/slot-booking-errors";

export { SlotBookingError };

function dateStrFromUtc(utc: Date): string {
  const local = utcToStudioLocal(utc);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${local.year}-${pad(local.month)}-${pad(local.day)}`;
}

export async function validateBookableSlot(params: {
  instructorId: string;
  serviceId: string;
  scheduledAt: Date;
}): Promise<void> {
  const { instructorId, serviceId, scheduledAt } = params;

  const instructorProfile = await prisma.instructorProfile.findUnique({
    where: { id: instructorId },
    select: {
      id: true,
      isActive: true,
      bookingLeadHours: true,
      slotCapacity: true,
      bookingWeeksAhead: true,
    },
  });

  if (!instructorProfile?.isActive) {
    throw new SlotBookingError("Instructor is not available for booking", "INSTRUCTOR_INACTIVE");
  }

  const service = await prisma.instructorService.findUnique({
    where: { id: serviceId },
    select: { id: true, instructorId: true, durationMin: true, isActive: true },
  });

  if (!service?.isActive) {
    throw new SlotBookingError("Service not found", "SERVICE_MISMATCH");
  }

  if (service.instructorId !== instructorId) {
    throw new SlotBookingError("Service does not belong to this instructor", "SERVICE_MISMATCH");
  }

  const dateStr = dateStrFromUtc(scheduledAt);
  if (
    !isStudioDateInBookingWindow(
      dateStr,
      resolveBookingWeeksAhead(instructorProfile.bookingWeeksAhead)
    )
  ) {
    throw new SlotBookingError("This date is outside the booking window", "SLOT_UNAVAILABLE");
  }
  const dayOfWeek = getDayOfWeekForStudioDate(dateStr);

  const daySchedule = await prisma.instructorSchedule.findUnique({
    where: { instructorId_dayOfWeek: { instructorId, dayOfWeek } },
  });

  if (!daySchedule?.isActive) {
    throw new SlotBookingError("This day is not available for booking", "INACTIVE_DAY");
  }

  const { start: startOfDay, end: endOfDay } = studioDayBoundsUTC(dateStr);

  const [existingAppointments, blockedTimesRaw] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        instructorId,
        scheduledAt: { gte: startOfDay, lte: endOfDay },
        status: { in: ["CONFIRMED", "IN_PROGRESS", "PENDING"] },
      },
      select: { scheduledAt: true, durationMin: true },
    }),
    prisma.blockedTime.findMany({
      where: {
        instructorId,
        startDate: { lte: endOfDay },
        endDate: { gte: startOfDay },
      },
    }),
  ]);

  const appointments = existingAppointments.map(
    (apt: { scheduledAt: Date; durationMin: number }) => ({
      start: apt.scheduledAt,
      end: new Date(apt.scheduledAt.getTime() + apt.durationMin * 60 * 1000),
    })
  );

  const blockedTimes = blockedTimesRaw.map(
    (bt: { startDate: Date; endDate: Date; isAllDay: boolean }) => ({
      startDate: bt.startDate,
      endDate: bt.endDate,
      isAllDay: bt.isAllDay,
    })
  );

  if (isCyprusPublicHoliday(dateStr)) {
    throw new SlotBookingError(
      "This date is a Cyprus public holiday and cannot be booked",
      "SLOT_UNAVAILABLE"
    );
  }

  if (isStudioDateBlocked(dateStr, blockedTimes)) {
    throw new SlotBookingError("This date is blocked and cannot be booked", "SLOT_UNAVAILABLE");
  }

  const leadHours = resolveBookingLeadHours(instructorProfile.bookingLeadHours);
  const minStartTime = bookingMinStartTime(leadHours);

  const slots = generateAvailableSlots(
    {
      dayOfWeek: daySchedule.dayOfWeek,
      startTime: daySchedule.startTime,
      endTime: daySchedule.endTime,
      lunchStart: daySchedule.lunchStart,
      lunchEnd: daySchedule.lunchEnd,
      gapMinutes: daySchedule.gapMinutes,
    },
    service.durationMin,
    appointments,
    blockedTimes,
    new Date(`${dateStr}T12:00:00`),
    minStartTime,
    resolveSlotCapacity(instructorProfile.slotCapacity)
  );

  const requestedMinutes = studioLocalMinutesFromUtc(scheduledAt);
  const matchingSlot = slots.find((s) => {
    const [h, m] = s.time.split(":").map(Number);
    return h * 60 + m === requestedMinutes;
  });

  if (!matchingSlot?.available) {
    throw new SlotBookingError("This time slot is not available", "SLOT_UNAVAILABLE");
  }
}
