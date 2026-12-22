import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../..");

describe("backup and restore hardening", () => {
  it("requires sqlite3 for backups and keeps local copies private", () => {
    const backup = readFileSync(join(ROOT, "deploy/backup-studio-data.sh"), "utf8");
    expect(backup).toContain("sqlite3 is required for a consistent backup");
    expect(backup).toContain('sqlite3 "$DB" ".backup');
    expect(backup).toContain("chmod 600");
    expect(backup).not.toContain('cp "$DB" "$TMP_DB"');
  });

  it("does not invent a backup key during restore", () => {
    const restore = readFileSync(join(ROOT, "deploy/restore-studio-data.sh"), "utf8");
    const ensure = readFileSync(join(ROOT, "deploy/ensure-backup-key.sh"), "utf8");
    expect(restore).toContain("REQUIRE_EXISTING_BACKUP_KEY=1");
    expect(restore).toContain("sqlite_backup");
    expect(ensure).toContain("REQUIRE_EXISTING_BACKUP_KEY");
  });

  it("rejects malformed restore days in the SSH wrapper", () => {
    const wrapper = readFileSync(join(ROOT, "deploy/ci-deploy-wrapper.sh"), "utf8");
    expect(wrapper).toContain("backup day must be latest or YYYY-MM-DD");
  });

  it("keeps the cron secret file owner-only", () => {
    const cron = readFileSync(join(ROOT, "deploy/setup-cron.sh"), "utf8");
    expect(cron).toContain('chmod 600 "$CRON_FILE"');
  });
});
