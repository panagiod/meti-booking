import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  cookieHeaderFromStore,
  parseCookieHeader,
  readSessionCookieFromStore,
  readSessionCookieValue,
  readVerifiedSessionToken,
  readVerifiedSessionTokenFromStore,
  verifySignedSessionCookie,
} from "@/lib/session-cookie";

const SECRET = "test-better-auth-secret-value";

function sign(token: string, secret = SECRET): string {
  const signature = createHmac("sha256", secret).update(token, "utf8").digest("base64");
  return `${token}.${signature}`;
}

describe("session cookie helpers", () => {
  it("parses cookie pairs and decodes values", () => {
    const parsed = parseCookieHeader(
      "meti-lang=el; __Secure-better-auth.session_token=abc.def%3D"
    );
    expect(parsed.get("meti-lang")).toBe("el");
    expect(parsed.get("__Secure-better-auth.session_token")).toBe("abc.def=");
  });

  it("reads the HTTPS session cookie before the local cookie", () => {
    expect(
      readSessionCookieValue(
        "better-auth.session_token=local; __Secure-better-auth.session_token=secure"
      )
    ).toBe("secure");
  });

  it("accepts a cookie signed with the auth secret", () => {
    const token = "session-token-value-32chars!!";
    expect(verifySignedSessionCookie(sign(token), SECRET)).toBe(token);
  });

  it("rejects a cookie signed with a different secret", () => {
    const token = "session-token-value-32chars!!";
    expect(verifySignedSessionCookie(sign(token, "other-secret"), SECRET)).toBeNull();
  });

  it("rejects a truncated or unsigned cookie", () => {
    expect(verifySignedSessionCookie("only-token", SECRET)).toBeNull();
    expect(verifySignedSessionCookie("token.short", SECRET)).toBeNull();
    expect(readVerifiedSessionToken(null, SECRET)).toBeNull();
  });

  it("accepts a URI-encoded signed cookie from the cookie store", () => {
    const token = "session-token-value-32chars!!";
    const signed = sign(token);
    const encoded = encodeURIComponent(signed);
    expect(verifySignedSessionCookie(encoded, SECRET)).toBe(token);
    expect(
      readVerifiedSessionTokenFromStore(
        (name) =>
          name === "__Secure-better-auth.session_token" ? encoded : undefined,
        SECRET
      )
    ).toBe(token);
  });

  it("reads the HTTPS cookie from a cookie store before the local cookie", () => {
    const store: Record<string, string> = {
      "better-auth.session_token": "local",
      "__Secure-better-auth.session_token": "secure",
    };
    expect(readSessionCookieFromStore((name) => store[name])).toBe("secure");
    expect(
      cookieHeaderFromStore([
        { name: "meti-lang", value: "el" },
        { name: "__Secure-better-auth.session_token", value: "abc" },
      ])
    ).toBe("meti-lang=el; __Secure-better-auth.session_token=abc");
  });
});
