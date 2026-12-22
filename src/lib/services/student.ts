import { getDb, newId, nowIso } from "@/lib/db/connection";
import { isIsoDate, addDays, todayISO } from "@/lib/domain/dates";
import {
  masteryBySubject,
  questionsForStudent,
  scoreSubmission,
  type SubjectMastery,
} from "@/lib/domain/grades";
import { getLiteracyProgress, LITERACY_LESSONS } from "@/lib/ai-literacy";
import { listAnnouncements, type AnnouncementView } from "./announcements";
import { getSchool } from "./school";
import { getConsent, listSpacesForStudent, type SpaceView } from "./tutor";
import {
  requiresConsent,
  AI_USE_NOTE_MAX,
  type FeedbackStatus,
  type Question,
  type SubmissionStatus,
  type User,
} from "@/lib/types";

export class StudentError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "StudentError";
  }
}

export interface StudentAssignmentView {
  id: string;
  title: string;
  description: string;
  subject: string;
  className: string;
  dueDate: string;
  status: SubmissionStatus;
  score: number | null;
  maxScore: number | null;
  feedbackStatus: FeedbackStatus;
  submittedAt: string | null;
  questionCount: number;
}

interface AssignmentJoin {
  id: string;
  title: string;
  description: string;
  subject: string;
  due_date: string;
  class_name: string;
  questions_json: string;
  status: SubmissionStatus | null;
  score: number | null;
  max_score: number | null;
  feedback_status: FeedbackStatus | null;
  submitted_at: string | null;
  ai_use_note: string | null;
  starter_level: number;
}

const ASSIGNMENT_SELECT = `
  SELECT a.id, a.title, a.description, a.subject, a.due_date, a.questions_json, a.starter_level, c.name AS class_name,
         s.status, s.score, s.max_score, s.feedback_status, s.submitted_at, s.ai_use_note
  FROM assignments a
  JOIN classes c ON c.id = a.class_id
  JOIN enrollments e ON e.class_id = a.class_id AND e.student_id = ?
  LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = ?
  WHERE a.status = 'published'`;

function mapAssignment(row: AssignmentJoin): StudentAssignmentView {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    subject: row.subject,
    className: row.class_name,
    dueDate: row.due_date,
    status: row.status ?? "assigned",
    score: row.score,
    maxScore: row.max_score,
    feedbackStatus: row.feedback_status ?? "none",
    submittedAt: row.submitted_at,
    questionCount: (JSON.parse(row.questions_json) as Question[]).length,
  };
}

export function listStudentAssignments(studentId: string): StudentAssignmentView[] {
  const rows = getDb()
    .prepare(`${ASSIGNMENT_SELECT} ORDER BY a.due_date, a.title`)
    .all(studentId, studentId) as unknown as AssignmentJoin[];
  return rows.map(mapAssignment);
}

export interface AssignmentDetail {
  id: string;
  title: string;
  description: string;
  subject: string;
  className: string;
  dueDate: string;
  /** How far coaching may go on this work: 0 off, 1 a guiding question, 2 the question and its own hint. */
  starterLevel: number;
  /** Without answers or explanations. */
  questions: Question[];
  submission: {
    status: SubmissionStatus;
    answers: Record<string, string>;
    score: number | null;
    maxScore: number | null;
    /** Only the teacher's approved feedback is ever returned here. */
    feedback: string | null;
    feedbackStatus: FeedbackStatus;
    submittedAt: string | null;
    /** The student's AI-use statement; only ever set when the work is turned in. */
    aiUseNote: string | null;
    breakdown: { questionId: string; correct: boolean | null }[] | null;
  };
}

export function getAssignmentForStudent(
  studentId: string,
  assignmentId: string,
): AssignmentDetail | null {
  const row = getDb()
    .prepare(`${ASSIGNMENT_SELECT} AND a.id = ?`)
    .get(studentId, studentId, assignmentId) as AssignmentJoin | undefined;
  if (!row) return null;
  const questions = JSON.parse(row.questions_json) as Question[];
  const answers = getDb()
    .prepare("SELECT answers_json FROM submissions WHERE assignment_id = ? AND student_id = ?")
    .get(assignmentId, studentId) as { answers_json: string } | undefined;
  const parsedAnswers = answers ? (JSON.parse(answers.answers_json) as Record<string, string>) : {};
  const status = row.status ?? "assigned";
  const submitted = status !== "assigned";

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    subject: row.subject,
    className: row.class_name,
    dueDate: row.due_date,
    starterLevel: row.starter_level,
    questions: submitted ? questions : questionsForStudent(questions),
    submission: {
      status,
      answers: parsedAnswers,
      score: row.score,
      maxScore: row.max_score ?? questions.reduce((sum, question) => sum + question.points, 0),
      feedback: row.feedback_status === "approved" ? getApprovedFeedback(assignmentId, studentId) : null,
      feedbackStatus: row.feedback_status ?? "none",
      submittedAt: row.submitted_at,
      aiUseNote: submitted ? row.ai_use_note : null,
      breakdown: submitted
        ? scoreSubmission(questions, parsedAnswers).breakdown.map((item) => ({
            questionId: item.questionId,
            correct: item.correct,
          }))
        : null,
    },
  };
}

function getApprovedFeedback(assignmentId: string, studentId: string): string | null {
  const row = getDb()
    .prepare(
      "SELECT feedback FROM submissions WHERE assignment_id = ? AND student_id = ? AND feedback_status = 'approved'",
    )
    .get(assignmentId, studentId) as { feedback: string | null } | undefined;
  return row?.feedback ?? null;
}

export interface SubmitResult {
  status: SubmissionStatus;
  score: number;
  maxScore: number;
  /** True when a short answer needs the teacher's judgement. */
  needsReview: boolean;
}

export function submitAssignment(
  student: User,
  assignmentId: string,
  answers: Record<string, string>,
  aiUseNote?: string,
): SubmitResult {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT a.questions_json, s.id AS submission_id, s.status
       FROM assignments a
       JOIN enrollments e ON e.class_id = a.class_id AND e.student_id = ?
       LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = ?
       WHERE a.id = ? AND a.status = 'published'`,
    )
    .get(student.id, student.id, assignmentId) as
    | { questions_json: string; submission_id: string | null; status: SubmissionStatus | null }
    | undefined;
  if (!row) throw new StudentError("not_found", "Assignment not found.");
  if (row.status && row.status !== "assigned") {
    throw new StudentError("already_submitted", "This assignment has already been submitted.");
  }

  const questions = JSON.parse(row.questions_json) as Question[];
  const clean: Record<string, string> = {};
  for (const question of questions) {
    const value = answers[question.id];
    if (typeof value !== "string") continue;
    if (question.type === "multiple_choice") {
      const index = Number(value);
      if (Number.isInteger(index) && index >= 0 && index < (question.options?.length ?? 0)) {
        clean[question.id] = String(index);
      }
    } else if (value.trim()) {
      clean[question.id] = value.trim().slice(0, 2000);
    }
  }
  const result = scoreSubmission(questions, clean);
  const needsReview = result.breakdown.some((item) => item.correct === null);
  const status: SubmissionStatus = needsReview ? "submitted" : "graded";
  const submittedAt = nowIso();
  // Optional, and written only here: the statement is made at the moment the work is turned in.
  const note = aiUseNote ? Array.from(aiUseNote.trim()).slice(0, AI_USE_NOTE_MAX).join("") || null : null;

  if (row.submission_id) {
    db.prepare(
      "UPDATE submissions SET answers_json = ?, status = ?, submitted_at = ?, score = ?, max_score = ?, ai_use_note = ? WHERE id = ?",
    ).run(JSON.stringify(clean), status, submittedAt, result.score, result.maxScore, note, row.submission_id);
  } else {
    db.prepare(
      "INSERT INTO submissions (id, assignment_id, student_id, answers_json, status, submitted_at, score, max_score, ai_use_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).run(newId("sub"), assignmentId, student.id, JSON.stringify(clean), status, submittedAt, result.score, result.maxScore, note);
  }
  return { status, score: result.score, maxScore: result.maxScore, needsReview };
}

export interface StudentOverview {
  student: { id: string; name: string; gradeLevel: number | null };
  dueSoon: StudentAssignmentView[];
  recentFeedback: { assignmentId: string; title: string; subject: string; feedback: string; gradedAt: string }[];
  spaces: SpaceView[];
  announcements: AnnouncementView[];
  mastery: SubjectMastery[];
  literacy: { completed: number; total: number; nextLessonId: string | null };
  tutor: { sessions7d: number; minutes7d: number; solutionsShown: number; offloadAttempts: number };
  tutorAccess: { allowed: boolean; reason: "ai_disabled" | "grade_disabled" | "consent_required" | null };
}

export function getStudentOverview(student: User): StudentOverview {
  const db = getDb();
  const assignments = listStudentAssignments(student.id);
  const today = todayISO();
  const dueSoon = assignments.filter(
    (item) => item.status === "assigned" && item.dueDate <= addDays(today, 7),
  );

  const feedbackRows = db
    .prepare(
      `SELECT a.id, a.title, a.subject, s.feedback, s.graded_at
       FROM submissions s JOIN assignments a ON a.id = s.assignment_id
       WHERE s.student_id = ? AND s.feedback_status = 'approved' AND s.feedback IS NOT NULL
       ORDER BY s.graded_at DESC LIMIT 5`,
    )
    .all(student.id) as unknown as {
    id: string;
    title: string;
    subject: string;
    feedback: string;
    graded_at: string;
  }[];

  const work = db
    .prepare(
      `SELECT a.subject, s.score, s.max_score
       FROM submissions s JOIN assignments a ON a.id = s.assignment_id
       WHERE s.student_id = ? AND s.score IS NOT NULL AND s.max_score IS NOT NULL`,
    )
    .all(student.id) as unknown as { subject: string; score: number; max_score: number }[];

  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const sessions = db
    .prepare(
      "SELECT COUNT(*) AS n, COALESCE(SUM(duration_seconds), 0) AS seconds, COALESCE(SUM(solutions_shown), 0) AS solutions, COALESCE(SUM(offload_attempts), 0) AS offloads FROM tutor_sessions WHERE student_id = ? AND started_at >= ?",
    )
    .get(student.id, since) as { n: number; seconds: number; solutions: number; offloads: number };

  const policy = getSchool(student.schoolId).policy;
  let reason: StudentOverview["tutorAccess"]["reason"] = null;
  if (!policy.aiEnabled) reason = "ai_disabled";
  else if (student.gradeLevel === null || !policy.tutorEnabledGrades.includes(student.gradeLevel)) {
    reason = "grade_disabled";
  } else if (requiresConsent(student.gradeLevel) && getConsent(student.id) !== "granted") {
    reason = "consent_required";
  }

  const progress = getLiteracyProgress(student.id);
  const nextLesson = LITERACY_LESSONS.find((lesson) => !progress.completed.includes(lesson.id));

  return {
    student: { id: student.id, name: student.name, gradeLevel: student.gradeLevel },
    dueSoon,
    recentFeedback: feedbackRows.map((row) => ({
      assignmentId: row.id,
      title: row.title,
      subject: row.subject,
      feedback: row.feedback,
      gradedAt: row.graded_at,
    })),
    spaces: listSpacesForStudent(student.id),
    announcements: listAnnouncements(student.schoolId, "student", 4),
    mastery: masteryBySubject(
      work.map((item) => ({ subject: item.subject, score: item.score, maxScore: item.max_score })),
    ),
    literacy: { completed: progress.completed.length, total: progress.total, nextLessonId: nextLesson?.id ?? null },
    tutor: {
      sessions7d: sessions.n,
      minutes7d: Math.round(sessions.seconds / 60),
      solutionsShown: sessions.solutions,
      offloadAttempts: sessions.offloads,
    },
    tutorAccess: { allowed: reason === null, reason },
  };
}

export function isValidDate(value: unknown): value is string {
  return isIsoDate(value);
}
