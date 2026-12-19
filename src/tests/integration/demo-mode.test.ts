import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { closeDb, getDb } from "@/lib/db/connection";
import { POST as login } from "@/app/api/auth/login/route";
import { GET as health } from "@/app/api/health/route";
import { apiRequest, readJson } from "../helpers";

const original = { ...process.env };
// NODE_ENV is typed as read-only, and tests need to set it.
const env = process.env as Record<string, string | undefined>;
let dir = "";

function freshDatabase(): void {
  closeDb();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "brightpath-demo-"));
  process.env.DATABASE_PATH = path.join(dir, "test.db");
  process.env.AI_PROVIDER = "demo";
  process.env.SESSION_SECRET = "test-session-secret";
  getDb();
}

function users(): number {
  return (getDb().prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number }).n;
}

afterEach(() => {
  closeDb();
  fs.rmSync(dir, { recursive: true, force: true });
  process.env = { ...original };
  env.NODE_ENV = original.NODE_ENV;
  env.DEMO_MODE = original.DEMO_MODE;
});

describe("a production deployment without demo mode", () => {
  it("starts with an empty database and no demo accounts", async () => {
    env.NODE_ENV = "production";
    delete process.env.DEMO_MODE;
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
