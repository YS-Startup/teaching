import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { closeDb, getDb } from "@/lib/db/connection";
import { POST as login } from "@/app/api/auth/login/route";
import { GET as health } from "@/app/api/health/route";
import { apiRequest, readJson } from "../helpers";

// NODE_ENV is typed as read-only, and these tests need to set it. They change
// single keys and put them back; they never replace process.env.
const env = process.env as Record<string, string | undefined>;
const KEYS = ["NODE_ENV", "DEMO_MODE", "DATABASE_PATH", "AI_PROVIDER", "SESSION_SECRET"] as const;
const original = Object.fromEntries(KEYS.map((key) => [key, env[key]])) as Record<(typeof KEYS)[number], string | undefined>;
let dir = "";

function freshDatabase(): void {
  closeDb();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "brightpath-demo-"));
  env.DATABASE_PATH = path.join(dir, "test.db");
  env.AI_PROVIDER = "demo";
  env.SESSION_SECRET = "test-session-secret";
  getDb();
}

function users(): number {
  return (getDb().prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number }).n;
}

afterEach(() => {
  closeDb();
  fs.rmSync(dir, { recursive: true, force: true });
  for (const key of KEYS) {
    if (original[key] === undefined) delete env[key];
    else env[key] = original[key];
  }
});

describe("a production deployment without demo mode", () => {
  it("starts with an empty database and no demo accounts", async () => {
    env.NODE_ENV = "production";
    delete env.DEMO_MODE;
    freshDatabase();
    expect(users()).toBe(0);

    const response = await login(
      apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: "maya.lin@maplegrove.edu", password: "brightpath" },
      }),
    );
    expect(response.status).toBe(401);

    const status = await health();
    expect(status.status).toBe(200);
    expect((await readJson<{ database: string }>(status)).database).toBe("empty");
  });

  it("loads the demo school when DEMO_MODE=1", async () => {
    env.NODE_ENV = "production";
    env.DEMO_MODE = "1";
    freshDatabase();
    expect(users()).toBeGreaterThan(30);

    const response = await login(
      apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: "maya.lin@maplegrove.edu", password: "brightpath" },
      }),
    );
    expect(response.status).toBe(200);
  });
});
