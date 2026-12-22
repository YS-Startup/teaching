import { describe, expect, it } from "vitest";
import { getDb } from "@/lib/db/connection";
import {
  alertSummary,
  assignmentStats,
  auditSummary,
  consentSummary,
  listTeacherAssignments,
  listTeacherStudents,
  ownAssignment,
  ownChild,
  ownClass,
  ownStudent,
  questionInput,
  schoolUsage,
} from "@/lib/services/ai";
import { findUserById } from "@/lib/auth/user";
import { schoolScrubber } from "@/lib/services/ai/names";
import { getSchool, updatePolicy } from "@/lib/services/school";
import { useTestDb } from "../helpers";
import type { User } from "@/lib/types";

useTestDb();

const teacher = () => findUserById("tch_rivera") as User;

describe("the facts a tool is given", () => {
  it("gives a question tool the question, the wrong answers and the class's subject and stage", () => {
    const cls = ownClass(teacher(), "cls_g5math");
    const input = questionInput(cls, { question: "1/2 + 1/4 = ?", wrongAnswers: "2/6", notes: "多数学生直接相加。" });
    expect(input).toEqual({
      question: "1/2 + 1/4 = ?",
      wrongAnswers: "2/6",
      subject: "Math",
      subjectZh: "数学",
      gradeLevel: 5,
      stage: "小学",
      notes: "多数学生直接相加。",
    });
    expect(() => questionInput(cls, { question: "1/2", notes: "" })).toThrow(/至少 4 个字/);
  });

  it("turns away a class and an assignment of another teacher", () => {
    expect(() => ownClass(teacher(), "cls_g7math")).toThrow(/没有找到/);
    expect(() => ownAssignment(teacher(), "asg_main_idea")).toThrow(/没有找到/);
  });

  it("works out what an assignment shows about a class, with no name in it", () => {
    const stats = assignmentStats(ownAssignment(teacher(), "asg_frac_equiv"));
    expect(stats.assigned).toBeGreaterThan(0);
    expect(stats.submitted).toBeGreaterThan(0);
    expect(stats.submitted).toBeLessThanOrEqual(stats.assigned);
    expect(stats.averagePct).not.toBeNull();
    expect(stats.medianPct).not.toBeNull();
    expect(stats.passRate).toBeGreaterThanOrEqual(0);
    expect(stats.passRate).toBeLessThanOrEqual(1);
    expect(stats.excellenceRate).toBeLessThanOrEqual(stats.passRate as number);
    expect(stats.questions).toHaveLength(3);
    for (const question of stats.questions) {
      expect(question.prompt.length).toBeGreaterThan(0);
      expect(question.correctRate === null || (question.correctRate >= 0 && question.correctRate <= 1)).toBe(true);
      // The seeded class is small, so no discrimination index is claimed.
      expect(question.discrimination).toBeNull();
      expect(question.commonWrong.length).toBeLessThanOrEqual(2);
    }
    expect(JSON.stringify(stats)).not.toContain("Maya Lin");
  });

  it("lists the teacher's classes' assignments and students as plain objects", () => {
    const assignments = listTeacherAssignments("tch_rivera");
    const students = listTeacherStudents("tch_rivera");
    expect(assignments.length).toBeGreaterThan(0);
    expect(students.length).toBeGreaterThan(0);
    for (const row of [...assignments, ...students]) {
      expect(Object.getPrototypeOf(row)).toBe(Object.prototype);
    }
    // Only the teacher's own classes.
    const classIds = new Set(
      (getDb().prepare("SELECT id FROM classes WHERE teacher_id = ?").all("tch_rivera") as unknown as { id: string }[]).map(
        (row) => row.id,
      ),
    );
    expect(assignments.every((row) => classIds.has(row.classId))).toBe(true);
    expect(students.every((row) => classIds.has(row.classId))).toBe(true);
  });
});

describe("the school-wide counts a leader's draft is given", () => {
  const since = "2000-01-01T00:00:00.000Z";

  it("counts study-partner use by grade, with no session or student in it", () => {
    const usage = schoolUsage("sch_maple", since);
    expect(usage.sessions).toBeGreaterThan(0);
    expect(usage.students).toBeGreaterThan(0);
    expect(usage.minutes).toBeGreaterThanOrEqual(0);
    expect(usage.byGrade.length).toBeGreaterThan(0);
    expect(usage.byGrade.reduce((sum, row) => sum + row.sessions, 0)).toBe(usage.sessions);
    expect(JSON.stringify(usage)).not.toContain("Maya");
  });

  it("counts audit rows by feature and status, with no actor in it", () => {
    getDb()
      .prepare(
        `INSERT INTO ai_audit_log (id, school_id, actor_id, actor_role, feature, provider, model, status, summary, flags_json, created_at)
         VALUES ('aud_test', 'sch_maple', 'tch_rivera', 'teacher', 'privacy_notice', 'demo', 'demo-offline-v1', 'ok', 'x', '[]', ?)`,
      )
      .run(new Date().toISOString());
    const audit = auditSummary("sch_maple", since);
    expect(audit.total).toBeGreaterThan(0);
    expect(audit.ok + audit.fallback).toBeLessThanOrEqual(audit.total);
    expect(audit.byFeature).toContainEqual({ feature: "privacy_notice", count: 1 });
    expect(JSON.stringify(audit)).not.toContain("tch_rivera");
  });

  it("counts alerts and consents without an excerpt or a name", () => {
    const alerts = alertSummary("sch_maple", since);
    expect(alerts.total).toBe(alerts.high + alerts.low);
    expect(alerts.open).toBeLessThanOrEqual(alerts.total);
    expect(alerts.byCategory.reduce((sum, row) => sum + row.count, 0)).toBe(alerts.total);

    const consent = consentSummary("sch_maple");
    expect(consent.students).toBe(24);
    expect(consent.granted + consent.revoked + consent.none).toBe(consent.students);
    expect(consent.none).toBeGreaterThan(0);
  });
});

describe("a student whose name is written without a space", () => {
  it("is known by the given name only, in what a service gathers and what the scrubber keeps", () => {
    const parent = findUserById("par_jordan") as User;
    getDb().prepare("UPDATE users SET name = ? WHERE id = ?").run("张小明", "stu_maya");

    const student = ownStudent(teacher(), "cls_g5math", "stu_maya");
    expect(student.firstName).toBe("小明");
    const child = ownChild(parent, "stu_maya");
    expect(child.firstName).toBe("小明");
    expect(JSON.stringify({ student, child })).not.toContain("张小明");

    expect(schoolScrubber("sch_maple", "stu_maya")("张小明今天没来。")).toBe("小明今天没来。");
    expect(schoolScrubber("sch_maple")("张小明今天没来。")).toBe("[name]今天没来。");

    getDb().prepare("UPDATE users SET name = ? WHERE id = ?").run("欧阳修远", "stu_maya");
    expect(ownStudent(teacher(), "cls_g5math", "stu_maya").firstName).toBe("修远");
  });
});

describe("the school system a school runs on", () => {
  it("is the one named in its policy, and a policy cannot name one that is not shipped", () => {
    expect(getSchool("sch_maple").policy.system).toBe("cn-k12");
    expect(() => updatePolicy("sch_maple", { system: "nope" })).toThrow(/Unknown school system/);
    expect(() => updatePolicy("sch_maple", { system: "toString" })).toThrow(/Unknown school system/);
    expect(updatePolicy("sch_maple", { system: "cn-k12" }).system).toBe("cn-k12");
  });

  it("gives a class the stages, subjects and competencies of that system", () => {
    const cls = ownClass(teacher(), "cls_g5math");
    expect(cls.stageName).toBe("小学");
    expect(cls.subjectZh).toBe("数学");
    expect(cls.competencies).toContain("数感");
  });
});
