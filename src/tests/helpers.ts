import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach } from "vitest";
import { closeDb, getDb } from "@/lib/db/connection";
import { createSessionToken, SESSION_COOKIE } from "@/lib/auth/session";
import type { Role } from "@/lib/types";

/**
 * Give each test a fresh, seeded database in a temporary directory.
 * The AI provider is always the offline demo provider, so tests are deterministic.
 */
export function useTestDb(): void {
  let dir = "";
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "brightpath-test-"));
    process.env.DATABASE_PATH = path.join(dir, "test.db");
    process.env.AI_PROVIDER = "demo";
    // The per-person limit on AI requests is exercised in its own test, not by the length of a test file.
    process.env.AI_RATE_LIMIT_PER_10_MIN = "100000";
    process.env.SESSION_SECRET = "test-session-secret";
    closeDb();
    getDb();
  });
  afterEach(() => {
    closeDb();
    fs.rmSync(dir, { recursive: true, force: true });
  });
}

export const ACCOUNTS = {
  student: { id: "stu_maya", role: "student" as Role },
  studentNoConsent: { id: "stu_aiden", role: "student" as Role },
  teacher: { id: "tch_rivera", role: "teacher" as Role },
  otherTeacher: { id: "tch_nair", role: "teacher" as Role },
  parent: { id: "par_jordan", role: "parent" as Role },
  otherParent: { id: "par_rosa", role: "parent" as Role },
  leader: { id: "ldr_chen", role: "leader" as Role },
};

export interface RequestOptions {
  method?: string;
  body?: unknown;
  user?: { id: string; role: Role };
  cookie?: string;
  headers?: Record<string, string>;
}

/** Build a Request for a route handler, signed in as `user` when given. */
export function apiRequest(url: string, options: RequestOptions = {}): Request {
  const headers = new Headers(options.headers);
  if (options.body !== undefined) headers.set("content-type", "application/json");
  if (options.user) {
    headers.set(
      "cookie",
      `${SESSION_COOKIE}=${encodeURIComponent(createSessionToken(options.user.id, options.user.role))}`,
    );
  } else if (options.cookie) {
    headers.set("cookie", options.cookie);
  }
  return new Request(`http://localhost${url}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

export async function readJson<T = Record<string, unknown>>(response: Response): Promise<T> {
  return (await response.json()) as T;
}
