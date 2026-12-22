import { getDb } from "@/lib/db/connection";
import { currentFeatureName } from "@/lib/ai/directory";
import { redactPii } from "@/lib/ai/safety";
import { firstNameOf } from "@/lib/domain/names";
import { getSystem, type SchoolSystem, type Stage } from "@/lib/domain/systems";
import { addDays, todayInZone } from "@/lib/domain/dates";
import { gradeAnswer } from "@/lib/domain/grades";
import type { Question, RubricCriterion, User } from "@/lib/types";
import { getSchool } from "../../school";
import { AiFeatureError } from "../core";
import { schoolScrubber } from "../names";

/** The school system the school runs on. */
export function systemOf(schoolId: string): SchoolSystem {
  return getSystem(getSchool(schoolId).policy.system);
}

/**
 * What the tools of the hundred share at the service layer: the checks on who may
 * ask, and the smallest set of facts each kind of feature is given. Nothing
 * here decides anything: it gathers what a person can already see and hands
 * it to the feature.
 *
 * The rules are the ones every AI service follows. A class, an assignment or
 * a student of another teacher is reported as `not_found`, so nothing about
 * it leaks. No full name, email address, date of birth or address is ever
 * gathered for a provider; a first name only where a draft speaks to or
 * about that person.
 */

const DAY_MS = 86_400_000;
const PERIOD_DAYS = 30;

/** How long a piece of text from a request may be, by what it is. */
export const LIMITS = { topic: 200, notes: 1000, text: 6000, short: 400 } as const;

export function requireTeacher(user: User, what: string): void {
  if (user.role !== "teacher") throw new AiFeatureError("forbidden", `只有教师可以${what}。`);
}

export function requireLeader(user: User, what: string): void {
  if (user.role !== "leader") throw new AiFeatureError("forbidden", `只有学校管理者可以${what}。`);
}

export function requireParent(user: User): void {
  if (user.role !== "parent") throw new AiFeatureError("forbidden", "只有家长或监护人可以使用这项功能。");
}

export function firstName(name: string): string {
  return firstNameOf(name);
}

/* ------------------------------------------------------------------ class */

export interface ToolClass {
  id: string;
  name: string;
  /** The subject as the school stores it. */
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: Stage;
  /** The stage's name in the system's language. */
  stageName: string;
  /** The subject's core competencies, worked out by rule. Empty when the subject is not in the table. */
  competencies: string[];
}

/** The teacher's own class, or a 404 that says nothing about other classes. */
export function ownClass(teacher: User, classId: string): ToolClass {
  const row = getDb()
    .prepare("SELECT id, name, subject, grade_level FROM classes WHERE id = ? AND teacher_id = ?")
    .get(classId, teacher.id) as { id: string; name: string; subject: string; grade_level: number } | undefined;
  if (!row) throw new AiFeatureError("not_found", "没有找到这个班级。");
  const system = systemOf(teacher.schoolId);
  const stage = system.stageOf(row.grade_level);
  return {
    id: row.id,
    name: row.name,
    subject: row.subject,
    subjectZh: system.subjectName(row.subject),
    gradeLevel: row.grade_level,
    stage,
    stageName: system.stageName(stage),
    competencies: system.competencies(row.subject, stage),
  };
}

/**
 * Text a person typed, with personal details taken out: the safety module's
 * patterns first, then the names of everyone in the school. Line breaks are
 * kept. A pasted essay can be headed with a student's name, and §4 of
 * docs/10-one-hundred-ai-features.md says no full name is sent.
 */
function scrubbed(text: string, classId: string): string {
  const row = getDb().prepare("SELECT school_id FROM classes WHERE id = ?").get(classId) as
    | { school_id: string }
    | undefined;
  if (!row) return text;
  return schoolScrubber(row.school_id)(redactPii(text).text);
}

/** What every topic tool is given: the topic, the class's subject and stage, and the notes, capped. */
export interface ToolTopic {
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  /** The stage's name in the system's language, for a draft to say. */
  stage: string;
  /** The stage itself, for a tool to work from. A tool never reads the stage out of its name. */
  stageId: Stage;
  competencies: string[];
  notes: string;
}

export function topicInput(cls: ToolClass, input: { topic: string; notes: string }): ToolTopic {
  const topic = input.topic.trim();
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的主题。");
  return {
    topic,
    subject: cls.subject,
    subjectZh: cls.subjectZh,
    gradeLevel: cls.gradeLevel,
    stage: cls.stageName,
    stageId: cls.stage,
    competencies: cls.competencies,
    notes: scrubbed(input.notes.trim().slice(0, LIMITS.notes), cls.id),
  };
}

/** What every text tool is given: the text the teacher pasted, the class's subject and stage, and the notes. */
export interface ToolText {
  text: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  notes: string;
}

export function textInput(cls: ToolClass, input: { text: string; notes: string }): ToolText {
  const text = input.text.trim();
  if (text.length < 4) throw new AiFeatureError("invalid", "请粘贴至少 4 个字的文本。");
  return {
    text: scrubbed(text, cls.id).slice(0, LIMITS.text),
    subject: cls.subject,
    subjectZh: cls.subjectZh,
    gradeLevel: cls.gradeLevel,
    stage: cls.stageName,
    notes: scrubbed(input.notes.trim().slice(0, LIMITS.notes), cls.id),
  };
}

/** What every question tool is given: the question the teacher typed, the wrong answers seen, and the class's subject and stage. */
export interface ToolQuestion {
  question: string;
  /** The wrong answers the teacher has seen, in their words. May be empty. */
  wrongAnswers: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  notes: string;
}

export function questionInput(
  cls: ToolClass,
  input: { question: string; wrongAnswers?: string; notes: string },
): ToolQuestion {
  const question = input.question.trim();
  if (question.length < 4) throw new AiFeatureError("invalid", "请粘贴至少 4 个字的题目。");
  return {
    question: scrubbed(question, cls.id).slice(0, LIMITS.text),
    wrongAnswers: scrubbed((input.wrongAnswers ?? "").trim().slice(0, LIMITS.notes), cls.id),
    subject: cls.subject,
    subjectZh: cls.subjectZh,
    gradeLevel: cls.gradeLevel,
    stage: cls.stageName,
    notes: scrubbed(input.notes.trim().slice(0, LIMITS.notes), cls.id),
  };
}

/* ------------------------------------------------------------- assignment */

export interface ToolAssignment {
  id: string;
  classId: string;
  title: string;
  description: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: Stage;
  stageName: string;
  dueDate: string;
  questions: Question[];
  rubric: RubricCriterion[];
}

/** An assignment of one of the teacher's own classes, or a 404 that says nothing about other classes. */
export function ownAssignment(teacher: User, assignmentId: string): ToolAssignment {
  const row = getDb()
    .prepare(
      `SELECT a.id, a.class_id, a.title, a.description, a.subject, a.due_date, a.questions_json, a.rubric_json, c.grade_level
       FROM assignments a JOIN classes c ON c.id = a.class_id
       WHERE a.id = ? AND c.teacher_id = ?`,
    )
    .get(assignmentId, teacher.id) as
    | {
        id: string;
        class_id: string;
        title: string;
        description: string;
        subject: string;
        due_date: string;
        questions_json: string;
        rubric_json: string;
        grade_level: number;
      }
    | undefined;
  if (!row) throw new AiFeatureError("not_found", "没有找到这份作业。");
  const system = systemOf(teacher.schoolId);
  const stage = system.stageOf(row.grade_level);
  return {
    id: row.id,
    classId: row.class_id,
    title: row.title,
    description: row.description,
    subject: row.subject,
    subjectZh: system.subjectName(row.subject),
    gradeLevel: row.grade_level,
    stage,
    stageName: system.stageName(stage),
    dueDate: row.due_date,
    questions: JSON.parse(row.questions_json) as Question[],
    rubric: JSON.parse(row.rubric_json) as RubricCriterion[],
  };
}

/* ---------------------------------------------------------------- student */

export interface ToolStudent {
  id: string;
  firstName: string;
  gradeLevel: number;
  stage: string;
  className: string;
  subjectZh: string;
  /** Counts over the last 30 days. */
  attendance: { days: number; present: number; absent: number; late: number; excused: number };
  /** Work set in this teacher's classes: due in the last 30 days, and due in the next 30. */
  work: { turnedIn: number; missing: number; dueSoon: number };
  /** Up to three approved feedback comments the teacher has already released. */
  feedback: string[];
  studyPartnerMinutes: number;
}

function clip(text: string, max: number): string {
  return text.replace(/\s+/g, " ").trim().slice(0, max);
}

/**
 * A student of one of the teacher's own classes. No risk level, behaviour
 * incident or score is gathered: a draft about a student describes what they
 * did, not a judgement the data does not support.
 */
export function ownStudent(teacher: User, classId: string, studentId: string): ToolStudent {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.grade_level, c.name AS class_name, c.subject
       FROM users u JOIN enrollments e ON e.student_id = u.id JOIN classes c ON c.id = e.class_id
       WHERE u.id = ? AND c.id = ? AND c.teacher_id = ? AND u.role = 'student'`,
    )
    .get(studentId, classId, teacher.id) as
    | { id: string; name: string; grade_level: number | null; class_name: string; subject: string }
    | undefined;
  if (!row) throw new AiFeatureError("not_found", "没有找到这名学生。");

  const today = todayInZone(getSchool(teacher.schoolId).timezone);
  const from = addDays(today, -PERIOD_DAYS);
  const attendance = db
    .prepare("SELECT status FROM attendance WHERE student_id = ? AND date >= ? AND date <= ?")
    .all(studentId, from, today) as unknown as { status: string }[];
  // The counts cover the 30 days up to today, and what is due in the next 30.
  const to = addDays(today, PERIOD_DAYS);
  const work = db
    .prepare(
      `SELECT s.status, a.due_date FROM submissions s JOIN assignments a ON a.id = s.assignment_id
       JOIN classes c ON c.id = a.class_id
       WHERE s.student_id = ? AND c.teacher_id = ? AND a.status = 'published' AND a.due_date >= ? AND a.due_date <= ?`,
    )
    .all(studentId, teacher.id, from, to) as unknown as { status: string; due_date: string }[];
  const feedback = db
    .prepare(
      `SELECT s.feedback FROM submissions s JOIN assignments a ON a.id = s.assignment_id JOIN classes c ON c.id = a.class_id
       WHERE s.student_id = ? AND c.teacher_id = ? AND s.feedback_status = 'approved' AND s.feedback IS NOT NULL
       ORDER BY s.graded_at DESC, s.id LIMIT 3`,
    )
    .all(studentId, teacher.id) as unknown as { feedback: string }[];
  const tutor = db
    .prepare(
      `SELECT COALESCE(SUM(ts.duration_seconds), 0) AS seconds
       FROM tutor_sessions ts JOIN tutor_spaces sp ON sp.id = ts.space_id JOIN classes c ON c.id = sp.class_id
       WHERE ts.student_id = ? AND c.teacher_id = ?`,
    )
    .get(studentId, teacher.id) as { seconds: number };

  const system = systemOf(teacher.schoolId);
  const gradeLevel = row.grade_level ?? 0;
  return {
    id: row.id,
    firstName: firstName(row.name),
    gradeLevel,
    stage: system.stageName(system.stageOf(Math.max(1, gradeLevel))),
    className: row.class_name,
    subjectZh: system.subjectName(row.subject),
    attendance: {
      days: attendance.length,
      present: attendance.filter((entry) => entry.status === "present").length,
      absent: attendance.filter((entry) => entry.status === "absent").length,
      late: attendance.filter((entry) => entry.status === "late").length,
      excused: attendance.filter((entry) => entry.status === "excused").length,
    },
    work: {
      turnedIn: work.filter((entry) => entry.status !== "assigned").length,
      missing: work.filter((entry) => entry.status === "assigned" && entry.due_date < today).length,
      dueSoon: work.filter((entry) => entry.status === "assigned" && entry.due_date >= today).length,
    },
    feedback: feedback.map((entry) => clip(entry.feedback, LIMITS.short)).filter(Boolean),
    studyPartnerMinutes: Math.round(tutor.seconds / 60),
  };
}

/* ------------------------------------------------------------------ child */

export interface ToolChild {
  id: string;
  firstName: string;
  gradeLevel: number;
  stage: string;
  /** The Double Reduction limit for the grade in minutes, or null where none is set. */
  capMinutes: number | null;
  /** Titles of the work the child has due, soonest first. */
  work: string[];
  /** Approved teacher feedback the family can already see. */
  feedback: string[];
}

/** A child linked to the parent, with only what the family can already see on the child's page. */
export function ownChild(parent: User, studentId: string): ToolChild {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.grade_level FROM users u JOIN guardian_links g ON g.student_id = u.id
       WHERE u.id = ? AND g.parent_id = ? AND u.role = 'student'`,
    )
    .get(studentId, parent.id) as { id: string; name: string; grade_level: number | null } | undefined;
  if (!row) throw new AiFeatureError("not_found", "没有找到这个孩子。");
  const work = db
    .prepare(
      `SELECT a.title, a.due_date FROM submissions s JOIN assignments a ON a.id = s.assignment_id
       WHERE s.student_id = ? AND s.status = 'assigned' AND a.status = 'published' ORDER BY a.due_date LIMIT 5`,
    )
    .all(studentId) as unknown as { title: string; due_date: string }[];
  const feedback = db
    .prepare(
      `SELECT s.feedback FROM submissions s JOIN assignments a ON a.id = s.assignment_id
       WHERE s.student_id = ? AND s.feedback_status = 'approved' AND s.feedback IS NOT NULL
       ORDER BY s.graded_at DESC, s.id LIMIT 2`,
    )
    .all(studentId) as unknown as { feedback: string }[];

  const system = systemOf(parent.schoolId);
  const gradeLevel = row.grade_level ?? 0;
  return {
    id: row.id,
    firstName: firstName(row.name),
    gradeLevel,
    stage: system.stageName(system.stageOf(Math.max(1, gradeLevel))),
    capMinutes: system.homeworkCapMinutes(gradeLevel),
    work: work.map((entry) => clip(entry.title, 120)),
    feedback: feedback.map((entry) => clip(entry.feedback, LIMITS.short)).filter(Boolean),
  };
}

/* ----------------------------------------------------------------- school */

export interface ToolSchool {
  name: string;
  /** The school's contact for safeguarding and data protection questions; may be empty. */
  contact: string;
  retentionDays: number;
  aiEnabled: boolean;
  tutorGrades: number[];
  approvedStatement: string;
  /** True when the school has students in a grade whose students are under 14. */
  hasUnder14: boolean;
  /** Days the figures in this object cover. */
  periodDays: number;
  /** ISO time the 30-day window starts at. */
  since: string;
}

/** The school's own settings and two counts, for a leader's draft. */
export function schoolFacts(actor: User): ToolSchool {
  const school = getSchool(actor.schoolId);
  const under14 = getDb()
    .prepare("SELECT COUNT(*) AS n FROM users WHERE school_id = ? AND role = 'student' AND grade_level <= 8")
    .get(actor.schoolId) as { n: number };
  return {
    name: school.name,
    contact: `${school.policy.safeguardingLeadName} <${school.policy.safeguardingLeadEmail}>`.trim(),
    retentionDays: school.policy.retentionDays,
    aiEnabled: school.policy.aiEnabled,
    tutorGrades: school.policy.tutorEnabledGrades,
    approvedStatement: school.policy.approvedStatement.slice(0, 1000),
    hasUnder14: under14.n > 0,
    periodDays: PERIOD_DAYS,
    since: new Date(Date.now() - PERIOD_DAYS * DAY_MS).toISOString(),
  };
}

/** The kinds of personal information the platform holds about students, and what each is used for. */
export const STUDENT_DATA_TYPES: { data: string; purpose: string }[] = [
  { data: "学生姓名、邮箱和年级", purpose: "身份识别和班级管理" },
  { data: "作业、提交内容和成绩", purpose: "布置、提交和批改作业" },
  { data: "出勤记录", purpose: "出勤记录和家校联系" },
  { data: "学习伙伴对话记录", purpose: "AI 学习伙伴的个别化辅导" },
  { data: "家长或监护人的姓名和联系方式", purpose: "家校沟通" },
];

/* ----------------------------------------------------- lists for a studio */

/**
 * Every assignment of the teacher's classes, for the studio's picker. Only
 * what the picker shows: the title, the class it belongs to and whether it
 * is published.
 */
export function listTeacherAssignments(teacherId: string): { id: string; classId: string; title: string; status: string }[] {
  const rows = getDb()
    .prepare(
      `SELECT a.id, a.class_id AS classId, a.title, a.status FROM assignments a JOIN classes c ON c.id = a.class_id
       WHERE c.teacher_id = ? ORDER BY a.due_date DESC, a.title`,
    )
    .all(teacherId) as unknown as { id: string; classId: string; title: string; status: string }[];
  // Database rows have no prototype, and a page cannot pass one to a client component: copy each into a plain object.
  return rows.map((row) => ({ id: row.id, classId: row.classId, title: row.title, status: row.status }));
}

/** Every student of the teacher's classes, for the studio's picker. */
export function listTeacherStudents(teacherId: string): { id: string; classId: string; name: string }[] {
  const rows = getDb()
    .prepare(
      `SELECT u.id, e.class_id AS classId, u.name FROM users u JOIN enrollments e ON e.student_id = u.id
       JOIN classes c ON c.id = e.class_id WHERE c.teacher_id = ? ORDER BY c.name, u.name`,
    )
    .all(teacherId) as unknown as { id: string; classId: string; name: string }[];
  return rows.map((row) => ({ id: row.id, classId: row.classId, name: row.name }));
}

/* --------------------------------------------------------- assignment stats */

/** The share of the marks a student must reach to pass, and to count as excellent. */
export const PASS_PCT = 0.6;
export const EXCELLENCE_PCT = 0.85;
/** Below this many turned-in answers, a discrimination index says nothing. */
const MIN_FOR_DISCRIMINATION = 10;

export interface ToolQuestionStat {
  id: string;
  prompt: string;
  type: string;
  points: number;
  /** Share of the turned-in answers a rule could mark that were right; null when none could be marked. */
  correctRate: number | null;
  /** For multiple choice: the two wrong options chosen most often. */
  commonWrong: { answer: string; count: number }[];
  /** How far the top 27% of the class is above the bottom 27% on this question; null when the class is too small. */
  discrimination: number | null;
}

export interface ToolAssignmentStats {
  assigned: number;
  submitted: number;
  /** Over the points a rule could score, for the work that was turned in. Null when nothing could be scored. */
  averagePct: number | null;
  medianPct: number | null;
  /** Share of students at or above the pass line. */
  passRate: number | null;
  /** Share of students at or above the excellence line. */
  excellenceRate: number | null;
  questions: ToolQuestionStat[];
}

/**
 * What one assignment shows about a class, worked out by rule: how many
 * turned the work in, the average, median, pass and excellence rates over
 * the points a rule could score, and for each question how many got it
 * right, which wrong options they chose, and how well it tells the stronger
 * half of the class from the weaker. No student's name or answer leaves this
 * function.
 */
export function assignmentStats(assignment: ToolAssignment): ToolAssignmentStats {
  const rows = getDb()
    .prepare("SELECT answers_json, status FROM submissions WHERE assignment_id = ?")
    .all(assignment.id) as unknown as { answers_json: string; status: string }[];
  const answers = rows
    .filter((row) => row.status !== "assigned")
    .map((row) => JSON.parse(row.answers_json) as Record<string, string>);

  // Per student: the share of the points a rule could score, and which questions that rule marked right.
  const students = answers.map((answer) => {
    const marks = new Map<string, boolean>();
    let earned = 0;
    let possible = 0;
    for (const question of assignment.questions) {
      const correct = gradeAnswer(question, answer[question.id]);
      if (correct === null) continue;
      marks.set(question.id, correct);
      possible += question.points;
      if (correct) earned += question.points;
    }
    return { pct: possible > 0 ? earned / possible : null, marks };
  });

  const scored = students.map((student) => student.pct).filter((pct): pct is number => pct !== null);
  const sorted = [...scored].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const medianPct = sorted.length === 0 ? null : sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;

  // The top and bottom 27% by total, the groups a discrimination index compares.
  const byScore = students.filter((student) => student.pct !== null).sort((a, b) => (b.pct as number) - (a.pct as number));
  const groupSize = Math.floor(byScore.length * 0.27);
  const top = byScore.slice(0, groupSize);
  const bottom = byScore.slice(-groupSize);
  const rateIn = (group: typeof students, id: string): number | null => {
    const marked = group.filter((student) => student.marks.has(id));
    return marked.length === 0 ? null : marked.filter((student) => student.marks.get(id)).length / marked.length;
  };

  return {
    assigned: rows.length,
    submitted: answers.length,
    averagePct: scored.length === 0 ? null : scored.reduce((sum, pct) => sum + pct, 0) / scored.length,
    medianPct,
    passRate: scored.length === 0 ? null : scored.filter((pct) => pct >= PASS_PCT).length / scored.length,
    excellenceRate: scored.length === 0 ? null : scored.filter((pct) => pct >= EXCELLENCE_PCT).length / scored.length,
    questions: assignment.questions.map((question) => {
      const judged = students.filter((student) => student.marks.has(question.id));
      const wrongCounts = new Map<string, number>();
      if (question.type === "multiple_choice" && question.options) {
        for (const answer of answers) {
          const raw = answer[question.id];
          if (raw === undefined || gradeAnswer(question, raw) !== false) continue;
          const option = question.options[Number(raw)];
          if (option !== undefined) wrongCounts.set(option, (wrongCounts.get(option) ?? 0) + 1);
        }
      }
      const topRate = rateIn(top, question.id);
      const bottomRate = rateIn(bottom, question.id);
      return {
        id: question.id,
        prompt: question.prompt,
        type: question.type,
        points: question.points,
        correctRate: judged.length === 0 ? null : judged.filter((student) => student.marks.get(question.id)).length / judged.length,
        commonWrong: [...wrongCounts.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 2)
          .map(([answer, count]) => ({ answer, count })),
        discrimination:
          byScore.length >= MIN_FOR_DISCRIMINATION && topRate !== null && bottomRate !== null ? topRate - bottomRate : null,
      };
    }),
  };
}

/* ------------------------------------------------------ school-wide counts */

function whole(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
}

export interface ToolSchoolUsage {
  sessions: number;
  students: number;
  minutes: number;
  byGrade: { grade: number; sessions: number; students: number; minutes: number }[];
}

/** Study-partner use in the school's own spaces since a time. Counts only: no session, no student. */
export function schoolUsage(schoolId: string, since: string): ToolSchoolUsage {
  const db = getDb();
  const total = db
    .prepare(
      `SELECT COUNT(*) AS sessions, COUNT(DISTINCT s.student_id) AS students, COALESCE(SUM(s.duration_seconds), 0) AS seconds
       FROM tutor_sessions s JOIN users u ON u.id = s.student_id WHERE u.school_id = ? AND s.started_at >= ?`,
    )
    .get(schoolId, since) as { sessions: number; students: number; seconds: number };
  const rows = db
    .prepare(
      `SELECT u.grade_level AS grade, COUNT(*) AS sessions, COUNT(DISTINCT s.student_id) AS students,
              COALESCE(SUM(s.duration_seconds), 0) AS seconds
       FROM tutor_sessions s JOIN users u ON u.id = s.student_id
       WHERE u.school_id = ? AND s.started_at >= ? AND u.grade_level IS NOT NULL
       GROUP BY u.grade_level ORDER BY u.grade_level`,
    )
    .all(schoolId, since) as unknown as { grade: number; sessions: number; students: number; seconds: number }[];
  return {
    sessions: whole(total.sessions),
    students: whole(total.students),
    minutes: Math.round(whole(total.seconds) / 60),
    byGrade: rows.map((row) => ({
      grade: row.grade,
      sessions: whole(row.sessions),
      students: whole(row.students),
      minutes: Math.round(whole(row.seconds) / 60),
    })),
  };
}

export interface ToolAuditSummary {
  /** Every audit row in the period, including rows that record no model call. */
  total: number;
  /** Rows that record a model call: answered by the configured provider, or by the offline one. */
  calls: number;
  ok: number;
  fallback: number;
  /** Every feature a model call was made for, most used first. */
  byFeature: { feature: string; count: number }[];
}

/** What the AI audit log records for the school since a time. Counts only: no actor, no summary. */
export function auditSummary(schoolId: string, since: string): ToolAuditSummary {
  const rows = getDb()
    .prepare("SELECT feature, status, COUNT(*) AS n FROM ai_audit_log WHERE school_id = ? AND created_at >= ? GROUP BY feature, status")
    .all(schoolId, since) as unknown as { feature: string; status: string; n: number }[];
  const byFeature = new Map<string, number>();
  let total = 0;
  let ok = 0;
  let fallback = 0;
  for (const row of rows) {
    const n = whole(row.n);
    total += n;
    if (row.status === "ok") ok += n;
    if (row.status === "fallback") fallback += n;
    if (row.status === "ok" || row.status === "fallback") {
      const feature = currentFeatureName(row.feature);
      byFeature.set(feature, (byFeature.get(feature) ?? 0) + n);
    }
  }
  return {
    total,
    calls: ok + fallback,
    ok,
    fallback,
    byFeature: [...byFeature.entries()]
      .map(([feature, count]) => ({ feature, count }))
      .sort((a, b) => b.count - a.count || a.feature.localeCompare(b.feature)),
  };
}

export interface ToolAlertSummary {
  total: number;
  high: number;
  low: number;
  /** Alerts nobody has looked at yet. */
  open: number;
  /** Alerts that are not resolved: nobody has looked at them, or they are acknowledged and still open. */
  unresolved: number;
  byCategory: { category: string; count: number }[];
}

/** Safety alerts raised for the school since a time. Counts only: no excerpt, no student, no note. */
export function alertSummary(schoolId: string, since: string): ToolAlertSummary {
  const rows = getDb()
    .prepare("SELECT category, severity, status FROM safety_alerts WHERE school_id = ? AND created_at >= ?")
    .all(schoolId, since) as unknown as { category: string; severity: string; status: string }[];
  const byCategory = new Map<string, number>();
  for (const row of rows) byCategory.set(row.category, (byCategory.get(row.category) ?? 0) + 1);
  return {
    total: rows.length,
    high: rows.filter((row) => row.severity === "high").length,
    low: rows.filter((row) => row.severity === "low").length,
    open: rows.filter((row) => row.status === "open").length,
    unresolved: rows.filter((row) => row.status !== "resolved").length,
    byCategory: [...byCategory.entries()]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category)),
  };
}

export interface ToolConsentSummary {
  /** Students in the school. */
  students: number;
  /** Students whose guardian has granted consent for the study partner. */
  granted: number;
  revoked: number;
  /** Students with no consent record: a guardian has not answered. */
  none: number;
}

/** How many of the school's students have a guardian's answer on the study partner. Counts only. */
export function consentSummary(schoolId: string): ToolConsentSummary {
  const row = getDb()
    .prepare(
      `SELECT COUNT(*) AS students,
              SUM(CASE WHEN c.status = 'granted' THEN 1 ELSE 0 END) AS granted,
              SUM(CASE WHEN c.status = 'revoked' THEN 1 ELSE 0 END) AS revoked
       FROM users u LEFT JOIN consents c ON c.student_id = u.id AND c.scope = 'ai_tutor'
       WHERE u.school_id = ? AND u.role = 'student'`,
    )
    .get(schoolId) as { students: number; granted: number | null; revoked: number | null };
  const students = whole(row.students);
  const granted = whole(row.granted);
  const revoked = whole(row.revoked);
  return { students, granted, revoked, none: Math.max(0, students - granted - revoked) };
}
