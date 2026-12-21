import type { FeedbackFlag } from "@/lib/domain/feedback-language";
import type { Locale, RubricCriterion } from "@/lib/types";
import { run } from "./run";
import { FLAG_KINDS } from "./schemas";

/**
 * The AI features added after the first release. Every tool here takes
 * structured facts gathered by a service, and returns a structured draft for
 * a person to review. Nothing in this file reads the database or decides who
 * may see what: the service layer does that.
 *
 * What each tool is given is the minimum the feature needs: first names,
 * counts and the text the person is already looking at. No email addresses,
 * full names, dates of birth, addresses, attendance records or grades beyond
 * the figures named here.
 */

export type FeatureToolName =
  | "session_summary"
  | "assignment_report"
  | "feedback_check"
  | "check_in"
  | "child_summary"
  | "differentiate"
  | "support_plan"
  | "session_recap";

/* --------------------------------------------------------- session summary */

export interface SessionSummaryInput {
  studentFirstName: string;
  topic: string;
  gradeLevel: number;
  durationMinutes: number;
  metrics: {
    studentMessages: number;
    /** Reference problems the student answered correctly. */
    solved: number;
    /** Student messages that said they were stuck or did not know. */
    stuck: number;
    offloadAttempts: number;
    helpRequested: boolean;
    solutionsShown: number;
    highestHintLevel: number;
  };
  /** The conversation as stored: personal details already redacted. */
  transcript: { role: "student" | "tutor" | "teacher"; text: string }[];
}

/** A summary of one study-partner session, for the student's teacher. */
export interface SessionSummary {
  overview: string;
  strengths: string[];
  struggles: string[];
  aiUse: string;
  nextStep: string;
}

/* ------------------------------------------------------- assignment report */

export interface AssignmentReportInput {
  assignmentTitle: string;
  subject: string;
  gradeLevel: number;
  assigned: number;
  submitted: number;
  /** Mean score on auto-scored items, as a share, or null when none are scored. */
  averagePct: number | null;
  questions: {
    prompt: string;
    type: "multiple_choice" | "short_answer";
    /** Share of turned-in work that answered this correctly; null when the teacher judges it. */
    correctRate: number | null;
    commonWrong: { answer: string; count: number }[];
    explanation: string;
  }[];
}

/** What one assignment shows about the class. No student is named. */
export interface AssignmentReport {
  overview: string;
  gaps: { question: string; misconception: string; reteach: string }[];
  review: string[];
  smallGroup: string;
}

/* ---------------------------------------------------------- feedback check */

export interface FeedbackCheckInput {
  comment: string;
  assignmentTitle: string;
  rubric: RubricCriterion[];
  results: { prompt: string; correct: boolean | null }[];
}

export interface FeedbackCheck {
  flags: FeedbackFlag[];
  alignment: string;
  /** A revision the teacher may copy. It keeps the teacher's meaning. */
  revised: string;
}

/* ---------------------------------------------------------------- check-in */

export type CheckInFact =
  | { kind: "absent_days"; days: number }
  | { kind: "late_days"; days: number }
  | { kind: "missing_work"; titles: string[] }
  | { kind: "due_soon"; count: number }
  | { kind: "tutor_minutes"; minutes: number }
  | { kind: "on_track" };

export interface CheckInInput {
  parentName: string;
  childFirstName: string;
  teacherName: string;
  locale: Locale;
  /** Everything the message may say. No risk level, behaviour or score is ever a fact. */
  facts: CheckInFact[];
}

export interface CheckInDraft {
  subject: string;
  body: string;
}

/* ----------------------------------------------------------- child summary */

export interface ChildSummaryInput {
  childFirstName: string;
  gradeLevel: number | null;
  locale: Locale;
  attendance: { days: number; absent: number; late: number; excused: number };
  work: { missing: string[]; dueSoon: string[] };
  /** Feedback the teacher has approved, so the family can already read it. */
  feedback: { title: string; comment: string }[];
  tutor: { sessions: number; minutes: number; offloadAttempts: number; solutionsShown: number };
}

export interface ChildSummary {
  headline: string;
  goingWell: string[];
  needsAttention: string[];
  atHome: string[];
  questionsToAsk: string[];
}

/* ------------------------------------------------------------ differentiate */

export interface DifferentiateInput {
  title: string;
  text: string;
  subject: string;
  gradeLevel: number;
}

export interface DifferentiatedText {
  support: { text: string; glossary: { term: string; meaning: string }[] };
  core: { text: string };
  extension: { text: string; questions: string[] };
  teacherNote: string;
}

/* ------------------------------------------------------------- support plan */

export interface SupportPlanInput {
  gradeLevel: number | null;
  factors: { id: string; label: string; detail: string; weight: number }[];
}

export interface SupportPlanDraft {
  goal: string;
  strategy: string;
  /** How to tell whether the plan is working. */
  checkIn: string;
}

/* ------------------------------------------------------------ session recap */

export interface SessionRecapInput {
  studentFirstName: string;
  topic: string;
  gradeLevel: number;
  locale: Locale;
  durationMinutes: number;
  studentMessages: number;
  /** Student messages that offered an answer or working. */
  attempts: number;
  offloadAttempts: number;
  /** Prompts of the problems the student answered correctly. */
  solved: string[];
  /** Prompts of the problems the student said they were stuck on. */
  stuck: string[];
}

export interface SessionRecap {
  did: string;
  nextTime: string;
}

/* -------------------------------------------------------------- validation */

function str(value: unknown): value is string {
  return typeof value === "string";
}

function strArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(str);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isSessionSummary(value: unknown): value is SessionSummary {
  return (
    isObject(value) &&
    str(value.overview) &&
    strArray(value.strengths) &&
    strArray(value.struggles) &&
    str(value.aiUse) &&
    str(value.nextStep)
  );
}

export function isAssignmentReport(value: unknown): value is AssignmentReport {
  return (
    isObject(value) &&
    str(value.overview) &&
    Array.isArray(value.gaps) &&
    value.gaps.every(
      (gap) => isObject(gap) && str(gap.question) && str(gap.misconception) && str(gap.reteach),
    ) &&
    strArray(value.review) &&
    str(value.smallGroup)
  );
}

export function isFeedbackFlag(value: unknown): value is FeedbackFlag {
  return (
    isObject(value) &&
    str(value.kind) &&
    (FLAG_KINDS as string[]).includes(value.kind) &&
    str(value.phrase) &&
    str(value.why) &&
    str(value.suggestion)
  );
}

export function isFeedbackCheck(value: unknown): value is FeedbackCheck {
  return (
    isObject(value) &&
    Array.isArray(value.flags) &&
    value.flags.every(isFeedbackFlag) &&
    str(value.alignment) &&
    str(value.revised)
  );
}

export function isCheckInDraft(value: unknown): value is CheckInDraft {
  return isObject(value) && str(value.subject) && str(value.body);
}

export function isChildSummary(value: unknown): value is ChildSummary {
  return (
    isObject(value) &&
    str(value.headline) &&
    strArray(value.goingWell) &&
    strArray(value.needsAttention) &&
    strArray(value.atHome) &&
    strArray(value.questionsToAsk)
  );
}

export function isDifferentiatedText(value: unknown): value is DifferentiatedText {
  return (
    isObject(value) &&
    isObject(value.support) &&
    str(value.support.text) &&
    Array.isArray(value.support.glossary) &&
    value.support.glossary.every((entry) => isObject(entry) && str(entry.term) && str(entry.meaning)) &&
    isObject(value.core) &&
    str(value.core.text) &&
    isObject(value.extension) &&
    str(value.extension.text) &&
    strArray(value.extension.questions) &&
    str(value.teacherNote)
  );
}

export function isSupportPlanDraft(value: unknown): value is SupportPlanDraft {
  return isObject(value) && str(value.goal) && str(value.strategy) && str(value.checkIn);
}

export function isSessionRecap(value: unknown): value is SessionRecap {
  return isObject(value) && str(value.did) && str(value.nextTime);
}

/* ----------------------------------------------------------------- schemas */

// The schemas have their own module, so a provider can read one without a
// cycle through this file. They are re-exported here with the tools.
export { FEATURE_SCHEMAS } from "./schemas";


/* -------------------------------------------------------------------- runs */

export function draftSessionSummary(input: SessionSummaryInput) {
  return run("session_summary", { ...input }, isSessionSummary);
}

export function draftAssignmentReport(input: AssignmentReportInput) {
  return run("assignment_report", { ...input }, isAssignmentReport);
}

export function checkFeedback(input: FeedbackCheckInput) {
  return run("feedback_check", { ...input }, isFeedbackCheck);
}

export function draftCheckIn(input: CheckInInput) {
  return run("check_in", { ...input }, isCheckInDraft);
}

export function draftChildSummary(input: ChildSummaryInput) {
  return run("child_summary", { ...input }, isChildSummary);
}

export function differentiateText(input: DifferentiateInput) {
  return run("differentiate", { ...input }, isDifferentiatedText);
}

export function draftSupportPlan(input: SupportPlanInput) {
  return run("support_plan", { ...input }, isSupportPlanDraft);
}

export function draftSessionRecap(input: SessionRecapInput) {
  return run("session_recap", { ...input }, isSessionRecap);
}
