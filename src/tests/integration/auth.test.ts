import { describe, expect, it } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me, PATCH as updateMe } from "@/app/api/auth/me/route";
import { GET as studentOverview } from "@/app/api/student/overview/route";
import { GET as teacherOverview } from "@/app/api/teacher/overview/route";
import { GET as classDetail } from "@/app/api/teacher/classes/[id]/route";
import { GET as leaderOverview } from "@/app/api/leader/overview/route";
import { GET as childDetail } from "@/app/api/parent/children/[id]/route";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { SESSION_COOKIE, createSessionToken } from "@/lib/auth/session";

useTestDb();

describe("sign in", () => {
  it("accepts the right password and sets an HTTP-only session cookie", async () => {
    const response = await login(
      apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: "maya.lin@maplegrove.edu", password: "brightpath" },
      }),
    );
    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain(`${SESSION_COOKIE}=`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");

    const body = await readJson<{ user: { role: string }; redirectTo: string }>(response);
    expect(body.user.role).toBe("student");
    expect(body.redirectTo).toBe("/student");

    const session = await me(apiRequest("/api/auth/me", { cookie: cookie.split(";")[0] }));
    expect(session.status).toBe(200);
    expect((await readJson<{ user: { email: string } }>(session)).user.email).toBe("maya.lin@maplegrove.edu");
  });

  it("is case-insensitive about the email", async () => {
    const response = await login(
      apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: "  Elena.Rivera@MapleGrove.edu ", password: "brightpath" },
      }),
    );
    expect(response.status).toBe(200);
  });

  it("rejects a wrong password without saying which field was wrong", async () => {
    const response = await login(
      apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: "maya.lin@maplegrove.edu", password: "wrong" },
      }),
    );
    expect(response.status).toBe(401);
    const body = await readJson<{ error: { code: string; message: string } }>(response);
    // The same message as for an unknown email, so accounts cannot be enumerated.
    expect(body.error.code).toBe("invalid_credentials");
    expect(body.error.message).toBe("That email and password do not match an account.");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rejects an unknown email with the same message", async () => {
    const response = await login(
      apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: "nobody@example.com", password: "brightpath" },
      }),
    );
    expect(response.status).toBe(401);
    const body = await readJson<{ error: { message: string } }>(response);
    expect(body.error.message).toBe("That email and password do not match an account.");
  });

  it("throttles repeated failures from one address", async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const response = await login(
        apiRequest("/api/auth/login", {
          method: "POST",
          body: { email: "maya.lin@maplegrove.edu", password: "wrong" },
          headers: { "x-forwarded-for": "203.0.113.7" },
        }),
      );
      expect(response.status).toBe(401);
    }
    const blocked = await login(
      apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: "maya.lin@maplegrove.edu", password: "brightpath" },
        headers: { "x-forwarded-for": "203.0.113.7" },
      }),
    );
    expect(blocked.status).toBe(429);
  });

  it("clears the cookie on sign out", async () => {
    const response = await logout(apiRequest("/api/auth/logout", { method: "POST" }));
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("saves the interface language", async () => {
    const ok = await updateMe(
      apiRequest("/api/auth/me", { method: "PATCH", body: { locale: "es" }, user: ACCOUNTS.student }),
    );
    expect(ok.status).toBe(200);
    expect((await readJson<{ user: { locale: string } }>(ok)).user.locale).toBe("es");
    const bad = await updateMe(
      apiRequest("/api/auth/me", { method: "PATCH", body: { locale: "fr" }, user: ACCOUNTS.student }),
    );
    expect(bad.status).toBe(400);
  });
});

describe("session integrity", () => {
  it("returns 401 without a cookie", async () => {
    expect((await me(apiRequest("/api/auth/me"))).status).toBe(401);
  });

  it("returns 401 for a tampered token", async () => {
    const token = createSessionToken(ACCOUNTS.student.id, "student");
    const [body, signature] = token.split(".");
    const forged = `${body}.${signature.slice(0, -2)}xx`;
    const response = await me(apiRequest("/api/auth/me", { cookie: `${SESSION_COOKIE}=${forged}` }));
    expect(response.status).toBe(401);
  });

  it("returns 401 for an expired token", async () => {
    const expired = createSessionToken(ACCOUNTS.student.id, "student", Date.now() - 8 * 86_400_000);
    const response = await me(apiRequest("/api/auth/me", { cookie: `${SESSION_COOKIE}=${expired}` }));
    expect(response.status).toBe(401);
  });

  it("ignores a role that was changed in the payload", async () => {
    // A student token re-signed as "leader" with the test secret is still a valid
    // signature, so the route must check the role against the database.
    const token = createSessionToken(ACCOUNTS.student.id, "leader");
    const response = await leaderOverview(apiRequest("/api/leader/overview", { cookie: `${SESSION_COOKIE}=${token}` }));
    expect(response.status).toBe(401);
  });
});

describe("role-based access", () => {
  it("keeps a student out of teacher and leader routes", async () => {
    const teacher = await teacherOverview(apiRequest("/api/teacher/overview", { user: ACCOUNTS.student }));
    expect(teacher.status).toBe(403);
    const leader = await leaderOverview(apiRequest("/api/leader/overview", { user: ACCOUNTS.student }));
    expect(leader.status).toBe(403);
  });

  it("lets each role read only its own overview", async () => {
    expect((await studentOverview(apiRequest("/api/student/overview", { user: ACCOUNTS.student }))).status).toBe(200);
    expect((await studentOverview(apiRequest("/api/student/overview", { user: ACCOUNTS.teacher }))).status).toBe(403);
    expect((await teacherOverview(apiRequest("/api/teacher/overview", { user: ACCOUNTS.teacher }))).status).toBe(200);
    expect((await leaderOverview(apiRequest("/api/leader/overview", { user: ACCOUNTS.leader }))).status).toBe(200);
  });

  it("keeps a teacher out of another teacher's class", async () => {
    const own = await classDetail(apiRequest("/api/teacher/classes/cls_g5math", { user: ACCOUNTS.teacher }), {
      params: Promise.resolve({ id: "cls_g5math" }),
    });
    expect(own.status).toBe(200);
    const other = await classDetail(apiRequest("/api/teacher/classes/cls_g5math", { user: ACCOUNTS.otherTeacher }), {
      params: Promise.resolve({ id: "cls_g5math" }),
    });
    expect(other.status).toBe(404);
  });

  it("keeps a parent out of another family's child", async () => {
    const own = await childDetail(apiRequest("/api/parent/children/stu_maya", { user: ACCOUNTS.parent }), {
      params: Promise.resolve({ id: "stu_maya" }),
    });
    expect(own.status).toBe(200);
    const other = await childDetail(apiRequest("/api/parent/children/stu_maya", { user: ACCOUNTS.otherParent }), {
      params: Promise.resolve({ id: "stu_maya" }),
    });
    expect(other.status).toBe(404);
  });
});
