import { cookies, headers } from "next/headers";
import { auth, type Session } from "@/lib/auth";
import { getAuthBaseURL } from "@/lib/auth-config";
import { prisma } from "@/lib/prisma";
import {
  cookieHeaderFromStore,
  readSessionCookieFromStore,
  readSessionCookieValue,
  readVerifiedSessionToken,
  readVerifiedSessionTokenFromStore,
} from "@/lib/session-cookie";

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

async function readIncomingCookies(): Promise<{
  cookieHeader: string | null;
  getCookie: (name: string) => string | undefined;
}> {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const getCookie = (name: string) => cookieStore.get(name)?.value;
  const fromHeader = headerStore.get("cookie");
  if (fromHeader) {
    return { cookieHeader: fromHeader, getCookie };
  }
  const serialized = cookieHeaderFromStore(cookieStore.getAll());
  return { cookieHeader: serialized || null, getCookie };
}

function requestHasSessionCookie(
  cookieHeader: string | null,
  getCookie: (name: string) => string | undefined
): boolean {
  return Boolean(
    readSessionCookieFromStore(getCookie) || readSessionCookieValue(cookieHeader)
  );
}

async function sessionFromAuthHandler(requestHeaders: Headers): Promise<Session | null> {
  const response = await auth.handler(
    new Request(`${getAuthBaseURL()}/api/auth/get-session`, {
      method: "GET",
      headers: requestHeaders,
    })
  );
  if (!response.ok) return null;
  const data = (await response.json()) as Session | null;
  return data;
}

async function sessionFromVerifiedToken(token: string | null): Promise<Session | null> {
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

async function sessionFromSignedCookie(
  cookieHeader: string | null,
  getCookie: (name: string) => string | undefined
): Promise<Session | null> {
  const secret = process.env.BETTER_AUTH_SECRET;
  const token =
    readVerifiedSessionTokenFromStore(getCookie, secret) ||
    readVerifiedSessionToken(cookieHeader, secret);
  return sessionFromVerifiedToken(token);
}

/**
 * Session lookup for Server Components and other `headers()` callers.
 *
 * Production `auth.api.getSession` works in Route Handlers (`/api/admin/*`)
 * but returns no session inside Server Components (`/admin`, `/advisor`).
 * The browser session cookie is still valid, so `/login` sends studio admins
 * back to `/admin` and the page refreshes in a loop. Fall back to the auth
 * handler, then a verified Prisma lookup from `cookies()`.
 */
export async function getServerSession(): Promise<Session | null> {
  const requestHeaders = toPlainHeaders(await headers());
  const { cookieHeader, getCookie } = await readIncomingCookies();
  if (cookieHeader && !requestHeaders.get("cookie")) {
    requestHeaders.set("cookie", cookieHeader);
  }
  const hasSessionCookie = requestHasSessionCookie(cookieHeader, getCookie);

  try {
    const session = await auth.api.getSession({
      headers: requestHeaders,
      query: { disableRefresh: true },
    });
    if (session) return session;
    if (!hasSessionCookie) return null;
  } catch (error) {
    console.error("Server session lookup failed; trying auth handler.", error);
  }

  try {
    const session = await sessionFromAuthHandler(requestHeaders);
    if (session) return session;
  } catch (error) {
    console.error("Auth handler session lookup failed; trying signed cookie.", error);
  }

  try {
    return await sessionFromSignedCookie(cookieHeader, getCookie);
  } catch (error) {
    console.error("Signed-cookie session lookup failed.", error);
    return null;
  }
}
