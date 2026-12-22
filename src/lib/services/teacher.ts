import { getDb, newId, nowIso } from "@/lib/db/connection";
import { isIsoDate, todayInZone } from "@/lib/domain/dates";
import { scoreSubmission } from "@/lib/domain/grades";
import type { RiskFactor } from "@/lib/domain/early-warning";
import type { DictKey } from "@/lib/i18n/translate";
import { getClassSignals } from "./signals";
import { listSpacesForTeacher, type SpaceView } from "./tutor";
import type {
  AlertCategory,
  AlertSeverity,
  AlertStatus,
  AssignmentStatus,
  FeedbackStatus,
  Question,
  QuestionType,
  RiskLevel,
  RubricCriterion,
  SpaceGuardrails,
  SubmissionStatus,
  User,
} from "@/lib/types";

export class TeacherError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "TeacherError";
  }
}

export interface TeacherClassView {
  id: string;
  name: string;
  subject: string;
  gradeLevel: number;
  period: string | null;
  room: string | null;
  studentCount: number;
  completionRate: number;
  onTrack: number;
  watch: number;
  concern: number;
}

export function listTeacherClasses(teacherId: string): TeacherClassView[] {
  const classes = getDb()
    .prepare("SELECT id, name, subject, grade_level, period, room FROM classes WHERE teacher_id = ? ORDER BY period, name")
    .all(teacherId) as unknown as {
    id: string;
    name: string;
    subject: string;
    grade_level: number;
    period: string | null;
    room: string | null;
  }[];
  return classes.map((cls) => {
    const signals = getClassSignals(cls.id);
    const assigned = signals.reduce((sum, item) => sum + item.assigned, 0);
    const submitted = signals.reduce((sum, item) => sum + item.submitted, 0);
    return {
      id: cls.id,
      name: cls.name,
      subject: cls.subject,
      gradeLevel: cls.grade_level,
      period: cls.period,
      room: cls.room,
      studentCount: signals.length,
      completionRate: assigned === 0 ? 1 : submitted / assigned,
      onTrack: signals.filter((item) => item.risk.level === "on_track").length,
      watch: signals.filter((item) => item.risk.level === "watch").length,
      concern: signals.filter((item) => item.risk.level === "concern").length,
    };
  });
}

export interface ReviewItem {
  submissionId: string;
  studentId: string;
  studentName: string;
  assignmentId: string;
  assignmentTitle: string;
  classId: string;
  className: string;
  submittedAt: string | null;
  score: number | null;
  maxScore: number | null;
  aiDraft: string | null;
}

interface ReviewRow {
  id: string;
  student_id: string;
  student_name: string;
  assignment_id: string;
  assignment_title: string;
  class_id: string;
  class_name: string;
  submitted_at: string | null;
  score: number | null;
  max_score: number | null;
  ai_draft: string | null;
}

const REVIEW_SELECT = `
  SELECT s.id, s.student_id, u.name AS student_name, s.assignment_id, a.title AS assignment_title,
         a.class_id, c.name AS class_name, s.submitted_at, s.score, s.max_score, s.ai_draft
  FROM submissions s
  JOIN assignments a ON a.id = s.assignment_id
  JOIN classes c ON c.id = a.class_id
  JOIN users u ON u.id = s.student_id`;

function mapReview(row: ReviewRow): ReviewItem {
  return {
    submissionId: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    assignmentId: row.assignment_id,
    assignmentTitle: row.assignment_title,
    classId: row.class_id,
    className: row.class_name,
    submittedAt: row.submitted_at,
    score: row.score,
    maxScore: row.max_score,
    aiDraft: row.ai_draft,
  };
}

/** AI feedback drafts waiting for the teacher to edit and approve. */
export function listReviewQueue(teacherId: string): ReviewItem[] {
  const rows = getDb()
    .prepare(`${REVIEW_SELECT} WHERE c.teacher_id = ? AND s.feedback_status = 'draft' ORDER BY s.submitted_at DESC`)
    .all(teacherId) as unknown as ReviewRow[];
  return rows.map(mapReview);
}

/** Submitted work with no feedback yet, oldest first. */
export function listAwaitingFeedback(teacherId: string, limit = 20): ReviewItem[] {
  const rows = getDb()
    .prepare(
      `${REVIEW_SELECT} WHERE c.teacher_id = ? AND s.status = 'submitted' AND s.feedback_status = 'none' ORDER BY s.submitted_at LIMIT ?`,
    )
    .all(teacherId, limit) as unknown as ReviewRow[];
  return rows.map(mapReview);
}

export interface HelpRequest {
  sessionId: string;
  studentId: string;
  studentName: string;
  spaceTitle: string;
  className: string;
  lastActivityAt: string;
  messageCount: number;
}

export function listHelpRequests(teacherId: string): HelpRequest[] {
  const rows = getDb()
    .prepare(
      `SELECT ts.id, ts.student_id, u.name AS student_name, s.title AS space_title, c.name AS class_name,
              ts.last_activity_at, ts.message_count
       FROM tutor_sessions ts
       JOIN tutor_spaces s ON s.id = ts.space_id
       JOIN classes c ON c.id = s.class_id
       JOIN users u ON u.id = ts.student_id
       WHERE c.teacher_id = ? AND ts.status = 'active' AND ts.help_requested = 1
       ORDER BY ts.last_activity_at DESC`,
    )
    .all(teacherId) as unknown as {
    id: string;
    student_id: string;
    student_name: string;
    space_title: string;
    class_name: string;
    last_activity_at: string;
    message_count: number;
  }[];
  return rows.map((row) => ({
    sessionId: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    spaceTitle: row.space_title,
    className: row.class_name,
    lastActivityAt: row.last_activity_at,
    messageCount: row.message_count,
  }));
}

export interface TeacherAlertView {
  id: string;
  studentId: string;
  studentName: string;
  category: AlertCategory;
  severity: AlertSeverity;
  status: AlertStatus;
  excerpt: string;
  createdAt: string;
}

export function listTeacherAlerts(teacherId: string, limit = 10): TeacherAlertView[] {
  const rows = getDb()
    .prepare(
      `SELECT al.id, al.student_id, u.name AS student_name, al.category, al.severity, al.status, al.excerpt, al.created_at
       FROM safety_alerts al
       JOIN users u ON u.id = al.student_id
       JOIN enrollments e ON e.student_id = al.student_id
       JOIN classes c ON c.id = e.class_id AND c.teacher_id = ?
       WHERE al.status != 'resolved'
       GROUP BY al.id
       ORDER BY al.severity = 'high' DESC, al.created_at DESC LIMIT ?`,
    )
    .all(teacherId, limit) as unknown as {
    id: string;
    student_id: string;
    student_name: string;
    category: AlertCategory;
    severity: AlertSeverity;
    status: AlertStatus;
    excerpt: string;
    created_at: string;
  }[];
  return rows.map((row) => ({
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    category: row.category,
    severity: row.severity,
    status: row.status,
    excerpt: row.excerpt,
    createdAt: row.created_at,
  }));
}

export interface TeacherOverview {
  classes: TeacherClassView[];
  reviewQueue: ReviewItem[];
  awaitingFeedback: ReviewItem[];
  helpRequests: HelpRequest[];
  alerts: TeacherAlertView[];
  tutor: {
    activeSessions: number;
    sessions7d: number;
    minutes7d: number;
    offloadAttempts7d: number;
    solutionsShown7d: number;
  };
}

export function getTeacherOverview(teacher: User): TeacherOverview {
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const stats = getDb()
    .prepare(
      `SELECT
         SUM(CASE WHEN ts.status = 'active' THEN 1 ELSE 0 END) AS active,
         COUNT(*) AS sessions,
         COALESCE(SUM(ts.duration_seconds), 0) AS seconds,
         COALESCE(SUM(ts.offload_attempts), 0) AS offloads,
         COALESCE(SUM(ts.solutions_shown), 0) AS solutions
       FROM tutor_sessions ts
       JOIN tutor_spaces s ON s.id = ts.space_id
       JOIN classes c ON c.id = s.class_id
       WHERE c.teacher_id = ? AND (ts.status = 'active' OR ts.started_at >= ?)`,
    )
    .get(teacher.id, since) as {
    active: number | null;
    sessions: number;
    seconds: number;
    offloads: number;
    solutions: number;
  };
  return {
    classes: listTeacherClasses(teacher.id),
    reviewQueue: listReviewQueue(teacher.id),
    awaitingFeedback: listAwaitingFeedback(teacher.id, 8),
    helpRequests: listHelpRequests(teacher.id),
    alerts: listTeacherAlerts(teacher.id),
    tutor: {
      activeSessions: stats.active ?? 0,
      sessions7d: stats.sessions,
      minutes7d: Math.round(stats.seconds / 60),
      offloadAttempts7d: stats.offloads,
      solutionsShown7d: stats.solutions,
    },
  };
}

export interface ClassStudentView {
  id: string;
  name: string;
  attendanceRate: number;
  chronicallyAbsent: boolean;
  consecutiveAbsences: number;
  completionRate: number;
  averagePct: number | null;
  behaviorIncidents: number;
  level: RiskLevel;
  factors: RiskFactor[];
  activeSessionId: string | null;
}

export interface ClassAssignmentView {
  id: string;
  title: string;
  dueDate: string;
  status: AssignmentStatus;
  questionCount: number;
  aiGenerated: boolean;
  /** How far coaching may go on this work: 0 off, 1 a guiding question, 2 the question and its own hint. */
  starterLevel: number;
  assigned: number;
  submitted: number;
  graded: number;
}

export interface ClassDetail {
  class: { id: string; name: string; subject: string; gradeLevel: number; room: string | null; period: string | null };
  students: ClassStudentView[];
  assignments: ClassAssignmentView[];
  spaces: SpaceView[];
}

export function getClassDetail(teacherId: string, classId: string): ClassDetail | null {
  const db = getDb();
  const cls = db
    .prepare("SELECT id, name, subject, grade_level, room, period FROM classes WHERE id = ? AND teacher_id = ?")
    .get(classId, teacherId) as
    | { id: string; name: string; subject: string; grade_level: number; room: string | null; period: string | null }
    | undefined;
  if (!cls) return null;

  const activeSessions = db
    .prepare(
      `SELECT ts.student_id, ts.id FROM tutor_sessions ts JOIN tutor_spaces s ON s.id = ts.space_id
       WHERE s.class_id = ? AND ts.status = 'active'`,
    )
    .all(classId) as unknown as { student_id: string; id: string }[];
  const activeByStudent = new Map(activeSessions.map((row) => [row.student_id, row.id]));

  const students: ClassStudentView[] = getClassSignals(classId).map((signal) => ({
    id: signal.studentId,
    name: signal.name,
    attendanceRate: signal.attendance.rate,
    chronicallyAbsent: signal.attendance.chronicallyAbsent,
    consecutiveAbsences: signal.attendance.consecutiveAbsences,
    completionRate: signal.completionRate,
    averagePct: signal.averagePct,
    behaviorIncidents: signal.behaviorIncidents,
    level: signal.risk.level,
    factors: signal.risk.factors,
    activeSessionId: activeByStudent.get(signal.studentId) ?? null,
  }));

  const assignments = db
    .prepare(
      `SELECT a.id, a.title, a.due_date, a.status, a.questions_json, a.ai_generated, a.starter_level,
              (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id) AS assigned,
              (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id AND s.status != 'assigned') AS submitted,
              (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id AND s.status = 'graded') AS graded
       FROM assignments a WHERE a.class_id = ? ORDER BY a.due_date DESC`,
    )
    .all(classId) as unknown as {
    id: string;
    title: string;
    due_date: string;
    status: AssignmentStatus;
    questions_json: string;
    ai_generated: number;
    starter_level: number;
    assigned: number;
    submitted: number;
    graded: number;
  }[];

  return {
    class: {
      id: cls.id,
      name: cls.name,
      subject: cls.subject,
      gradeLevel: cls.grade_level,
      room: cls.room,
      period: cls.period,
    },
    students,
    assignments: assignments.map((row) => ({
      id: row.id,
      title: row.title,
      dueDate: row.due_date,
      status: row.status,
      questionCount: (JSON.parse(row.questions_json) as Question[]).length,
      aiGenerated: row.ai_generated === 1,
      starterLevel: row.starter_level,
      assigned: row.assigned,
      submitted: row.submitted,
      graded: row.graded,
    })),
    spaces: listSpacesForTeacher(teacherId).filter((space) => space.classId === classId),
  };
}

/** Check a set of questions and fill in ids. Throws TeacherError when invalid. */
export function validateQuestions(questions: unknown): Question[] {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new TeacherError("invalid", "At least one question is required.");
  }
  return questions.map((raw, index) => {
    const question = raw as Partial<Question>;
    const id = typeof question.id === "string" && question.id ? question.id : `q${index + 1}`;
    const prompt = typeof question.prompt === "string" ? question.prompt.trim() : "";
    if (!prompt) throw new TeacherError("invalid", `Question ${index + 1} needs a prompt.`);
    const points = typeof question.points === "number" && question.points > 0 ? question.points : 1;
    const hint = typeof question.hint === "string" ? question.hint : undefined;
    const explanation = typeof question.explanation === "string" ? question.explanation : undefined;

    if (question.type === "multiple_choice") {
      const options = Array.isArray(question.options) ? question.options.map(String) : [];
      if (options.length < 2) {
        throw new TeacherError("invalid", `Question ${index + 1} needs at least two options.`);
      }
      const correctIndex = question.correctIndex;
      if (typeof correctIndex !== "number" || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
        throw new TeacherError("invalid", `Question ${index + 1} needs a correct option.`);
      }
      return { id, type: "multiple_choice", prompt, points, options, correctIndex, hint, explanation };
    }
    if (question.type === "short_answer") {
      const acceptedAnswers = Array.isArray(question.acceptedAnswers)
        ? question.acceptedAnswers.map(String).filter((value) => value.trim() !== "")
        : [];
      return { id, type: "short_answer", prompt, points, acceptedAnswers, hint, explanation };
    }
    throw new TeacherError("invalid", `Question ${index + 1} has an unknown type.`);
  });
}

export interface AssignmentInput {
  classId: string;
  title: string;
  description: string;
  dueDate: string;
  questions: Question[];
  rubric: RubricCriterion[];
  status: AssignmentStatus;
  aiGenerated: boolean;
}

export function createAssignment(teacher: User, input: AssignmentInput): { id: string } {
  const db = getDb();
  const cls = db
    .prepare("SELECT id, subject FROM classes WHERE id = ? AND teacher_id = ?")
    .get(input.classId, teacher.id) as { id: string; subject: string } | undefined;
  if (!cls) throw new TeacherError("forbidden", "You do not teach this class.");
  if (!input.title?.trim()) throw new TeacherError("invalid", "A title is required.");
  if (!isIsoDate(input.dueDate)) throw new TeacherError("invalid", "A due date is required.");
  if (input.status !== "draft" && input.status !== "published") {
    throw new TeacherError("invalid", "Status must be draft or published.");
  }
  const questions = validateQuestions(input.questions);
  const rubric = Array.isArray(input.rubric) ? input.rubric : [];

  const id = newId("asg");
  db.prepare(
    `INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, ai_generated, questions_json, rubric_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.classId,
    input.title.trim(),
    input.description?.trim() ?? "",
    cls.subject,
    input.dueDate,
    input.status,
    teacher.id,
    input.aiGenerated ? 1 : 0,
    JSON.stringify(questions),
    JSON.stringify(rubric),
    nowIso(),
  );

  if (input.status === "published") {
    const students = db
      .prepare("SELECT student_id FROM enrollments WHERE class_id = ?")
      .all(input.classId) as unknown as { student_id: string }[];
    const insert = db.prepare(
      "INSERT INTO submissions (id, assignment_id, student_id, answers_json, status, max_score) VALUES (?, ?, ?, '{}', 'assigned', ?)",
    );
    const maxScore = questions.reduce((sum, question) => sum + question.points, 0);
    for (const student of students) insert.run(newId("sub"), id, student.student_id, maxScore);
  }
  return { id };
}

export interface SubmissionDetail {
  id: string;
  studentId: string;
  studentName: string;
  assignmentId: string;
  assignmentTitle: string;
  classId: string;
  className: string;
  subject: string;
  gradeLevel: number;
  questions: Question[];
  rubric: RubricCriterion[];
  answers: Record<string, string>;
  status: SubmissionStatus;
  score: number | null;
  maxScore: number;
  feedback: string | null;
  feedbackStatus: FeedbackStatus;
  aiDraft: string | null;
  /** The student's own statement of where and how AI was used. */
  aiUseNote: string | null;
  submittedAt: string | null;
  gradedAt: string | null;
  breakdown: { questionId: string; correct: boolean | null }[];
}

export function getSubmissionForTeacher(
  teacherId: string,
  submissionId: string,
): SubmissionDetail | null {
  const row = getDb()
    .prepare(
      `SELECT s.*, u.name AS student_name, a.title AS assignment_title, a.class_id, a.questions_json, a.rubric_json,
              a.subject, c.name AS class_name, c.grade_level
       FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id
       JOIN classes c ON c.id = a.class_id
       JOIN users u ON u.id = s.student_id
       WHERE s.id = ? AND c.teacher_id = ?`,
    )
    .get(submissionId, teacherId) as
    | {
        id: string;
        student_id: string;
        student_name: string;
        assignment_id: string;
        assignment_title: string;
        class_id: string;
        questions_json: string;
        rubric_json: string;
        subject: string;
        class_name: string;
        grade_level: number;
        answers_json: string;
        status: SubmissionStatus;
        score: number | null;
        max_score: number | null;
        feedback: string | null;
        feedback_status: FeedbackStatus;
        ai_draft: string | null;
        ai_use_note: string | null;
        submitted_at: string | null;
        graded_at: string | null;
      }
    | undefined;
  if (!row) return null;
  const questions = JSON.parse(row.questions_json) as Question[];
  const answers = JSON.parse(row.answers_json) as Record<string, string>;
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    assignmentId: row.assignment_id,
    assignmentTitle: row.assignment_title,
    classId: row.class_id,
    className: row.class_name,
    subject: row.subject,
    gradeLevel: row.grade_level,
    questions,
    rubric: JSON.parse(row.rubric_json) as RubricCriterion[],
    answers,
    status: row.status,
    score: row.score,
    maxScore: row.max_score ?? questions.reduce((sum, question) => sum + question.points, 0),
    feedback: row.feedback,
    feedbackStatus: row.feedback_status,
    aiDraft: row.ai_draft,
    aiUseNote: row.ai_use_note,
    submittedAt: row.submitted_at,
    gradedAt: row.graded_at,
    breakdown: scoreSubmission(questions, answers).breakdown.map((item) => ({
      questionId: item.questionId,
      correct: item.correct,
    })),
  };
}

export type FeedbackAction = "save_draft" | "approve" | "return";

export interface SaveFeedbackResult {
  feedbackStatus: FeedbackStatus;
  status: SubmissionStatus;
  feedback: string | null;
}

/**
 * Save, approve or return feedback.
 * - save_draft keeps the text for the teacher only.
 * - approve stores the teacher's text as the feedback students and families see.
 * - return clears the draft so another teacher can pick it up.
 */
export function saveFeedback(
  teacher: User,
  submissionId: string,
  action: FeedbackAction,
  text: string,
): SaveFeedbackResult {
  const detail = getSubmissionForTeacher(teacher.id, submissionId);
  if (!detail) throw new TeacherError("forbidden", "You do not teach this class.");
  const db = getDb();
  const feedback = text.trim();

  if (action === "save_draft") {
    db.prepare("UPDATE submissions SET feedback = ?, feedback_status = 'draft' WHERE id = ?").run(
      feedback,
      submissionId,
    );
    return { feedbackStatus: "draft", status: detail.status, feedback };
  }
  if (action === "approve") {
    if (!feedback) throw new TeacherError("invalid", "Write feedback before approving it.");
    db.prepare(
      "UPDATE submissions SET feedback = ?, feedback_status = 'approved', status = 'graded', graded_by = ?, graded_at = ? WHERE id = ?",
    ).run(feedback, teacher.id, nowIso(), submissionId);
    return { feedbackStatus: "approved", status: "graded", feedback };
  }
  if (action === "return") {
    db.prepare(
      "UPDATE submissions SET feedback = NULL, ai_draft = NULL, feedback_status = 'none', status = 'submitted' WHERE id = ?",
    ).run(submissionId);
    return { feedbackStatus: "none", status: "submitted", feedback: null };
  }
  throw new TeacherError("invalid", "Unknown action.");
}

/** One limit the teacher set on a study partner, in words for a substitute. */
export interface HandoffGuardrail {
  labelKey: DictKey;
  vars?: Record<string, string | number>;
}

export interface HandoffSpace {
  id: string;
  title: string;
  topic: string;
  instructions: string;
  guardrails: HandoffGuardrail[];
  timeLimitMinutes: number;
}

/** A question without its answer key: no correctIndex, acceptedAnswers or explanation. */
export interface HandoffQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  points: number;
  options: string[];
  hint: string | null;
}

export interface HandoffAssignment {
  id: string;
  title: string;
  dueDate: string;
  description: string;
  questions: HandoffQuestion[];
  rubric: RubricCriterion[];
}

export interface ClassHandoff {
  class: {
    id: string;
    name: string;
    subject: string;
    gradeLevel: number;
    room: string | null;
    period: string | null;
  };
  spaces: HandoffSpace[];
  assignments: HandoffAssignment[];
  roster: { id: string; name: string }[];
}

/**
 * The space's guardrails as sentences, so the printout says what the AI may do.
 * Each sentence must match what the tutor can actually do: the hint ladder is
 * capped at the space's highest step, and a full solution is allowed only at
 * step 3 of a space that permits it.
 */
function handoffGuardrails(guardrails: SpaceGuardrails): HandoffGuardrail[] {
  return [
    {
      labelKey: guardrails.noDirectAnswers
        ? "handoff.guardrail.noDirectAnswers"
        : "handoff.guardrail.directAnswersAllowed",
    },
    {
      labelKey:
        guardrails.workedExampleAfterAttempt && guardrails.maxHintLevel === 3
          ? "handoff.guardrail.workedExample"
          : "handoff.guardrail.noWorkedExample",
    },
    { labelKey: "handoff.guardrail.hintStep", vars: { step: guardrails.maxHintLevel } },
  ];
}

/** Keep only what a substitute needs to run the question: prompt, choices, hint. */
function handoffQuestion(question: Question): HandoffQuestion {
  return {
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    points: question.points,
    options: Array.isArray(question.options) ? question.options.map((option) => String(option)) : [],
    hint: question.hint ?? null,
  };
}

/**
 * Everything a substitute needs to run one class: where and when it meets, the
 * open study spaces, the work still due and the names on the roster.
 * No risk levels, attendance, behaviour, grades or contact details, and no
 * answer keys. Null unless the teacher teaches the class.
 */
export function getClassHandoff(teacherId: string, classId: string): ClassHandoff | null {
  const db = getDb();
  const cls = db
    .prepare(
      `SELECT c.id, c.name, c.subject, c.grade_level, c.room, c.period, s.timezone
       FROM classes c JOIN schools s ON s.id = c.school_id
       WHERE c.id = ? AND c.teacher_id = ?`,
    )
    .get(classId, teacherId) as
    | {
        id: string;
        name: string;
        subject: string;
        grade_level: number;
        room: string | null;
        period: string | null;
        timezone: string;
      }
    | undefined;
  if (!cls) return null;

  const spaces = listSpacesForTeacher(teacherId)
    .filter((space) => space.classId === classId && space.active)
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((space) => ({
      id: space.id,
      title: space.title,
      topic: space.topic,
      instructions: space.instructions,
      guardrails: handoffGuardrails(space.guardrails),
      timeLimitMinutes: space.timeLimitMinutes,
    }));

  const assignmentRows = db
    .prepare(
      `SELECT id, title, description, due_date, questions_json, rubric_json
       FROM assignments
       WHERE class_id = ? AND status = 'published' AND due_date >= ?
       ORDER BY due_date, title`,
    )
    .all(classId, todayInZone(cls.timezone)) as unknown as {
    id: string;
    title: string;
    description: string;
    due_date: string;
    questions_json: string;
    rubric_json: string;
  }[];

  const assignments: HandoffAssignment[] = assignmentRows.map((row) => ({
    id: row.id,
    title: row.title,
    dueDate: row.due_date,
    description: row.description,
    questions: (JSON.parse(row.questions_json) as Question[]).map(handoffQuestion),
    rubric: JSON.parse(row.rubric_json) as RubricCriterion[],
  }));

  const roster = db
    .prepare(
      `SELECT u.id, u.name FROM enrollments e JOIN users u ON u.id = e.student_id
       WHERE e.class_id = ? ORDER BY u.name`,
    )
    .all(classId) as unknown as { id: string; name: string }[];

  return {
    class: {
      id: cls.id,
      name: cls.name,
      subject: cls.subject,
      gradeLevel: cls.grade_level,
      room: cls.room,
      period: cls.period,
    },
    spaces,
    assignments,
    roster: roster.map((row) => ({ id: row.id, name: row.name })),
  };
}
