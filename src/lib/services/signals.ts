import { getDb } from "@/lib/db/connection";
import { summarizeAttendance, type AttendanceRecord, type AttendanceSummary } from "@/lib/domain/attendance";
import { assessRisk, type RiskAssessment } from "@/lib/domain/early-warning";
import { averagePct, completionRate, percentOf, scoreTrend } from "@/lib/domain/grades";
import { todayISO } from "@/lib/domain/dates";
import type { AttendanceStatus } from "@/lib/types";

export interface StudentSignals {
  studentId: string;
  name: string;
  gradeLevel: number | null;
  attendance: AttendanceSummary;
  /** Work that was already due. */
  assigned: number;
  /** Of that work, how much was turned in. */
  submitted: number;
  completionRate: number;
  averagePct: number | null;
  scoreTrend: "improving" | "steady" | "declining";
  behaviorIncidents: number;
  risk: RiskAssessment;
}

interface StudentRow {
  id: string;
  school_id: string;
  name: string;
  grade_level: number | null;
}

function buildSignals(student: StudentRow): StudentSignals {
  const db = getDb();
  const attendanceRows = db
    .prepare("SELECT date, status FROM attendance WHERE student_id = ?")
    .all(student.id) as unknown as { date: string; status: AttendanceStatus }[];
  const attendance = summarizeAttendance(attendanceRows as AttendanceRecord[]);

  const work = db
    .prepare(
      `SELECT a.due_date, s.status, s.score, s.max_score, s.submitted_at
       FROM submissions s JOIN assignments a ON a.id = s.assignment_id
       WHERE s.student_id = ? AND a.status = 'published'`,
    )
    .all(student.id) as unknown as {
    due_date: string;
    status: string;
    score: number | null;
    max_score: number | null;
    submitted_at: string | null;
  }[];

  // Completion is measured on work that was already due. Work with a future
  // due date is not "missing", so it must not count against a student.
  const today = todayISO();
  const due = work.filter((item) => item.due_date < today);
  const assigned = due.length;
  const submitted = due.filter((item) => item.status !== "assigned").length;
  const graded = work
    .filter((item) => item.score !== null && item.max_score !== null)
    .map((item) => ({ score: item.score as number, maxScore: item.max_score as number }));
  const average = averagePct(graded);
  const trend = scoreTrend(
    work
      .filter((item) => item.score !== null && item.max_score !== null)
      .map((item) => ({
        date: item.submitted_at?.slice(0, 10) ?? item.due_date,
        pct: percentOf(item.score, item.max_score) ?? 0,
      })),
  );

  const incidents = db
    .prepare("SELECT COUNT(*) AS n FROM behavior_incidents WHERE student_id = ?")
    .get(student.id) as { n: number };

  const completion = completionRate(assigned, submitted);
  const risk = assessRisk({
    attendance,
    completionRate: completion,
    averagePct: average,
    scoreTrend: trend,
    behaviorIncidents: incidents.n,
  });

  return {
    studentId: student.id,
    name: student.name,
    gradeLevel: student.grade_level,
    attendance,
    assigned,
    submitted,
    completionRate: completion,
    averagePct: average,
    scoreTrend: trend,
    behaviorIncidents: incidents.n,
    risk,
  };
}

export function getStudentSignals(studentId: string): StudentSignals | null {
  const student = getDb()
    .prepare("SELECT id, school_id, name, grade_level FROM users WHERE id = ? AND role = 'student'")
    .get(studentId) as StudentRow | undefined;
  return student ? buildSignals(student) : null;
}

export function getSchoolSignals(schoolId: string): StudentSignals[] {
  const students = getDb()
    .prepare(
      "SELECT id, school_id, name, grade_level FROM users WHERE school_id = ? AND role = 'student' ORDER BY grade_level, name",
    )
    .all(schoolId) as unknown as StudentRow[];
  return students.map(buildSignals);
}

export function getClassSignals(classId: string): StudentSignals[] {
  const students = getDb()
    .prepare(
      `SELECT u.id, u.school_id, u.name, u.grade_level
       FROM users u JOIN enrollments e ON e.student_id = u.id
       WHERE e.class_id = ? ORDER BY u.name`,
    )
    .all(classId) as unknown as StudentRow[];
  return students.map(buildSignals);
}
