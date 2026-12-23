import { afterEach, describe, expect, it, vi } from "vitest";
import { requireCronAuth } from "@/lib/cron-auth";

describe("requireCronAuth", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts the matching bearer secret", () => {
    vi.stubEnv("CRON_SECRET", "studio-cron-secret");
    const request = new Request("https://meti-pilates.com/api/cron/reminders", {
      headers: { authorization: "Bearer studio-cron-secret" },
    });
    expect(requireCronAuth(request)).toBeNull();
  });

  it("rejects a wrong secret", async () => {
    vi.stubEnv("CRON_SECRET", "studio-cron-secret");
    const request = new Request("https://meti-pilates.com/api/cron/reminders", {
      headers: { authorization: "Bearer wrong-secret" },
    });
    const response = requireCronAuth(request);
    expect(response?.status).toBe(401);
  });
});
