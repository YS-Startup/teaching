import { describe, expect, it } from "vitest";
import { GET as overview } from "@/app/api/leader/overview/route";
import { GET as earlyWarning } from "@/app/api/leader/early-warning/route";
import { POST as saveIntervention } from "@/app/api/leader/interventions/route";
import { GET as safety } from "@/app/api/leader/safety/route";
import { PATCH as handleAlert } from "@/app/api/leader/safety/[id]/route";
import { GET as policy, PATCH as updatePolicy } from "@/app/api/leader/policy/route";
import { POST as publish } from "@/app/api/leader/announcements/route";
import { POST as draftAnnouncement } from "@/app/api/leader/ai/announcement/route";
import { GET as studentOverview } from "@/app/api/student/overview/route";
import { POST as startSession } from "@/app/api/tutor/sessions/route";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { RiskLevel } from "@/lib/types";

useTestDb();

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const SOFIA = { id: "stu_sofia", role: "student" as const };

describe("leader overview", () => {
  it("reports school-wide numbers that match the seeded data", async () => {
    const response = await overview(apiRequest("/api/leader/overview", { user: ACCOUNTS.leader }));
    expect(response.status).toBe(200);
    const body = await readJson<{
      kpis: {
        studentCount: number;
        attendanceRate: number;
        chronicAbsenceRate: number;
        chronicallyAbsentCount: number;
        onTrack: number;
        watch: number;
        concern: number;
      };
      attendanceTrend: { rate: number; weekEnding: string }[];
      riskDistribution: { level: RiskLevel; count: number }[];
      equity: { group: string; students: number }[];
      grades: { grade: number; students: number }[];
      aiUse: { feature: string; count: number }[];
      alerts: { open: number; highOpen: number };
    }>(response);

    expect(body.kpis.studentCount).toBe(24);
    // Three students miss more than 10% of the 60 seeded school days.
    expect(body.kpis.chronicallyAbsentCount).toBe(3);
    expect(body.kpis.chronicAbsenceRate).toBeCloseTo(3 / 24, 5);
    expect(body.kpis.attendanceRate).toBeGreaterThan(0.9);
    expect(body.kpis.attendanceRate).toBeLessThan(1);
    expect(body.kpis.onTrack + body.kpis.watch + body.kpis.concern).toBe(24);
    expect(body.riskDistribution.reduce((sum, item) => sum + item.count, 0)).toBe(24);

    expect(body.attendanceTrend).toHaveLength(8);
    for (const week of body.attendanceTrend) {
      expect(week.rate).toBeGreaterThan(0.8);
      expect(week.rate).toBeLessThanOrEqual(1);
    }
    expect(body.equity.map((row) => row.group)).toEqual(["All students", "ELL", "FRPL", "SPED"]);
    expect(body.grades.map((row) => row.grade)).toEqual([4, 5, 6, 7]);
    expect(body.aiUse.some((row) => row.feature === "tutor")).toBe(true);
    expect(body.alerts).toMatchObject({ open: 2, highOpen: 1 });
  });

  it("computes equity groups from membership, not from risk inputs", async () => {
    const response = await overview(apiRequest("/api/leader/overview", { user: ACCOUNTS.leader }));
    const body = await readJson<{ equity: { group: string; students: number; chronicAbsenceRate: number }[] }>(response);
    const ell = body.equity.find((row) => row.group === "ELL")!;
    expect(ell.students).toBe(6);
    // One of the six English learners is chronically absent.
    expect(ell.chronicAbsenceRate).toBeCloseTo(1 / 6, 5);
  });

  it("refuses other roles", async () => {
    expect((await overview(apiRequest("/api/leader/overview", { user: ACCOUNTS.teacher }))).status).toBe(403);
    expect((await overview(apiRequest("/api/leader/overview", { user: ACCOUNTS.parent }))).status).toBe(403);
  });
});

describe("early warning", () => {
  it("lists flagged students with the factors behind each flag", async () => {
    const response = await earlyWarning(apiRequest("/api/leader/early-warning", { user: ACCOUNTS.leader }));
    expect(response.status).toBe(200);
    const { students } = await readJson<{
      students: { studentId: string; level: RiskLevel; factors: { id: string; detail: string }[]; suggestedTier: number }[];
    }>(response);

    expect(students.length).toBeGreaterThanOrEqual(3);
    expect(students.every((student) => student.level !== "on_track")).toBe(true);
    expect(students.some((student) => student.studentId === "stu_maya")).toBe(false);

    const noah = students.find((student) => student.studentId === "stu_noah")!;
    expect(noah.factors.map((factor) => factor.id)).toEqual(
      expect.arrayContaining(["chronic_absence", "consecutive_absences"]),
    );
    expect(noah.factors[0].detail).toMatch(/%/);
    expect(noah.suggestedTier).toBeGreaterThanOrEqual(2);

    for (const student of students) {
      expect(student.factors.length).toBeGreaterThan(0);
      if (student.level === "concern") expect(student.suggestedTier).toBe(3);
    }
  });

  it("puts the most urgent students first", async () => {
    const response = await earlyWarning(apiRequest("/api/leader/early-warning", { user: ACCOUNTS.leader }));
    const { students } = await readJson<{ students: { level: RiskLevel; score: number }[] }>(response);
    const order: Record<RiskLevel, number> = { concern: 0, watch: 1, on_track: 2 };
    for (let index = 1; index < students.length; index++) {
      const previous = students[index - 1];
      const current = students[index];
      expect(order[previous.level]).toBeLessThanOrEqual(order[current.level]);
      if (previous.level === current.level) expect(previous.score).toBeGreaterThanOrEqual(current.score);
    }
  });
});

describe("interventions are made by a person", () => {
  it("creates a support plan and then updates it", async () => {
    const created = await saveIntervention(
      apiRequest("/api/leader/interventions", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { studentId: "stu_chloe", tier: 2, goal: "Attend every day this month", strategy: "Morning check-in with the counsellor" },
      }),
    );
    expect(created.status).toBe(201);
    const updated = await saveIntervention(
      apiRequest("/api/leader/interventions", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { studentId: "stu_chloe", tier: 3, goal: "Attend every day this month", strategy: "Morning check-in and a family call" },
      }),
    );
    expect(updated.status).toBe(200);

    const rows = getDb().prepare("SELECT tier, strategy, created_by FROM interventions WHERE student_id = 'stu_chloe'").all() as unknown as {
      tier: number;
      strategy: string;
      created_by: string;
    }[];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ tier: 3, strategy: "Morning check-in and a family call", created_by: "ldr_chen" });
  });

  it("refuses a student and validates the input", async () => {
    const byStudent = await saveIntervention(
      apiRequest("/api/leader/interventions", {
        method: "POST",
        user: ACCOUNTS.student,
        body: { studentId: "stu_chloe", tier: 2, goal: "x", strategy: "y" },
      }),
    );
    expect(byStudent.status).toBe(403);
    const badTier = await saveIntervention(
      apiRequest("/api/leader/interventions", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { studentId: "stu_chloe", tier: 9, goal: "x", strategy: "y" },
      }),
    );
    expect(badTier.status).toBe(400);
    const noGoal = await saveIntervention(
      apiRequest("/api/leader/interventions", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { studentId: "stu_chloe", tier: 2, goal: "", strategy: "y" },
      }),
    );
    expect(noGoal.status).toBe(400);
  });
});

describe("safety alerts", () => {
  it("lists alerts with the high-severity open ones first", async () => {
    const response = await safety(apiRequest("/api/leader/safety", { user: ACCOUNTS.leader }));
    expect(response.status).toBe(200);
    const { alerts } = await readJson<{ alerts: { id: string; severity: string; status: string; studentName: string }[] }>(response);
    expect(alerts[0]).toMatchObject({ id: "alt_high_owen", severity: "high", status: "open" });
    expect(alerts[0].studentName).toBe("Owen Gallagher");
    expect(alerts).toHaveLength(4);
  });

  it("filters by status", async () => {
    const response = await safety(apiRequest("/api/leader/safety?status=open", { user: ACCOUNTS.leader }));
    const { alerts } = await readJson<{ alerts: { status: string }[] }>(response);
    expect(alerts).toHaveLength(2);
    expect(alerts.every((alert) => alert.status === "open")).toBe(true);
  });

  it("acknowledges and then resolves an alert with a note", async () => {
    const acknowledged = await handleAlert(
      apiRequest("/api/leader/safety/alt_high_owen", {
        method: "PATCH",
        user: ACCOUNTS.leader,
        body: { action: "acknowledge", notes: "Meeting with Owen's teacher today." },
      }),
      params("alt_high_owen"),
    );
    expect(acknowledged.status).toBe(200);
    const first = await readJson<{ alert: { status: string; notes: string; handledBy: string } }>(acknowledged);
    expect(first.alert).toMatchObject({ status: "acknowledged", notes: "Meeting with Owen's teacher today.", handledBy: "ldr_chen" });

    const resolved = await handleAlert(
      apiRequest("/api/leader/safety/alt_high_owen", {
        method: "PATCH",
        user: ACCOUNTS.leader,
        body: { action: "resolve", notes: "Support plan in place." },
      }),
      params("alt_high_owen"),
    );
    expect((await readJson<{ alert: { status: string } }>(resolved)).alert.status).toBe("resolved");
  });

  it("is restricted to the safeguarding lead", async () => {
    const response = await handleAlert(
      apiRequest("/api/leader/safety/alt_high_owen", { method: "PATCH", user: ACCOUNTS.teacher, body: { action: "acknowledge" } }),
      params("alt_high_owen"),
    );
    expect(response.status).toBe(403);
    expect((await safety(apiRequest("/api/leader/safety", { user: ACCOUNTS.teacher }))).status).toBe(403);
  });
});

describe("AI policy", () => {
  async function canSofiaStart(): Promise<Response> {
    return startSession(apiRequest("/api/tutor/sessions", { method: "POST", body: { spaceId: "spc_g4math" }, user: SOFIA }));
  }

  it("controls which grades may use the study partner", async () => {
    expect((await canSofiaStart()).status).toBe(201);
    const changed = await updatePolicy(
      apiRequest("/api/leader/policy", { method: "PATCH", user: ACCOUNTS.leader, body: { tutorEnabledGrades: [5, 6, 7] } }),
    );
    expect(changed.status).toBe(200);
    const blocked = await canSofiaStart();
    expect(blocked.status).toBe(403);
    expect((await readJson<{ error: { code: string } }>(blocked)).error.code).toBe("grade_disabled");

    await updatePolicy(
      apiRequest("/api/leader/policy", { method: "PATCH", user: ACCOUNTS.leader, body: { tutorEnabledGrades: [4, 5, 6, 7] } }),
    );
    expect((await canSofiaStart()).status).toBe(201);
  });

  it("can switch AI features off for the whole school", async () => {
    await updatePolicy(apiRequest("/api/leader/policy", { method: "PATCH", user: ACCOUNTS.leader, body: { aiEnabled: false } }));
    const blocked = await canSofiaStart();
    expect(blocked.status).toBe(403);
    expect((await readJson<{ error: { code: string } }>(blocked)).error.code).toBe("ai_disabled");
    await updatePolicy(apiRequest("/api/leader/policy", { method: "PATCH", user: ACCOUNTS.leader, body: { aiEnabled: true } }));
  });

  it("validates the settings", async () => {
    for (const patch of [
      { defaultSessionLimitMinutes: 999 },
      { retentionDays: 3 },
      { safeguardingLeadEmail: "not-an-email" },
      { safeguardingLeadName: "  " },
      { tutorEnabledGrades: [13] },
    ]) {
      const response = await updatePolicy(apiRequest("/api/leader/policy", { method: "PATCH", user: ACCOUNTS.leader, body: patch }));
      expect(response.status).toBe(400);
    }
  });

  it("is restricted to leaders", async () => {
    const response = await updatePolicy(
      apiRequest("/api/leader/policy", { method: "PATCH", user: ACCOUNTS.teacher, body: { aiEnabled: false } }),
    );
    expect(response.status).toBe(403);
  });

  it("returns the audit log and filters it", async () => {
    const all = await policy(apiRequest("/api/leader/policy", { user: ACCOUNTS.leader }));
    const allBody = await readJson<{ policy: { retentionDays: number }; audit: { feature: string }[] }>(all);
    expect(allBody.policy.retentionDays).toBe(365);
    expect(allBody.audit.length).toBeGreaterThan(10);

    const filtered = await policy(apiRequest("/api/leader/policy?feature=tutor", { user: ACCOUNTS.leader }));
    const filteredBody = await readJson<{ audit: { feature: string }[] }>(filtered);
    expect(filteredBody.audit.length).toBeGreaterThan(0);
    expect(filteredBody.audit.every((row) => row.feature === "tutor")).toBe(true);
  });

  it("reads rows written under an earlier feature name under the name the feature has now", async () => {
    const insert = getDb().prepare(
      `INSERT INTO ai_audit_log (id, school_id, actor_id, actor_role, feature, provider, model, status, summary, flags_json, created_at)
       VALUES (?, 'sch_maple', ?, 'teacher', ?, 'demo', 'demo-offline-v1', 'ok', 'A draft', '[]', ?)`,
    );
    const now = new Date().toISOString();
    insert.run("aud_earlier_1", ACCOUNTS.teacher.id, "cn_essay_feedback", now);
    insert.run("aud_earlier_2", ACCOUNTS.teacher.id, "cn_pipia", now);
    insert.run("aud_earlier_3", ACCOUNTS.teacher.id, "cn_coach_poetry", now);

    const all = await readJson<{ audit: { feature: string }[] }>(await policy(apiRequest("/api/leader/policy", { user: ACCOUNTS.leader })));
    const features = all.audit.map((row) => row.feature);
    expect(features).toContain("essay_feedback");
    expect(features).toContain("privacy_impact_assessment");
    expect(features).toContain("coach_poetry");
    expect(features.some((feature) => feature.startsWith("cn_"))).toBe(false);

    // The filter a leader uses finds the whole history of a feature, whichever name it was written with.
    for (const feature of ["essay_feedback", "privacy_impact_assessment", "coach_poetry"]) {
      const filtered = await readJson<{ audit: { feature: string }[] }>(
        await policy(apiRequest(`/api/leader/policy?feature=${feature}`, { user: ACCOUNTS.leader })),
      );
      expect(filtered.audit.map((row) => row.feature)).toEqual([feature]);
    }
  });
});

describe("announcements", () => {
  it("drafts with AI, then publishes to the chosen audience with translations", async () => {
    const draft = await draftAnnouncement(
      apiRequest("/api/leader/ai/announcement", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { topic: "Sports day", details: "Sports day is on Friday. Bring water and a hat.", audience: "all" },
      }),
    );
    expect(draft.status).toBe(200);
    const draftBody = await readJson<{ data: { title: string; body: string } }>(draft);
    expect(draftBody.data.title).toBe("Sports day");
    expect(draftBody.data.body).toContain("Bring water");

    const published = await publish(
      apiRequest("/api/leader/announcements", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: {
          audience: "all",
          title: draftBody.data.title,
          body: draftBody.data.body,
          aiAssisted: true,
          translations: { es: { title: "Día deportivo", body: "El viernes es el día deportivo. Traiga agua y gorra." } },
        },
      }),
    );
    expect(published.status).toBe(201);

    const student = await studentOverview(apiRequest("/api/student/overview", { user: ACCOUNTS.student }));
    const body = await readJson<{ announcements: { title: string; translations: Record<string, unknown> }[] }>(student);
    expect(body.announcements[0].title).toBe("Sports day");
    expect(body.announcements[0].translations).toHaveProperty("es");
  });

  it("validates the input and the role", async () => {
    const noTitle = await publish(
      apiRequest("/api/leader/announcements", { method: "POST", user: ACCOUNTS.leader, body: { audience: "all", title: "", body: "x" } }),
    );
    expect(noTitle.status).toBe(400);
    const badAudience = await publish(
      apiRequest("/api/leader/announcements", { method: "POST", user: ACCOUNTS.leader, body: { audience: "everyone", title: "x", body: "y" } }),
    );
    expect(badAudience.status).toBe(400);
    const byTeacher = await publish(
      apiRequest("/api/leader/announcements", { method: "POST", user: ACCOUNTS.teacher, body: { audience: "all", title: "x", body: "y" } }),
    );
    expect(byTeacher.status).toBe(403);
  });
});
