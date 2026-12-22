import { describe, it, expect } from "vitest";
import {
  DEFAULT_BOOKING_LEAD_HOURS,
  MAX_BOOKING_LEAD_HOURS,
  MIN_BOOKING_LEAD_HOURS,
  DEFAULT_CANCEL_HOURS,
  DEFAULT_SLOT_CAPACITY,
  DEFAULT_BOOKING_WEEKS_AHEAD,
  MAX_CANCEL_HOURS,
  MIN_CANCEL_HOURS,
  MAX_SLOT_CAPACITY,
  MIN_SLOT_CAPACITY,
  MAX_BOOKING_WEEKS_AHEAD,
  MAX_BOOKING_WINDOW_DAYS,
  MIN_BOOKING_WEEKS_AHEAD,
  DEFAULT_MAX_UPCOMING_BOOKINGS,
  MAX_MAX_UPCOMING_BOOKINGS,
  MIN_MAX_UPCOMING_BOOKINGS,
  resolveBookingLeadHours,
  resolveCancelHours,
  resolveSlotCapacity,
  resolveBookingWeeksAhead,
  resolveMaxUpcomingBookings,
  DEFAULT_DAILY_BOOKING_LIMIT,
  MAX_DAILY_BOOKING_LIMIT,
  MIN_DAILY_BOOKING_LIMIT,
  resolveDailyBookingLimit,
  bookingMinStartTime,
} from "@/lib/booking-config";
import { siteConfig } from "@/lib/site-config";

describe("booking-config", () => {
  it("DEFAULT_BOOKING_LEAD_HOURS matches siteConfig", () => {
    expect(DEFAULT_BOOKING_LEAD_HOURS).toBe(siteConfig.defaultBookingLeadHours);
    expect(DEFAULT_BOOKING_LEAD_HOURS).toBe(2);
  });

  it("resolveBookingLeadHours uses studio default when unset", () => {
    expect(resolveBookingLeadHours(null)).toBe(2);
    expect(resolveBookingLeadHours(undefined)).toBe(2);
  });

  it("resolveBookingLeadHours preserves explicit values", () => {
    expect(resolveBookingLeadHours(6)).toBe(6);
    expect(resolveBookingLeadHours(24)).toBe(24);
  });

  it("resolveBookingLeadHours treats 0 as no lead time", () => {
    expect(resolveBookingLeadHours(0)).toBe(0);
    expect(MIN_BOOKING_LEAD_HOURS).toBe(0);
  });

  it("resolveBookingLeadHours caps at the admin maximum and ignores negatives", () => {
    expect(resolveBookingLeadHours(MAX_BOOKING_LEAD_HOURS)).toBe(72);
    expect(resolveBookingLeadHours(500)).toBe(MAX_BOOKING_LEAD_HOURS);
    expect(resolveBookingLeadHours(-3)).toBe(DEFAULT_BOOKING_LEAD_HOURS);
  });

  it("defaults cancel window to 12 hours", () => {
    expect(DEFAULT_CANCEL_HOURS).toBe(12);
    expect(resolveCancelHours(null)).toBe(12);
    expect(resolveCancelHours(undefined)).toBe(12);
    expect(resolveCancelHours(0)).toBe(12);
    expect(resolveCancelHours(99)).toBe(12);
  });

  it("preserves admin cancel hours within range", () => {
    expect(resolveCancelHours(1)).toBe(MIN_CANCEL_HOURS);
    expect(resolveCancelHours(12)).toBe(12);
    expect(resolveCancelHours(24)).toBe(24);
    expect(resolveCancelHours(72)).toBe(MAX_CANCEL_HOURS);
  });

  it("defaults slot capacity to 3 and booking window to 8 weeks", () => {
    expect(DEFAULT_SLOT_CAPACITY).toBe(3);
    expect(resolveSlotCapacity(null)).toBe(3);
    expect(resolveSlotCapacity(0)).toBe(3);
    expect(resolveSlotCapacity(99)).toBe(3);
    expect(DEFAULT_BOOKING_WEEKS_AHEAD).toBe(8);
    expect(resolveBookingWeeksAhead(null)).toBe(8);
    expect(resolveBookingWeeksAhead(0)).toBe(8);
    expect(resolveBookingWeeksAhead(20)).toBe(8);
  });

  it("preserves admin slot capacity and booking window within range", () => {
    expect(resolveSlotCapacity(1)).toBe(MIN_SLOT_CAPACITY);
    expect(resolveSlotCapacity(3)).toBe(3);
    expect(resolveSlotCapacity(6)).toBe(6);
    expect(resolveSlotCapacity(12)).toBe(MAX_SLOT_CAPACITY);
    expect(resolveBookingWeeksAhead(1)).toBe(MIN_BOOKING_WEEKS_AHEAD);
    expect(resolveBookingWeeksAhead(8)).toBe(8);
    expect(resolveBookingWeeksAhead(16)).toBe(MAX_BOOKING_WEEKS_AHEAD);
    expect(MAX_BOOKING_WINDOW_DAYS).toBe(MAX_BOOKING_WEEKS_AHEAD * 7);
  });

  it("defaults upcoming bookings per client to 8", () => {
    expect(DEFAULT_MAX_UPCOMING_BOOKINGS).toBe(8);
    expect(resolveMaxUpcomingBookings(null)).toBe(8);
    expect(resolveMaxUpcomingBookings(0)).toBe(8);
    expect(resolveMaxUpcomingBookings(99)).toBe(8);
  });

  it("preserves admin upcoming booking limits within range", () => {
    expect(resolveMaxUpcomingBookings(1)).toBe(MIN_MAX_UPCOMING_BOOKINGS);
    expect(resolveMaxUpcomingBookings(8)).toBe(8);
    expect(resolveMaxUpcomingBookings(12)).toBe(12);
    expect(resolveMaxUpcomingBookings(40)).toBe(MAX_MAX_UPCOMING_BOOKINGS);
  });

  it("defaults the daily booking limit to 8", () => {
    expect(DEFAULT_DAILY_BOOKING_LIMIT).toBe(8);
    expect(resolveDailyBookingLimit(null)).toBe(8);
    expect(resolveDailyBookingLimit(0)).toBe(8);
    expect(resolveDailyBookingLimit(99)).toBe(8);
  });

  it("preserves admin daily booking limits within range", () => {
    expect(resolveDailyBookingLimit(1)).toBe(MIN_DAILY_BOOKING_LIMIT);
    expect(resolveDailyBookingLimit(8)).toBe(8);
    expect(resolveDailyBookingLimit(12)).toBe(12);
    expect(resolveDailyBookingLimit(40)).toBe(MAX_DAILY_BOOKING_LIMIT);
  });

  it("treats lead time 0 as bookable until the slot starts", () => {
    const now = new Date("2026-12-22T12:00:00.000Z");
    expect(bookingMinStartTime(0, now).toISOString()).toBe(now.toISOString());
    expect(bookingMinStartTime(2, now).toISOString()).toBe("2026-12-22T14:00:00.000Z");
  });
});
