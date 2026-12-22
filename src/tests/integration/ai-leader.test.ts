import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as ewBriefing } from "@/app/api/leader/ai/ew-briefing/route";
import { POST as equityQuestions } from "@/app/api/leader/ai/equity-questions/route";
import { POST as aiUseReport } from "@/app/api/leader/ai/ai-use-report/route";
import { POST as staffBriefing } from "@/app/api/leader/ai/staff-briefing/route";
import { POST as safetyPatterns } from "@/app/api/leader/ai/safety-patterns/route";
import { POST as attendanceOutreach } from "@/app/api/leader/ai/attendance-outreach/route";
import { POST as interventionReview } from "@/app/api/leader/ai/intervention-review/route";
import { POST as toolFamilySummary } from "@/app/api/leader/ai/tool-family-summary/route";
import { POST as policyStatement } from "@/app/api/leader/ai/policy-statement/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { demoProvider } from "@/lib/ai/providers/demo";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { Role } from "@/lib/types";

useTestDb();
beforeEach(() => resetAiRateLimit());
afterEach(() => vi.restoreAllMocks());

type Handler = (request: Request) => Promise<Response>;
type Account = { id: string; role: Role } | null;

const call = (handler: Handler, url: string, body: unknown, user: Account = ACCOUNTS.leader) =>
  handler(apiRequest(url, { method: "POST", body, user: user ?? undefined }));

function rows<T>(sql: string, param?: string): T[] {
  return getDb().prepare(sql).all(...(param === undefined ? [] : [param])) as unknown as T[];
}

function countOf(table: string): number {
  return (getDb().prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
}

function auditRows(feature: string) {
  return rows<{ actor_id: string; actor_role: string; feature: string; provider: string; status: string }>(
    "SELECT actor_id, actor_role, feature, provider, status FROM ai_audit_log WHERE feature = ?",
    feature,
  );
}

/** Every student's full name, to check that none of them reached the provider or the draft. */
function studentNames(): string[] {
  return rows<{ name: string }>("SELECT name FROM users WHERE role = 'student'").map((row) => row.name);
}

function expectNoStudentName(text: string): void {
  for (const name of studentNames()) {
    expect(text, `a student's full name is in the text`).not.toContain(name);
  }
}

/** The payload the offline provider was handed by the last call. */
function lastPayload(spy: ReturnType<typeof vi.spyOn>): Record<string, unknown> {
  const calls = spy.mock.calls as unknown as [string, Record<string, unknown>][];
  return calls[calls.length - 1][1];
}

/** A student of another school, so a leader's request for them must find nothing. */
function studentOfAnotherSchool(): string {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare("INSERT INTO schools (id, name, timezone, policy_json, created_at) VALUES (?, ?, ?, ?, ?)").run(
    "sch_other",
    "Other School",
    "America/Los_Angeles",
    "{}",
    now,
  );
  db.prepare(
    "INSERT INTO users (id, school_id, sourced_id, email, password_hash, name, role, grade_level, locale, created_at) VALUES (?, ?, ?, ?, ?, ?, 'student', 5, 'en', ?)",
  ).run("stu_other", "sch_other", "sis-stu_other", "other@school.edu", "x", "Other Student", now);
  return "stu_other";
}

const ROUTES: [string, Handler, string, Record<string, unknown>][] = [
  ["ew_briefing", ewBriefing, "/api/leader/ai/ew-briefing", {}],
  ["equity_questions", equityQuestions, "/api/leader/ai/equity-questions", {}],
  ["ai_use_report", aiUseReport, "/api/leader/ai/ai-use-report", {}],
  ["staff_briefing", staffBriefing, "/api/leader/ai/staff-briefing", { topic: "what the audit log shows" }],
  ["safety_patterns", safetyPatterns, "/api/leader/ai/safety-patterns", {}],
  ["attendance_outreach", attendanceOutreach, "/api/leader/ai/attendance-outreach", { studentId: "stu_noah" }],
  ["intervention_review", interventionReview, "/api/leader/ai/intervention-review", { studentId: "stu_noah" }],
  [
    "tool_family_summary",
    toolFamilySummary,
    "/api/leader/ai/tool-family-summary",
    { name: "Homework Hint Bot", purpose: "Gives hints on practice questions.", dataShared: "The question." },
  ],
  ["policy_statement", policyStatement, "/api/leader/ai/policy-statement", { statement: "Teachers review every AI draft." }],
];

describe("access to the leader's AI features", () => {
  it.each(ROUTES)("%s is for a signed-in school leader only", async (_name, handler, url, body) => {
    expect((await call(handler, url, body, null)).status).toBe(401);
    expect((await call(handler, url, body, ACCOUNTS.student)).status).toBe(403);
    expect((await call(handler, url, body, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(handler, url, body, ACCOUNTS.teacher)).status).toBe(403);
    expect((await call(handler, url, body, ACCOUNTS.otherTeacher)).status).toBe(403);
    expect((await call(handler, url, body)).status).toBe(200);
  });
});

describe("early-warning briefing", () => {
  it("drafts from counts, names no student, and records the action", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const response = await call(ewBriefing, "/api/leader/ai/ew-briefing", {});
    expect(response.status).toBe(200);
    const body = await readJson<{
      data: { headline: string; picture: string; gaps: string[]; changes: string[]; questions: string[] };
      provider: string;
      fallback: boolean;
    }>(response);

    expect(body.provider).toBe("demo");
    expect(body.fallback).toBe(false);
    expect(body.data.headline).toMatch(/^\d+ of 24 students are flagged/);
    expect(body.data.gaps.length).toBeGreaterThan(0);
    expect(body.data.changes.join(" ")).toContain("cannot say what has changed");

    // Only counts reached the provider: no name, no excerpt, no cause.
    const payload = lastPayload(spy);
    expect(Object.keys(payload).sort()).toEqual([
      "byFactor",
      "byGrade",
      "byLevel",
      "notReviewed",
      "reviewed",
      "students",
      "withActivePlan",
    ]);
    expectNoStudentName(JSON.stringify(payload));
    expectNoStudentName(JSON.stringify(body.data));

    expect(auditRows("ew_briefing")).toEqual([
      {
        actor_id: ACCOUNTS.leader.id,
        actor_role: "leader",
        feature: "ew_briefing",
        provider: "demo",
        status: "ok",
      },
    ]);
  });
});

describe("equity review questions", () => {
  it("sends rates by group and no name, and states no cause", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const response = await call(equityQuestions, "/api/leader/ai/equity-questions", {});
    const body = await readJson<{
      data: { observations: string[]; questions: string[]; whatToCheck: string[]; caution: string };
    }>(response);

    const payload = lastPayload(spy);
    const groups = payload.groups as { group: string; students: number; flagged: number }[];
    expect(groups.map((group) => group.group)).toEqual([
      "All students",
      "English learners",
      "Free or reduced-price meals",
      "Special education",
    ]);
    expect(groups[0].students).toBe(24);
    expectNoStudentName(JSON.stringify(payload));
    expectNoStudentName(JSON.stringify(body.data));

    expect(body.data.observations[0]).toContain("All students: 24 students;");
    expect([...body.data.observations, ...body.data.questions].join(" ")).not.toMatch(
      /because|due to|caused|better|worse/i,
    );
    expect(auditRows("equity_questions")).toHaveLength(1);
  });
});

describe("AI use report", () => {
  it("reports the school's own counts beside the school's name", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const response = await call(aiUseReport, "/api/leader/ai/ai-use-report", {});
    const body = await readJson<{
      data: { title: string; sections: { heading: string; body: string }[]; whatToReview: string[] };
      schoolName: string;
    }>(response);

    expect(body.schoolName).toBe("Maple Grove K-8 School");
    expect(body.data.sections).toHaveLength(5);
    expect(body.data.sections[1].heading).toBe("What the audit log shows");
    expect(body.data.whatToReview.length).toBeGreaterThan(0);

    const payload = lastPayload(spy);
    expect(payload.periodDays).toBe(30);
    expectNoStudentName(JSON.stringify(payload));
    expectNoStudentName(JSON.stringify(body.data));
    expect(auditRows("ai_use_report")).toHaveLength(1);
  });
});

describe("staff briefing", () => {
  it("needs a topic", async () => {
    expect((await call(staffBriefing, "/api/leader/ai/staff-briefing", {})).status).toBe(400);
    expect((await call(staffBriefing, "/api/leader/ai/staff-briefing", { topic: "ab" })).status).toBe(400);
  });

  it("drafts for the topic it is given, with the school's policy", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const response = await call(staffBriefing, "/api/leader/ai/staff-briefing", {
      topic: "how the study partner's guardrails work",
    });
    const body = await readJson<{
      data: { title: string; minutes: number; talkingPoints: string[]; do: string[]; dont: string[]; question: string };
    }>(response);

    expect(body.data.minutes).toBe(5);
    expect(body.data.talkingPoints.join(" ")).toContain("grades 4, 5, 6 and 7");
    const payload = lastPayload(spy);
    expect(payload.topic).toBe("how the study partner's guardrails work");
    expectNoStudentName(JSON.stringify(payload));
    expectNoStudentName(JSON.stringify(body.data));
    expect(auditRows("staff_briefing")).toHaveLength(1);
  });
});

describe("safety patterns", () => {
  it("sends counts only: no excerpt, no note and no name", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const response = await call(safetyPatterns, "/api/leader/ai/safety-patterns", {});
    const body = await readJson<{
      data: { overview: string; patterns: { pattern: string; detail: string }[]; questions: string[] };
    }>(response);

    const payload = lastPayload(spy);
    expect(Object.keys(payload).sort()).toEqual([
      "byCategory",
      "byGrade",
      "bySeverity",
      "bySpace",
      "byStatus",
      "highOpenOverOneDay",
      "periodDays",
      "total",
    ]);
    expect(payload.total).toBe(4);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("excerpt");
    expect(sent).not.toContain("notes");
    expectNoStudentName(sent);

    // The seeded excerpts never reach the draft either.
    const excerpts = rows<{ excerpt: string }>("SELECT excerpt FROM safety_alerts").map((row) => row.excerpt);
    for (const excerpt of excerpts) {
      expect(JSON.stringify(body.data)).not.toContain(excerpt);
    }
    expect(body.data.overview).toContain("4 alerts");
    expect(auditRows("safety_patterns")).toHaveLength(1);
  });
});

describe("attendance outreach", () => {
  it("finds no student who is not the leader's", async () => {
    expect((await call(attendanceOutreach, "/api/leader/ai/attendance-outreach", { studentId: "stu_missing" })).status).toBe(404);
    expect((await call(attendanceOutreach, "/api/leader/ai/attendance-outreach", {})).status).toBe(400);
    const other = studentOfAnotherSchool();
    expect((await call(attendanceOutreach, "/api/leader/ai/attendance-outreach", { studentId: other })).status).toBe(404);
  });

  it("is for a student flagged for attendance", async () => {
    const response = await call(attendanceOutreach, "/api/leader/ai/attendance-outreach", { studentId: "stu_maya" });
    expect(response.status).toBe(400);
    const body = await readJson<{ error: { message: string } }>(response);
    expect(body.error.message).toContain("not flagged for attendance");
  });

  it("drafts a plan and a first message, sends nothing, and records the action", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const messagesBefore = countOf("messages");
    const response = await call(attendanceOutreach, "/api/leader/ai/attendance-outreach", { studentId: "stu_noah" });
    expect(response.status).toBe(200);
    const body = await readJson<{
      data: { steps: { when: string; who: string; what: string }[]; firstMessage: { subject: string; body: string }; caution: string };
      familyContact: boolean;
    }>(response);

    expect(body.familyContact).toBe(true);
    expect(body.data.steps.length).toBeGreaterThan(0);
    expect(body.data.firstMessage.body).toContain("Kenji");
    expect(body.data.firstMessage.body).toContain("Noah");
    expect(JSON.stringify(body.data.firstMessage)).not.toMatch(/risk|concern|watch|behaviou?r|score/i);

    // What the provider was given: attendance counts, first names and a language, and nothing else.
    const payload = lastPayload(spy);
    expect(Object.keys(payload).sort()).toEqual([
      "attendanceRate",
      "childFirstName",
      "daysAbsent",
      "daysLate",
      "excusedDays",
      "gradeLevel",
      "language",
      "leaderName",
      "parentFirstName",
      "schoolMessagedFamily",
    ]);
    expect(payload.parentFirstName).toBe("Kenji");
    expect(payload.childFirstName).toBe("Noah");
    expectNoStudentName(JSON.stringify(payload));

    expect(countOf("messages")).toBe(messagesBefore);
    expect(auditRows("attendance_outreach")).toHaveLength(1);
  });
});

describe("support plan review", () => {
  it("needs a plan, and finds no student who is not the leader's", async () => {
    expect((await call(interventionReview, "/api/leader/ai/intervention-review", { studentId: "stu_maya" })).status).toBe(404);
    const other = studentOfAnotherSchool();
    expect((await call(interventionReview, "/api/leader/ai/intervention-review", { studentId: other })).status).toBe(404);
  });

  it("compares the record and changes nothing", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const planBefore = rows<{ tier: number; goal: string; strategy: string; status: string; updated_at: string }>(
      "SELECT tier, goal, strategy, status, updated_at FROM interventions WHERE id = 'int_noah'",
    );
    const reviewsBefore = countOf("early_warning_reviews");

    const response = await call(interventionReview, "/api/leader/ai/intervention-review", { studentId: "stu_noah" });
    expect(response.status).toBe(200);
    const body = await readJson<{
      data: { status: string; changed: string[]; note: string; questions: string[]; caution: string };
      daysSinceStart: number;
    }>(response);

    expect(["met", "not_yet", "unclear"]).toContain(body.data.status);
    expect(body.data.changed).toHaveLength(3);
    expect(body.daysSinceStart).toBeGreaterThanOrEqual(10);
    expect(body.data.caution).toContain("records no decision");

    const payload = lastPayload(spy);
    expect(Object.keys(payload).sort()).toEqual(["after", "before", "goal", "startedOn", "strategy", "tier"]);
    expectNoStudentName(JSON.stringify(payload));
    expectNoStudentName(JSON.stringify(body.data));

    expect(
      rows<{ tier: number; goal: string; strategy: string; status: string; updated_at: string }>(
        "SELECT tier, goal, strategy, status, updated_at FROM interventions WHERE id = 'int_noah'",
      ),
    ).toEqual(planBefore);
    expect(countOf("early_warning_reviews")).toBe(reviewsBefore);
    expect(auditRows("intervention_review")).toHaveLength(1);
  });
});

describe("family wording for a tool", () => {
  it("needs a name and a purpose", async () => {
    expect((await call(toolFamilySummary, "/api/leader/ai/tool-family-summary", { purpose: "Gives hints." })).status).toBe(400);
    expect((await call(toolFamilySummary, "/api/leader/ai/tool-family-summary", { name: "Hint Bot" })).status).toBe(400);
    expect(
      (await call(toolFamilySummary, "/api/leader/ai/tool-family-summary", { name: "Hint Bot", purpose: "Hints" })).status,
    ).toBe(400);
  });

  it("rewrites what the leader wrote and saves nothing", async () => {
    const toolsBefore = countOf("approved_tools");
    const response = await call(toolFamilySummary, "/api/leader/ai/tool-family-summary", {
      name: "Homework Hint Bot",
      purpose: "Utilizes student data in order to generate practice questions.",
      dataShared: "The question and the grade level.",
    });
    expect(response.status).toBe(200);
    const body = await readJson<{ data: { purpose: string; dataShared: string; note: string } }>(response);

    expect(body.data.purpose).toBe("Uses student information to make practice questions.");
    expect(body.data.dataShared).toBe("The question and the grade level.");
    expect(body.data.note).toContain("adds no fact");
    expect(countOf("approved_tools")).toBe(toolsBefore);
    expect(auditRows("tool_family_summary")).toHaveLength(1);
  });
});

describe("plain-language policy statement", () => {
  it("says there is nothing to rewrite when the school has no statement", async () => {
    getDb()
      .prepare("UPDATE schools SET policy_json = ? WHERE id = 'sch_maple'")
      .run(JSON.stringify({ approvedStatement: "" }));
    const response = await call(policyStatement, "/api/leader/ai/policy-statement", { statement: "" });
    expect(response.status).toBe(400);
    const body = await readJson<{ error: { message: string } }>(response);
    expect(body.error.message).toContain("no approved-use statement");
  });

  it("rewrites the statement in the form and saves nothing", async () => {
    const policyBefore = rows<{ policy_json: string }>("SELECT policy_json FROM schools WHERE id = 'sch_maple'");
    const response = await call(policyStatement, "/api/leader/ai/policy-statement", {
      statement: "Pupils may utilize the study partner in order to practise.",
    });
    expect(response.status).toBe(200);
    const body = await readJson<{ data: { statement: string; changes: string[]; gaps: string[] } }>(response);

    expect(body.data.statement).toBe("Students may use the study partner to practise.");
    expect(body.data.changes.length).toBeGreaterThan(0);
    expect(body.data.gaps.length).toBeGreaterThan(0);
    expect(rows<{ policy_json: string }>("SELECT policy_json FROM schools WHERE id = 'sch_maple'")).toEqual(policyBefore);
    expect(auditRows("policy_statement")).toHaveLength(1);
  });
});
