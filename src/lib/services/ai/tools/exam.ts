import { runFeature } from "@/lib/ai/feature-tools";
import { findFeedbackFlagsZh, reviseFeedbackZh } from "@/lib/domain/feedback-language-zh";
import type { User } from "@/lib/types";
import { AiFeatureError, audited } from "../core";
import { modelTextScrubber } from "../names";
import { LIMITS, assignmentStats, ownAssignment, ownClass, ownStudent, requireTeacher, topicInput } from "./shared";
import type { Stage } from "@/lib/domain/systems";

/**
 * 考试与评价: the documents a school produces each term. Every figure
 * a rule can work out is computed here, sent with the request and returned
 * beside the draft, so that no number in a draft depends on a model. Nothing
 * is saved, published or sent.
 */

/** How long an exam lasts, by stage, in minutes. A school's own length may differ. */
export const EXAM_MINUTES: Record<Stage, number> = { primary: 60, junior: 90, senior: 120 };

/** A question is weak when fewer than this share of the answers a rule could mark were right. */
const WEAK_BELOW = 0.7;

/** The five dimensions of the comprehensive quality evaluation, in the order the record lists them. */
const DIMENSIONS = ["思想品德", "学业水平", "身心健康", "艺术素养", "劳动与社会实践"];

/* --------------------------------------------------------------- blueprint */

/**
 * 双向细目表: the knowledge points, ability levels, question types, marks and
 * difficulty of an exam on the scope the teacher named. Shown to the teacher.
 */
export async function draftExamBlueprint(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草双向细目表");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("exam_blueprint", topicInput(cls, input));
  return audited(teacher, "exam_blueprint", result, cls.subject);
}

/* -------------------------------------------------------------- paper plan */

/**
 * 试卷结构设计: the parts of the paper on the scope the teacher named, with
 * the minutes each takes. The length of the exam is worked out by rule from
 * the stage and returned beside the draft.
 */
export async function draftExamPaperPlan(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "设计试卷结构");
  const cls = ownClass(teacher, input.classId);
  const examMinutes = EXAM_MINUTES[cls.stage];
  const result = await runFeature("exam_paper_plan", { ...topicInput(cls, input), examMinutes });
  const output = audited(teacher, "exam_paper_plan", result, cls.subject);
  return { ...output, figures: { examMinutes } };
}

/* ----------------------------------------------------------- score analysis */

/**
 * 成绩质量分析: what one piece of work shows about a class. The class's
 * figures are worked out by rule and returned beside the draft, which states
 * no figure of its own. No student's name or answer is sent.
 */
export async function draftScoreAnalysis(teacher: User, input: { assignmentId: string; notes: string }) {
  requireTeacher(teacher, "分析成绩");
  const assignment = ownAssignment(teacher, input.assignmentId);
  const stats = assignmentStats(assignment);
  if (stats.submitted === 0) throw new AiFeatureError("invalid", "还没有学生提交这份作业。");

  // The assignment's title and questions are the teacher's own words and may name a student.
  const clean = modelTextScrubber(teacher.schoolId);
  const result = await runFeature("score_analysis", {
    title: clean(assignment.title),
    subjectZh: assignment.subjectZh,
    stage: assignment.stageName,
    gradeLevel: assignment.gradeLevel,
    assigned: stats.assigned,
    submitted: stats.submitted,
    averagePct: stats.averagePct,
    medianPct: stats.medianPct,
    passRate: stats.passRate,
    excellenceRate: stats.excellenceRate,
    questions: stats.questions.map((question) => ({
      prompt: clean(question.prompt),
      points: question.points,
      correctRate: question.correctRate,
    })),
    notes: input.notes.trim().slice(0, LIMITS.notes),
  });
  const output = audited(teacher, "score_analysis", result, clean(assignment.title));
  return {
    ...output,
    figures: {
      assigned: stats.assigned,
      submitted: stats.submitted,
      averagePct: stats.averagePct,
      medianPct: stats.medianPct,
      passRate: stats.passRate,
      excellenceRate: stats.excellenceRate,
      questionCount: stats.questions.length,
      weakQuestionCount: stats.questions.filter((question) => question.correctRate !== null && question.correctRate < WEAK_BELOW).length,
    },
  };
}

/* -------------------------------------------------------------- exam review */

/**
 * 试卷讲评设计: the plan of the lesson that goes over a piece of work. The
 * questions to focus on are the weak ones by rule; what the marks show is
 * sent, never a student's name or answer.
 */
export async function draftExamReview(teacher: User, input: { assignmentId: string; notes: string }) {
  requireTeacher(teacher, "设计试卷讲评");
  const assignment = ownAssignment(teacher, input.assignmentId);
  const stats = assignmentStats(assignment);
  if (stats.submitted === 0) throw new AiFeatureError("invalid", "还没有学生提交这份作业。");

  const clean = modelTextScrubber(teacher.schoolId);
  const result = await runFeature("exam_review", {
    title: clean(assignment.title),
    subjectZh: assignment.subjectZh,
    stage: assignment.stageName,
    gradeLevel: assignment.gradeLevel,
    submitted: stats.submitted,
    averagePct: stats.averagePct,
    questions: stats.questions.map((question) => ({
      prompt: clean(question.prompt),
      type: question.type,
      points: question.points,
      correctRate: question.correctRate,
      commonWrong: question.commonWrong.map((entry) => ({ ...entry, answer: clean(entry.answer) })),
      discrimination: question.discrimination,
    })),
    notes: input.notes.trim().slice(0, LIMITS.notes),
  });
  const output = audited(teacher, "exam_review", result, clean(assignment.title));
  return {
    ...output,
    figures: {
      submitted: stats.submitted,
      weakQuestionCount: stats.questions.filter((question) => question.correctRate !== null && question.correctRate < WEAK_BELOW).length,
      averagePct: stats.averagePct,
    },
  };
}

/* ------------------------------------------------------------- holistic comment */

/**
 * 综合素质评价评语: a termly comment on one student of the teacher's class,
 * across the five dimensions. Only a dimension the record covers carries
 * evidence. The wording of the comment and the suggestion goes through the
 * same deterministic check as feedback, and the flags are returned beside
 * the draft. No mark, no comparison, no risk level, no cause.
 */
export async function draftHolisticComment(teacher: User, input: { classId: string; studentId: string; notes: string }) {
  requireTeacher(teacher, "起草综合素质评价评语");
  const student = ownStudent(teacher, input.classId, input.studentId);

  // What the record covers: work and approved feedback for 学业水平, attendance for 身心健康.
  const covered = DIMENSIONS.filter(
    (dimension) =>
      (dimension === "学业水平" && (student.work.turnedIn > 0 || student.feedback.length > 0)) ||
      (dimension === "身心健康" && student.attendance.days > 0),
  );

  const result = await runFeature("holistic_comment", {
    studentFirstName: student.firstName,
    stage: student.stage,
    gradeLevel: student.gradeLevel,
    attendance: student.attendance,
    work: { turnedIn: student.work.turnedIn, missing: student.work.missing },
    feedback: student.feedback,
    covered,
    notes: input.notes.trim().slice(0, LIMITS.notes),
  });

  const draft = result.data;
  const flags = [...findFeedbackFlagsZh(draft.comment), ...findFeedbackFlagsZh(draft.suggestion)];
  const data = { ...draft, comment: reviseFeedbackZh(draft.comment), suggestion: reviseFeedbackZh(draft.suggestion) };
  const output = audited(teacher, "holistic_comment", result, student.firstName, [...new Set(flags.map((flag) => flag.kind))]);
  return {
    ...output,
    data,
    flags,
    figures: {
      attendanceDays: student.attendance.days,
      presentDays: student.attendance.present,
      absentDays: student.attendance.absent,
      lateDays: student.attendance.late,
      excusedDays: student.attendance.excused,
      turnedIn: student.work.turnedIn,
      missing: student.work.missing,
      feedbackCount: student.feedback.length,
    },
  };
}

/* -------------------------------------------------------------- prep plan */

/**
 * 中高考备考计划: the plan for the last stretch before the entrance exam, in
 * the subject and for the exam the teacher named. Shown to the teacher.
 */
export async function draftExamPrepPlan(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草备考计划");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("exam_prep_plan", topicInput(cls, input));
  return audited(teacher, "exam_prep_plan", result, cls.subject);
}

/* ------------------------------------------------------------------ stress */

/**
 * 考前心理辅导: a session for students before or after an exam. The teacher
 * types the topic and notes only: the service reads no class and no student.
 */
export async function draftExamStress(teacher: User, input: { topic: string; notes: string }) {
  requireTeacher(teacher, "设计考前心理辅导活动");
  const topic = input.topic.trim();
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的主题。");
  const result = await runFeature("exam_stress", { topic, notes: input.notes.trim().slice(0, LIMITS.notes) });
  return audited(teacher, "exam_stress", result, topic.slice(0, 120));
}
