import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../..");

describe("nightly verify restore", () => {
  it("runs Verify Restore only after the scheduled backup", () => {
    const backup = readFileSync(join(ROOT, ".github/workflows/backup-production.yml"), "utf8");
    const verify = readFileSync(join(ROOT, ".github/workflows/verify-restore.yml"), "utf8");

    expect(backup).toContain('cron: "0 2 * * *"');
    expect(backup).toContain("needs: backup");
    expect(backup).toContain("if: github.event_name == 'schedule'");
    expect(backup).toContain("uses: ./.github/workflows/verify-restore.yml");
    expect(backup).toContain("backup_day: latest");
    expect(verify).toContain("workflow_call:");
    expect(verify).toContain("METI_RESTORE_VERIFY");
    expect(verify).not.toContain("METI_RESTORE ");
  });

  it("validates restore and rebuild backup days before SSH", () => {
    const restore = readFileSync(join(ROOT, ".github/workflows/restore-production.yml"), "utf8");
    const rebuild = readFileSync(join(ROOT, ".github/workflows/rebuild-production.yml"), "utf8");
    expect(restore).toContain("backup_day must be latest or YYYY-MM-DD");
    expect(rebuild).toContain("backup_day must be latest or YYYY-MM-DD");
  });
});
