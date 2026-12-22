import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

function hashesMatch(left: string, right: string): boolean {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

/** Reject cron calls when secret is missing (production) or header mismatches. */
export function requireCronAuth(request: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Cron not configured (CRON_SECRET required)" },
        { status: 503 }
      );
    }
    return null;
  }

  const authHeader = request.headers.get("authorization") ?? "";
  if (!hashesMatch(authHeader, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}
