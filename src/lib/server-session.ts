import { headers } from "next/headers";
import { auth, type Session } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readVerifiedSessionToken } from "@/lib/session-cookie";

type HeaderReader = {
  forEach(callback: (value: string, key: string) => void): void;
  get(name: string): string | null;
};

/** Copy Next.js request headers into a plain Headers object for better-auth. */
export function toPlainHeaders(source: HeaderReader): Headers {
  const copy = new Headers();
  source.forEach((value, key) => {
    copy.append(key, value);
  });
  return copy;
}

async function sessionFromAuthHandler(requestHeaders: Headers): Promise<Session | null> {
  const response = await auth.handler(
    new Request("http://auth.local/api/auth/get-session", {
      method: "GET",
      headers: requestHeaders,
    })
  );
  if (!response.ok) return null;
  const data = (await response.json()) as Session | null;
  return data;
}

async function sessionFromSignedCookie(cookieHeader: string | null): Promise<Session | null> {
  const token = readVerifiedSessionToken(
    cookieHeader,
    process.env.BETTER_AUTH_SECRET
  );
  if (!token) return null;

  const row = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  });
  if (!row || row.expiresAt < new Date()) return null;

  return {
    session: {
      id: row.id,
      token: row.token,
      userId: row.userId,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
    },
    user: {
      id: row.user.id,
      name: row.user.name,
      email: row.user.email,
      emailVerified: row.user.emailVerified,
      image: row.user.image,
      role: row.user.role,
      createdAt: row.user.createdAt,
      updatedAt: row.user.updatedAt,
    },
  } as Session;
}

/**
 * Session lookup for Server Components and other `headers()` callers.
 *
 * On production, a correctly signed session cookie makes `auth.api.getSession`
 * throw `Failed to get session` inside Server Components (`/admin`, `/advisor`).
 * The same cookie succeeds on `/api/auth/get-session`. Invalid cookies still
 * return null. Fall back to the auth handler, then a verified Prisma lookup.
 */
export async function getServerSession(): Promise<Session | null> {
  const requestHeaders = toPlainHeaders(await headers());

  try {
    return await auth.api.getSession({
      headers: requestHeaders,
      query: { disableRefresh: true },
    });
  } catch (error) {
    console.error("Server session lookup failed; trying auth handler.", error);
  }

  try {
    return await sessionFromAuthHandler(requestHeaders);
  } catch (error) {
    console.error("Auth handler session lookup failed; trying signed cookie.", error);
  }

  try {
    return await sessionFromSignedCookie(requestHeaders.get("cookie"));
  } catch (error) {
    console.error("Signed-cookie session lookup failed.", error);
    return null;
  }
}
