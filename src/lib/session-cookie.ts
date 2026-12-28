import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE_NAMES = [
  "__Secure-better-auth.session_token",
  "better-auth.session_token",
] as const;

/** Parse a Cookie request header into name/value pairs. */
export function parseCookieHeader(header: string | null | undefined): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!header) return cookies;

  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const name = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = value.slice(1, -1);
    }
    try {
      value = decodeURIComponent(value);
    } catch {
      // Keep the raw value when it is not URI-encoded.
    }
    if (!cookies.has(name)) cookies.set(name, value);
  }

  return cookies;
}

export function readSessionCookieValue(
  header: string | null | undefined
): string | null {
  const cookies = parseCookieHeader(header);
  for (const name of SESSION_COOKIE_NAMES) {
    const value = cookies.get(name);
    if (value) return value;
  }
  return null;
}

/**
 * Verify a better-auth signed cookie (`token.signature`) and return the raw token.
 * Signature is HMAC-SHA256, standard base64, 44 characters ending in `=`.
 */
export function verifySignedSessionCookie(
  cookieValue: string | null | undefined,
  secret: string | null | undefined
): string | null {
  if (!cookieValue || !secret) return null;

  const signatureStart = cookieValue.lastIndexOf(".");
  if (signatureStart < 1) return null;

  const token = cookieValue.slice(0, signatureStart);
  const signature = cookieValue.slice(signatureStart + 1);
  if (signature.length !== 44 || !signature.endsWith("=")) return null;

  let actual: Buffer;
  try {
    actual = Buffer.from(signature, "base64");
  } catch {
    return null;
  }

  const expected = createHmac("sha256", secret).update(token, "utf8").digest();
  if (actual.length !== expected.length) return null;
  if (!timingSafeEqual(actual, expected)) return null;
  return token;
}

export function readVerifiedSessionToken(
  cookieHeader: string | null | undefined,
  secret: string | null | undefined
): string | null {
  return verifySignedSessionCookie(readSessionCookieValue(cookieHeader), secret);
}
