import { describe, expect, it } from "vitest";
import { toParticipantAppointment } from "@/lib/appointment-view";

describe("toParticipantAppointment", () => {
  it("keeps booking UI fields and drops emails and payment secrets", () => {
    const view = toParticipantAppointment({
      id: "apt-1",
      status: "CONFIRMED",
      scheduledAt: new Date("2026-09-08T12:45:00.000Z"),
      durationMin: 45,
      totalCents: 1000,
      clientId: "client-1",
      instructorId: "inst-1",
      serviceId: "svc-1",
      service: { id: "svc-1", name: "Reformer Session", durationMin: 45, rescheduleHoursMin: 12 },
      instructor: { id: "inst-1", user: { name: "Meropi", image: null } },
      client: { id: "client-1", name: "Alex", image: null },
    });

    expect(view.service.name).toBe("Reformer Session");
    expect(view.instructor.user.name).toBe("Meropi");
    expect(view.client.name).toBe("Alex");
    expect(view).not.toHaveProperty("client.email");
    expect(JSON.stringify(view)).not.toContain("mpAccessToken");
    expect(JSON.stringify(view)).not.toContain("@");
  });
});
