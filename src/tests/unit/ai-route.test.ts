import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aiRoute, resetAiRateLimit } from "@/lib/ai-route";
import { AiFeatureError } from "@/lib/services/ai";
import { apiRequest, useTestDb } from "../helpers";
import type { Role } from "@/lib/types";

useTestDb();

const teacher = { id: "tch_rivera", role: "teacher" as Role };
const handler = async ({ user }: { user: { id: string } }) => ({ id: user.id });
const route = () => aiRoute(["teacher"], handler);

beforeEach(() => {
  resetAiRateLimit();
  process.env.AI_RATE_LIMIT_PER_10_MIN = "2";
});
afterEach(() => {
  process.env.AI_RATE_LIMIT_PER_10_MIN = "100000";
});

describe("an AI route", () => {
  it("checks the session and the role before anything else", async () => {
    expect((await route()(apiRequest("/api/x", { method: "POST" }))).status).toBe(401);
    expect((await route()(apiRequest("/api/x", { method: "POST", user: { id: "stu_maya", role: "student" } }))).status).toBe(403);
    const response = await route()(apiRequest("/api/x", { method: "POST", user: teacher }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "tch_rivera" });
  });

  it("answers only its own method", async () => {
    const patch = aiRoute(["teacher"], handler, "PATCH");
    expect((await patch(apiRequest("/api/x", { method: "POST", user: teacher }))).status).toBe(405);
    expect((await patch(apiRequest("/api/x", { method: "PATCH", user: teacher }))).status).toBe(200);
  });

  it("passes the parsed body and the route parameters to the handler", async () => {
    const echo = aiRoute<{ id: string }>(["teacher"], async ({ body, params }) => ({ ...body, ...params }));
    const response = await echo(
      apiRequest("/api/x/abc", { method: "POST", body: { topic: "fractions" }, user: teacher }),
      { params: Promise.resolve({ id: "abc" }) },
    );
    expect(await response.json()).toEqual({ topic: "fractions", id: "abc" });
  });

  it("turns a domain error into a status, and an unexpected one into a 500", async () => {
    const notFound = aiRoute(["teacher"], async () => {
      throw new AiFeatureError("not_found", "Class not found.");
    });
    const missing = await notFound(apiRequest("/api/x", { method: "POST", user: teacher }));
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: { code: "not_found", message: "Class not found." } });

    const broken = aiRoute(["teacher"], async () => {
      throw new Error("boom");
    });
    expect((await broken(apiRequest("/api/x", { method: "POST", user: teacher }))).status).toBe(500);
  });

  it("counts every request from a person, and turns away the ones over the limit", async () => {
    const post = () => route()(apiRequest("/api/x", { method: "POST", user: teacher }));
    expect((await post()).status).toBe(200);
    // A request that fails is still a request.
    const failing = aiRoute(["teacher"], async () => {
      throw new AiFeatureError("invalid", "No.");
    });
    expect((await failing(apiRequest("/api/x", { method: "POST", user: teacher }))).status).toBe(400);

    const limited = await post();
    expect(limited.status).toBe(429);
    expect((await limited.json()).error.code).toBe("rate_limited");
    expect((await post()).status).toBe(429);

    // The limit is per person.
    expect((await route()(apiRequest("/api/x", { method: "POST", user: { id: "tch_nair", role: "teacher" } }))).status).toBe(200);
    // A request that never reached the count (wrong role) does not use one up.
    resetAiRateLimit();
    expect((await route()(apiRequest("/api/x", { method: "POST", user: { id: "stu_maya", role: "student" } }))).status).toBe(403);
    expect((await post()).status).toBe(200);
  });
});
