import { getDb } from "@/lib/db/connection";
import { addDays, todayInZone } from "@/lib/domain/dates";
import { findFeedbackFlags, reviseFeedback, type FeedbackFlag } from "@/lib/domain/feedback-language";
import { gradeAnswer } from "@/lib/domain/grades";
import { checkFeedback, draftAssignmentReport, runFeature } from "@/lib/ai/feature-tools";
import { EMPTY_AI_USE_COUNTS, classifyAiUse } from "@/lib/ai/features/ai-use-summary";
import { findItemIssues } from "@/lib/ai/features/item-check";
import type { StudentTermFacts } from "@/lib/ai/features/conference-points";
import type { PracticeQuestion } from "@/lib/ai/features/reteach-practice";
import { times } from "@/lib/ai/features/shared";
import { getSchool } from "../school";
import { getClassDetail, getSubmissionForTeacher, validateQuestions } from "../teacher";
import type { Question, RubricCriterion, User } from "@/lib/types";
import { AiFeatureError, audited } from "./core";
import { cleanText, schoolScrubber, type NameScrubber } from "./names";
import { firstNameOf } from "@/lib/domain/names";


export interface ReportStudent {
  studentId: string;
  name: string;
  /** Points earned on the items a rule could score. */
  correct: number;
  /** Points possible on those items. */
  total: number;
}

interface SubmissionRow {
  student_id: string;
  student_name: string;
  answers_json: string;
  status: string;
}

function commonWrongAnswers(question: Question, wrong: string[]): { answer: string; count: number }[] {
  if (question.type !== "multiple_choice" || !question.options) return [];
  const counts = new Map<string, number>();
  for (const raw of wrong) {
    const option = question.options[Number(raw)];
    if (option === undefined) continue;
    counts.set(option, (counts.get(option) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([answer, count]) => ({ answer, count }));
}

/**
 * What one assignment shows about a class: where the gaps are, what the wrong
 * answers suggest, and which students to check in with. No student name is
 * sent to the model; the list of students to check in with is worked out here
 * from the scores, by the same rule for everyone, and returned beside the
 * draft.
 */
export async function reportOnAssignment(teacher: User, assignmentId: string) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can run an assignment report.");
  }
  const db = getDb();
  const row = db
    .prepare(
      `SELECT a.id, a.title, a.subject, a.questions_json, c.grade_level
       FROM assignments a JOIN classes c ON c.id = a.class_id
       WHERE a.id = ? AND c.teacher_id = ?`,
    )
    .get(assignmentId, teacher.id) as
    | { id: string; title: string; subject: string; questions_json: string; grade_level: number }
    | undefined;
  if (!row) throw new AiFeatureError("not_found", "Assignment not found.");
  const questions = JSON.parse(row.questions_json) as Question[];
  const submissions = db
    .prepare(
      `SELECT s.student_id, s.answers_json, s.status, u.name AS student_name
       FROM submissions s JOIN users u ON u.id = s.student_id WHERE s.assignment_id = ?`,
    )
    .all(assignmentId) as unknown as SubmissionRow[];
  const turnedIn = submissions.filter((submission) => submission.status !== "assigned");
  if (turnedIn.length === 0) {
    throw new AiFeatureError("invalid", "No work has been turned in yet.");
  }
  const answers = turnedIn.map(
    (submission) => JSON.parse(submission.answers_json) as Record<string, string>,
  );

  let earned = 0;
  let possible = 0;
  const perStudent = new Map<string, { correct: number; total: number }>();
  const questionStats = questions.map((question) => {
    const judged = answers
      .map((answer) => gradeAnswer(question, answer[question.id]))
      .filter((correct): correct is boolean => correct !== null);
    const right = judged.filter(Boolean).length;
    const wrong = judged.filter((correct) => !correct).length;
    for (const [index, correct] of answers
      .map((answer) => gradeAnswer(question, answer[question.id]))
      .entries()) {
      if (correct === null) continue;
      earned += correct ? question.points : 0;
      possible += question.points;
      const student = turnedIn[index];
      const tally = perStudent.get(student.student_id) ?? { correct: 0, total: 0 };
      tally.correct += correct ? question.points : 0;
      tally.total += question.points;
      perStudent.set(student.student_id, tally);
    }
    return {
      prompt: question.prompt,
      type: question.type,
      correctRate: judged.length === 0 ? null : right / judged.length,
      commonWrong: commonWrongAnswers(
        question,
        answers
          .map((answer) => answer[question.id])
          .filter((raw): raw is string => raw !== undefined && gradeAnswer(question, raw) === false),
      ),
      explanation: question.explanation ?? "",
    };
  });

  const students: ReportStudent[] = turnedIn
    .map((submission) => {
      const tally = perStudent.get(submission.student_id) ?? { correct: 0, total: 0 };
      return { studentId: submission.student_id, name: submission.student_name, ...tally };
    })
    // The same rule for every student: under 60% of the points a rule could score.
    .filter((student) => student.total > 0 && student.correct / student.total < 0.6)
    .sort((a, b) => a.correct / a.total - b.correct / b.total || a.name.localeCompare(b.name));

  const result = await draftAssignmentReport({
    assignmentTitle: row.title,
    subject: row.subject,
    gradeLevel: row.grade_level,
    assigned: submissions.length,
    submitted: turnedIn.length,
    averagePct: possible === 0 ? null : earned / possible,
    questions: questionStats,
  });
  const output = audited(teacher, "assignment_report", result, row.title);
  return { ...output, students, assigned: submissions.length, submitted: turnedIn.length };
}


/**
 * Check the wording of a feedback comment before the teacher releases it. The
 * rule-based check always runs, so the clearest cases are caught whichever
 * provider is in use; the model's flags are added to it. Advisory only: the
 * teacher decides what to send.
 */
export async function checkFeedbackDraft(teacher: User, submissionId: string, comment: string) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can check feedback.");
  }
  const detail = getSubmissionForTeacher(teacher.id, submissionId);
  if (!detail) throw new AiFeatureError("forbidden", "You do not teach this class.");
  const text = comment.trim();
  if (text.length < 5) throw new AiFeatureError("invalid", "Write the feedback first.");

  const result = await checkFeedback({
    comment: text,
    assignmentTitle: detail.assignmentTitle,
    rubric: detail.rubric,
    results: detail.questions.map((question) => ({
      prompt: question.prompt,
      correct: detail.breakdown.find((item) => item.questionId === question.id)?.correct ?? null,
    })),
  });

  const floor = findFeedbackFlags(text);
  const seen = new Set(floor.map((flag) => flag.phrase.toLowerCase()));
  const flags: FeedbackFlag[] = [
    ...floor,
    ...result.data.flags.filter((flag) => !seen.has(flag.phrase.toLowerCase())),
  ];
  // The suggested revision must not put back wording the rules flagged. The
  // model's revision goes through the same rule-based pass as the teacher's
  // own comment, so anything flagged is swapped or marked for rewriting.
  const revised = floor.length > 0 ? reviseFeedback(result.data.revised) : result.data.revised;
  const output = audited(teacher, "feedback_check", result, detail.assignmentTitle, [
    ...new Set(flags.map((flag) => flag.kind)),
  ]);
  return { ...output, data: { ...result.data, flags, revised } };
}

/* ------------------------------------------------------- shared helpers */

interface AssignmentRow {
  id: string;
  title: string;
  description: string;
  subject: string;
  due_date: string;
  class_id: string;
  questions_json: string;
  rubric_json: string;
  grade_level: number;
}

/** The teacher's own assignment with its class, or a 404 that says nothing about other classes. */
function ownAssignment(teacher: User, assignmentId: string) {
  const row = getDb()
    .prepare(
      `SELECT a.id, a.title, a.description, a.subject, a.due_date, a.class_id, a.questions_json, a.rubric_json,
              c.grade_level
       FROM assignments a JOIN classes c ON c.id = a.class_id
       WHERE a.id = ? AND c.teacher_id = ?`,
    )
    .get(assignmentId, teacher.id) as AssignmentRow | undefined;
  if (!row) throw new AiFeatureError("not_found", "Assignment not found.");
  return {
    ...row,
    questions: JSON.parse(row.questions_json) as Question[],
    rubric: JSON.parse(row.rubric_json) as RubricCriterion[],
  };
}

/** Text from the database, trimmed and cut. Line breaks are kept. */
function clip(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** The same, on one line. */
function flat(value: unknown, max: number): string {
  return clip(value, max).replace(/\s+/g, " ");
}

/** A stored question in the shape the practice features use: every field present. */
function practiceQuestion(question: Question, index: number): PracticeQuestion {
  return {
    id: question.id || `q${index + 1}`,
    type: question.type === "short_answer" ? "short_answer" : "multiple_choice",
    prompt: question.prompt,
    points: question.points > 0 ? question.points : 1,
    options: question.options ?? [],
    correctIndex: question.type === "multiple_choice" ? question.correctIndex ?? -1 : -1,
    acceptedAnswers: question.acceptedAnswers ?? [],
    hint: question.hint ?? "",
    explanation: question.explanation ?? "",
  };
}

/** A rubric as plain strings, at most `limit` criteria. */
function cleanRubric(rubric: unknown, limit = 10): RubricCriterion[] {
  if (!Array.isArray(rubric)) return [];
  return rubric
    .slice(0, limit)
    .map((raw, index) => {
      const item = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
      return {
        id: flat(item.id, 60) || `c${index + 1}`,
        criterion: flat(item.criterion, 200),
        lookFor: flat(item.lookFor, 400),
      };
    })
    .filter((criterion) => criterion.criterion || criterion.lookFor);
}

function requireTeacher(teacher: User, what: string): void {
  if (teacher.role !== "teacher") throw new AiFeatureError("forbidden", `Only a teacher can ${what}.`);
}

/* ------------------------------------------------------------- reteach */

/**
 * The wrong answer most students gave, or "" when there is none to report.
 * Names are removed first, so that nothing a student wrote about another
 * student is counted or sent.
 */
function mostCommonWrong(question: Question, answers: Record<string, string>[], scrub: NameScrubber): string {
  const counts = new Map<string, number>();
  for (const answer of answers) {
    const raw = answer[question.id];
    if (raw === undefined || gradeAnswer(question, raw) !== false) continue;
    const text = cleanText(question.type === "multiple_choice" ? question.options?.[Number(raw)] ?? "" : raw, scrub, 80);
    if (!text) continue;
    counts.set(text, (counts.get(text) ?? 0) + 1);
  }
  const [top] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!top) return "";
  // A short answer is a student's own words, so it is only reported when more than one student gave it.
  if (question.type === "short_answer" && top[1] < 2) return "";
  return top[0].slice(0, 80);
}

/**
 * Draft a short practice set from the questions a class answered poorly. The
 * teacher edits it and publishes it as a new assignment, or saves it as a
 * draft; nothing is saved here. No student's name or id is sent: a wrong
 * short answer is sent only when more than one student gave it, and with
 * every name removed.
 */
export async function draftReteachPractice(teacher: User, assignmentId: string) {
  requireTeacher(teacher, "draft reteach practice");
  const assignment = ownAssignment(teacher, assignmentId);
  const submissions = getDb()
    .prepare("SELECT answers_json FROM submissions WHERE assignment_id = ? AND status != 'assigned'")
    .all(assignmentId) as unknown as { answers_json: string }[];
  if (submissions.length === 0) throw new AiFeatureError("invalid", "No work has been turned in yet.");
  const answers = submissions.map((submission) => JSON.parse(submission.answers_json) as Record<string, string>);
  const scrub = schoolScrubber(teacher.schoolId);

  const weakQuestions = assignment.questions
    .map((question) => {
      const judged = answers
        .map((answer) => gradeAnswer(question, answer[question.id]))
        .filter((correct): correct is boolean => correct !== null);
      if (judged.length === 0) return null;
      const correctRate = judged.filter(Boolean).length / judged.length;
      if (correctRate >= 0.7) return null;
      return {
        prompt: question.prompt,
        correctRate,
        commonWrong: mostCommonWrong(question, answers, scrub),
        explanation: question.explanation ?? "",
      };
    })
    .filter((gap): gap is NonNullable<typeof gap> => gap !== null)
    .sort((a, b) => a.correctRate - b.correctRate)
    .slice(0, 5);
  if (weakQuestions.length === 0) {
    throw new AiFeatureError("invalid", "No question fell below 70% correct, so there is nothing to reteach.");
  }

  const result = await runFeature("reteach_practice", {
    assignmentTitle: assignment.title,
    subject: assignment.subject,
    gradeLevel: assignment.grade_level,
    weakQuestions,
  });
  return audited(teacher, "reteach_practice", result, assignment.title);
}

/* -------------------------------------------------------- quiz variant */

function sameQuestion(a: PracticeQuestion, b: PracticeQuestion | undefined): boolean {
  if (!b) return false;
  const key = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();
  return a.id === b.id && key(a.prompt) === key(b.prompt);
}

/**
 * Draft a second form of a quiz. Only the teacher's own questions, answers
 * and rubric are sent. `unchanged` lists the positions of the questions the
 * provider could not vary, worked out here by comparing the draft with the
 * original.
 */
export async function draftQuizVariant(teacher: User, assignmentId: string) {
  requireTeacher(teacher, "draft a second form of a quiz");
  const assignment = ownAssignment(teacher, assignmentId);
  if (assignment.questions.length === 0) {
    throw new AiFeatureError("invalid", "This assignment has no questions to vary.");
  }
  const questions = assignment.questions.slice(0, 12).map(practiceQuestion);
  const rubric = cleanRubric(assignment.rubric);
  const result = await runFeature("quiz_variant", {
    assignmentTitle: assignment.title,
    gradeLevel: assignment.grade_level,
    questions,
    rubric,
  });
  const unchanged = questions
    .map((question, index) => (sameQuestion(question, result.data.questions.find((draft) => draft.id === question.id)) ? index + 1 : 0))
    .filter((position) => position > 0);
  // A long quiz is cut to what one draft can hold; the teacher is told, so the rest is not silently missing.
  const cut = assignment.questions.length > questions.length;
  const teacherNote = cut
    ? `${result.data.teacherNote} Only the first ${questions.length} of ${assignment.questions.length} questions were sent; the rest are not in this draft.`
    : result.data.teacherNote;
  return { ...audited(teacher, "quiz_variant", result, assignment.title), unchanged, data: { ...result.data, teacherNote } };
}

/* ----------------------------------------------------------- item check */

/**
 * Check a draft quiz before it is published. The fixed checks run here on
 * every question, whichever provider is in use; the model's own findings are
 * added to them, as the feedback wording check does. Advisory only.
 */
export async function checkQuizItems(
  teacher: User,
  input: { classId: string; questions: unknown; rubric: unknown },
) {
  requireTeacher(teacher, "check a quiz");
  const cls = getDb()
    .prepare("SELECT id, name, grade_level FROM classes WHERE id = ? AND teacher_id = ?")
    .get(input.classId, teacher.id) as { id: string; name: string; grade_level: number } | undefined;
  if (!cls) throw new AiFeatureError("not_found", "Class not found.");
  if (Array.isArray(input.questions) && input.questions.length > 20) {
    throw new AiFeatureError("invalid", "Check at most 20 questions at a time.");
  }
  const questions = validateQuestions(input.questions).map(practiceQuestion);
  const rubric = cleanRubric(input.rubric);

  const result = await runFeature("item_check", { gradeLevel: cls.grade_level, questions, rubric });

  const fromModel = result.data.items.flatMap((item) =>
    item.issues.map((issue) => ({ questionId: item.questionId, issue })),
  );
  const same = (a: { kind: string; note: string }, b: { kind: string; note: string }) => a.kind === b.kind && a.note === b.note;
  let notListed = 0;
  const items = questions.map((question) => {
    const issues = findItemIssues(question, rubric, cls.grade_level);
    const listed = fromModel.filter((candidate) => candidate.questionId === question.id).map((candidate) => candidate.issue);
    for (const issue of issues) if (!listed.some((other) => same(issue, other))) notListed += 1;
    // The model's own findings are added to the fixed ones, and never listed twice.
    for (const issue of listed) if (!issues.some((other) => same(issue, other))) issues.push(issue);
    return {
      questionId: question.id,
      prompt: question.prompt,
      issues,
      verdict: issues.length > 0 ? ("revise" as const) : ("ready" as const),
    };
  });
  const overall =
    notListed > 0
      ? `${result.data.overall} A fixed check also found ${times(notListed, "issue")} the draft did not list.`
      : result.data.overall;
  const output = audited(
    teacher,
    "item_check",
    result,
    cls.name,
    [...new Set(items.flatMap((item) => item.issues.map((issue) => issue.kind)))],
  );
  return { ...output, data: { items, overall, teacherNote: result.data.teacherNote } };
}

/* -------------------------------------------------- plain instructions */

/**
 * Rewrite an assignment's instructions as steps a student can follow, with
 * one line for a family. The due date is not sent to the provider; it is
 * returned beside the draft so the page can fill it in.
 */
export async function draftPlainInstructions(teacher: User, assignmentId: string) {
  requireTeacher(teacher, "rewrite instructions");
  const assignment = ownAssignment(teacher, assignmentId);
  const result = await runFeature("instructions_plain", {
    title: assignment.title,
    description: clip(assignment.description, 1500),
    prompts: assignment.questions.slice(0, 12).map((question) => clip(question.prompt, 300)),
    questionCount: assignment.questions.length,
    gradeLevel: assignment.grade_level,
  });
  return { ...audited(teacher, "instructions_plain", result, assignment.title), dueDate: assignment.due_date };
}

/* ------------------------------------------------------ student rubric */

/** A rubric rewritten as statements a student can check themselves. */
export async function draftStudentRubric(teacher: User, assignmentId: string) {
  requireTeacher(teacher, "rewrite a rubric");
  const assignment = ownAssignment(teacher, assignmentId);
  const rubric = cleanRubric(assignment.rubric);
  if (rubric.length === 0) throw new AiFeatureError("invalid", "This assignment has no rubric to rewrite.");
  const result = await runFeature("student_rubric", { assignmentTitle: assignment.title, rubric });
  return audited(teacher, "student_rubric", result, assignment.title);
}

/* -------------------------------------------------------- AI-use summary */

/**
 * Summarise what a class said about how it used AI on one assignment. The
 * statements are sent without names, at most 30 of them and 200 characters
 * each; the counts are worked out here by a fixed rule. No student is named
 * in the draft.
 */
export async function summariseAiUse(teacher: User, assignmentId: string) {
  requireTeacher(teacher, "summarise AI use");
  const assignment = ownAssignment(teacher, assignmentId);
  const rows = getDb()
    .prepare(
      `SELECT ai_use_note FROM submissions
       WHERE assignment_id = ? AND ai_use_note IS NOT NULL AND TRIM(ai_use_note) != ''
       ORDER BY id`,
    )
    .all(assignmentId) as unknown as { ai_use_note: string }[];
  if (rows.length === 0) {
    throw new AiFeatureError("invalid", "No AI-use statements have been written for this assignment yet.");
  }
  const scrub = schoolScrubber(teacher.schoolId);
  const statements = rows
    .slice(0, 30)
    .map((row) => cleanText(row.ai_use_note, scrub, 200))
    .filter(Boolean);
  const counts = { ...EMPTY_AI_USE_COUNTS };
  for (const statement of statements) counts[classifyAiUse(statement)] += 1;

  const result = await runFeature("ai_use_summary", { assignmentTitle: assignment.title, statements, counts });
  const output = audited(teacher, "ai_use_summary", result, assignment.title);
  return { ...output, statementCount: rows.length, shared: statements.length };
}

/* ------------------------------------------------- short-answer scoring */

function clampToHalf(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value * 2) / 2));
}

/**
 * Suggest a score for one short answer a marking rule could not mark. The
 * suggestion is never saved: the product keeps no score for a single item,
 * and the teacher decides. A blank answer is given zero by rule, without a
 * model call.
 */
export async function suggestShortAnswerScore(teacher: User, submissionId: string, questionId: string) {
  requireTeacher(teacher, "ask for a marking suggestion");
  const detail = getSubmissionForTeacher(teacher.id, submissionId);
  if (!detail) throw new AiFeatureError("not_found", "Submission not found.");
  const question = detail.questions.find((item) => item.id === questionId);
  if (!question) throw new AiFeatureError("invalid", "That question is not on this assignment.");
  if (question.type !== "short_answer") {
    throw new AiFeatureError("invalid", "Only a short answer can be given a suggested score.");
  }
  const maxPoints = question.points;
  const written = clip(detail.answers[question.id] ?? "", 2000);

  if (!written) {
    const blank = {
      suggestedPoints: 0,
      maxPoints,
      reason: "The answer is blank, so no points are suggested.",
      missing: "An answer to the question.",
      confidence: "high" as const,
    };
    return audited(
      teacher,
      "short_answer_score",
      { data: blank, provider: "none", model: "rule", fallback: false },
      detail.assignmentTitle,
    );
  }
  if (gradeAnswer(question, written) !== null) {
    throw new AiFeatureError("invalid", "A marking rule has already marked this answer.");
  }
  // The answer is the student's own words: names and personal details are taken out before it is sent.
  const answer = cleanText(written, schoolScrubber(teacher.schoolId), 2000);

  const result = await runFeature("short_answer_score", {
    prompt: question.prompt,
    points: maxPoints,
    answer,
    rubric: cleanRubric(detail.rubric),
    gradeLevel: detail.gradeLevel,
  });
  const output = audited(teacher, "short_answer_score", result, detail.assignmentTitle);
  return {
    ...output,
    data: {
      ...result.data,
      suggestedPoints: clampToHalf(result.data.suggestedPoints, 0, maxPoints),
      maxPoints,
    },
  };
}

/* ------------------------------------------- conference points and report */

interface StudentFacts extends StudentTermFacts {
  subject: string;
  className: string;
}

/**
 * What one student of the teacher's class has on the record: attendance
 * counts for the last 30 days, the work set in this teacher's classes, the
 * teacher's own approved comments and the minutes with the study partner.
 * No risk level, no behaviour record and no score.
 */
function studentFacts(teacher: User, classId: string, studentId: string): StudentFacts {
  const detail = getClassDetail(teacher.id, classId);
  if (!detail) throw new AiFeatureError("not_found", "Class not found.");
  const student = detail.students.find((item) => item.id === studentId);
  if (!student) throw new AiFeatureError("not_found", "Student not found in this class.");
  const db = getDb();

  // Today is the school's, not the server's: a server in another zone can be a day ahead.
  const today = todayInZone(getSchool(teacher.schoolId).timezone);
  const attendance = { present: 0, absent: 0, late: 0, excused: 0 };
  const attendanceRows = db
    .prepare("SELECT status, COUNT(*) AS n FROM attendance WHERE student_id = ? AND date >= ? AND date <= ? GROUP BY status")
    .all(studentId, addDays(today, -30), today) as unknown as { status: string; n: number }[];
  for (const row of attendanceRows) {
    if (row.status in attendance) attendance[row.status as keyof typeof attendance] = row.n;
  }

  const soon = addDays(today, 7);
  const work = { turnedIn: 0, missing: 0, dueSoon: 0 };
  const workRows = db
    .prepare(
      `SELECT s.status, a.due_date
       FROM submissions s JOIN assignments a ON a.id = s.assignment_id JOIN classes c ON c.id = a.class_id
       WHERE s.student_id = ? AND c.teacher_id = ?`,
    )
    .all(studentId, teacher.id) as unknown as { status: string; due_date: string }[];
  for (const row of workRows) {
    if (row.status !== "assigned") work.turnedIn += 1;
    else if (row.due_date < today) work.missing += 1;
    else if (row.due_date <= soon) work.dueSoon += 1;
  }

  const feedback = (
    db
      .prepare(
        `SELECT s.feedback
         FROM submissions s JOIN assignments a ON a.id = s.assignment_id JOIN classes c ON c.id = a.class_id
         WHERE s.student_id = ? AND c.teacher_id = ? AND s.feedback_status = 'approved' AND s.feedback IS NOT NULL
         ORDER BY s.graded_at DESC, s.id
         LIMIT 3`,
      )
      .all(studentId, teacher.id) as unknown as { feedback: string }[]
  )
    .map((row) => clip(row.feedback, 400))
    .filter(Boolean);

  const { seconds } = db
    .prepare(
      `SELECT COALESCE(SUM(ts.duration_seconds), 0) AS seconds
       FROM tutor_sessions ts JOIN tutor_spaces sp ON sp.id = ts.space_id JOIN classes c ON c.id = sp.class_id
       WHERE ts.student_id = ? AND c.teacher_id = ?`,
    )
    .get(studentId, teacher.id) as { seconds: number };

  return {
    studentFirstName: firstNameOf(student.name),
    gradeLevel: detail.class.gradeLevel,
    attendance,
    work,
    feedback,
    studyPartnerMinutes: Math.round(seconds / 60),
    subject: detail.class.subject,
    className: detail.class.name,
  };
}

/** Draft talking points for a meeting with one student's family. */
export async function draftConferencePoints(teacher: User, classId: string, studentId: string) {
  requireTeacher(teacher, "draft conference points");
  const facts = studentFacts(teacher, classId, studentId);
  const result = await runFeature("conference_points", {
    studentFirstName: facts.studentFirstName,
    gradeLevel: facts.gradeLevel,
    attendance: facts.attendance,
    work: facts.work,
    feedback: facts.feedback,
    studyPartnerMinutes: facts.studyPartnerMinutes,
  });
  return audited(teacher, "conference_points", result, studentId);
}

/**
 * Draft one paragraph on a student's term. The model's words go through the
 * same wording rules as feedback before a teacher releases it, so the draft
 * cannot carry deficit language, a label, a comparison or an absolute: what
 * the rules flag is revised or marked, and the flags are returned with the
 * draft for the teacher to read.
 */
export async function draftReportComment(teacher: User, classId: string, studentId: string) {
  requireTeacher(teacher, "draft a report comment");
  const facts = studentFacts(teacher, classId, studentId);
  const result = await runFeature("report_comment", {
    studentFirstName: facts.studentFirstName,
    gradeLevel: facts.gradeLevel,
    subject: facts.subject,
    attendance: facts.attendance,
    work: facts.work,
    feedback: facts.feedback,
    studyPartnerMinutes: facts.studyPartnerMinutes,
    locale: teacher.locale,
  });

  const parts = { comment: result.data.comment, strengths: result.data.strengths, nextStep: result.data.nextStep };
  const flags: FeedbackFlag[] = [];
  const seen = new Set<string>();
  for (const key of ["comment", "strengths", "nextStep"] as const) {
    const found = findFeedbackFlags(parts[key]);
    for (const flag of found) {
      const id = `${flag.kind}:${flag.phrase.toLowerCase()}`;
      if (seen.has(id)) continue;
      seen.add(id);
      flags.push(flag);
    }
    if (found.length > 0) parts[key] = reviseFeedback(parts[key]);
  }

  const output = audited(
    teacher,
    "report_comment",
    result,
    studentId,
    [...new Set(flags.map((flag) => flag.kind))],
  );
  return { ...output, data: { ...parts, teacherNote: result.data.teacherNote }, flags };
}
