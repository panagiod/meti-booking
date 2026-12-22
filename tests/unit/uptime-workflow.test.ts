import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../..");

describe("uptime workflow", () => {
  it("keeps checking every 15 minutes and restarts the chain on main", () => {
    const workflow = readFileSync(join(ROOT, ".github/workflows/uptime.yml"), "utf8");
    const script = readFileSync(join(ROOT, "deploy/uptime-check.sh"), "utf8");

    expect(workflow).toContain("cancel-in-progress: false");
    expect(workflow).toContain("sleep 900");
    expect(workflow).toContain("gh workflow run uptime.yml");
    expect(workflow).toContain("--ref main");
    expect(workflow).toContain("./deploy/uptime-check.sh");
    expect(script).toContain("/api/health");
    expect(script).toContain("RESEND_API_KEY");
  });
});
