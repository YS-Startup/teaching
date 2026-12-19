import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  clearSessionCookie,
  createSessionToken,
  parseCookies,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  sessionCookie,
  sessionFromRequest,
  signSession,
  verifySession,
} from "@/lib/auth/session";

const SECRET = "unit-test-secret";

describe("passwords", () => {
  it("verifies the right password", () => {
    const stored = hashPassword("brightpath");
    expect(verifyPassword("brightpath", stored)).toBe(true);
    expect(verifyPassword("Brightpath", stored)).toBe(false);
    expect(verifyPassword("", stored)).toBe(false);
  });

  it("uses a different salt for every hash", () => {
    expect(hashPassword("same")).not.toBe(hashPassword("same"));
  });

  it("rejects a malformed stored value", () => {
    expect(verifyPassword("x", "not-a-hash")).toBe(false);
    expect(verifyPassword("x", "")).toBe(false);
  });
});

describe("session tokens", () => {
  const now = 1_700_000_000_000;

  it("round-trips a payload", () => {
    const token = createSessionToken("stu_maya", "student", now, SECRET);
    expect(verifySession(token, SECRET, now)).toEqual({
      uid: "stu_maya",
      role: "student",
      exp: now + SESSION_MAX_AGE_SECONDS * 1000,
    });
  });

  it("rejects a token signed with another secret", () => {
    const token = createSessionToken("stu_maya", "student", now, SECRET);
    expect(verifySession(token, "another-secret", now)).toBeNull();
  });

  it("rejects a tampered payload", () => {
    const token = createSessionToken("stu_maya", "student", now, SECRET);
    const [, signature] = token.split(".");
    const forged = `${Buffer.from(JSON.stringify({ uid: "ldr_chen", role: "leader", exp: now + 1000 })).toString("base64url")}.${signature}`;
    expect(verifySession(forged, SECRET, now)).toBeNull();
  });

  it("rejects an expired token", () => {
    const token = createSessionToken("stu_maya", "student", now, SECRET);
    expect(verifySession(token, SECRET, now + SESSION_MAX_AGE_SECONDS * 1000 + 1)).toBeNull();
  });

  it("rejects malformed input", () => {
    for (const value of [undefined, null, "", "abc", "a.b.c", "...."]) {
      expect(verifySession(value, SECRET, now)).toBeNull();
    }
  });

  it("rejects a payload with an unknown role", () => {
    const token = signSession({ uid: "x", role: "admin" as never, exp: now + 1000 }, SECRET);
    expect(verifySession(token, SECRET, now)).toBeNull();
  });
});

describe("cookies", () => {
  it("parses a cookie header", () => {
    expect(parseCookies("a=1; b=two%20words; c=")).toEqual({ a: "1", b: "two words", c: "" });
    expect(parseCookies(null)).toEqual({});
    expect(parseCookies("novalue")).toEqual({});
  });

  it("builds an HTTP-only, same-site session cookie", () => {
    const header = sessionCookie("token", new Request("http://localhost/api/auth/login"));
    expect(header).toContain(`${SESSION_COOKIE}=token`);
    expect(header).toContain("HttpOnly");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain(`Max-Age=${SESSION_MAX_AGE_SECONDS}`);
    expect(header).not.toContain("Secure");
  });

  it("marks the cookie Secure over HTTPS or behind a TLS proxy", () => {
    expect(sessionCookie("token", new Request("https://school.example/api/auth/login"))).toContain("Secure");
    const proxied = new Request("http://localhost/api/auth/login", { headers: { "x-forwarded-proto": "https" } });
    expect(sessionCookie("token", proxied)).toContain("Secure");
  });

  it("clears the cookie on sign out", () => {
    expect(clearSessionCookie(new Request("http://localhost/"))).toContain("Max-Age=0");
  });

  it("reads the session from a request", () => {
    const token = createSessionToken("stu_maya", "student");
    const request = new Request("http://localhost/api/auth/me", { headers: { cookie: `other=1; ${SESSION_COOKIE}=${token}` } });
    expect(sessionFromRequest(request)?.uid).toBe("stu_maya");
    expect(sessionFromRequest(new Request("http://localhost/api/auth/me"))).toBeNull();
  });
});
