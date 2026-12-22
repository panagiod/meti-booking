import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../..");

const REQUIRED = [
  'Strict-Transport-Security "max-age=31536000; includeSubDomains"',
  'X-Content-Type-Options "nosniff"',
  'X-Frame-Options "DENY"',
  'Referrer-Policy "strict-origin-when-cross-origin"',
  'Permissions-Policy "camera=(), microphone=(), geolocation=()"',
  "-X-Powered-By",
];

describe("Caddy security headers", () => {
  it("keeps the lite and Docker Caddy configs aligned", () => {
    const lite = readFileSync(join(ROOT, "deploy/setup-caddy-lite.sh"), "utf8");
    const docker = readFileSync(join(ROOT, "deploy/Caddyfile"), "utf8");

    for (const header of REQUIRED) {
      expect(lite).toContain(header);
      expect(docker).toContain(header);
    }
  });
});
