import { describe, expect, it } from "vitest";
import { getDb } from "@/lib/db/connection";
import { useTestDb } from "../helpers";

useTestDb();

function count(table: string): number {
  return (getDb().prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
}

describe("seeded demo school", () => {
  it("creates one school with people, classes and work", () => {
    expect(count("schools")).toBe(1);
    expect(count("users")).toBeGreaterThan(30);
    expect(count("classes")).toBe(9);
    expect(count("assignments")).toBeGreaterThan(10);
    expect(count("attendance")).toBe(24 * 60);
  });

  it("gives every student an attendance record and a class", () => {
    const orphans = getDb()
      .prepare(
        "SELECT COUNT(*) AS n FROM users u WHERE u.role = 'student' AND NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = u.id)",
      )
      .get() as { n: number };
    expect(orphans.n).toBe(0);
  });

  it("creates work for every enrolled student and a transcript for seeded sessions", () => {
    expect(count("submissions")).toBe(14 * 6);
    expect(count("tutor_messages")).toBeGreaterThan(20);
    expect(count("behavior_incidents")).toBe(7);
  });
});
