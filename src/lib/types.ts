/** Shared types used across the server, the client and the tests. */

export type Role = "student" | "teacher" | "parent" | "leader";
export const ROLES: Role[] = ["student", "teacher", "parent", "leader"];

export type Locale = "en" | "es" | "zh";
export const LOCALES: Locale[] = ["en", "es", "zh"];
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  es: "Español",
  zh: "中文",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as string[]).includes(value);
}

export interface User {
  id: string;
  schoolId: string;
  email: string;
  name: string;
  role: Role;
  gradeLevel: number | null;
  locale: Locale;
}

export interface SchoolPolicy {
  /** The school system the school runs on; see `src/lib/domain/systems`. */
  system: string;
  /** Grades whose students may start AI tutor sessions. */
  tutorEnabledGrades: number[];
  defaultSessionLimitMinutes: number;
  /** Days to keep tutor transcripts. */
  retentionDays: number;
  safeguardingLeadName: string;
  safeguardingLeadEmail: string;
  aiEnabled: boolean;
  approvedStatement: string;
}

export type QuestionType = "multiple_choice" | "short_answer";

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  points: number;
  options?: string[];
  /** Only for multiple choice. Never sent to students. */
  correctIndex?: number;
  /** Only for short answer. Never sent to students. */
  acceptedAnswers?: string[];
  hint?: string;
  workedStep?: string;
  /** Never sent to students before they submit. */
  explanation?: string;
}

export interface RubricCriterion {
  id: string;
  criterion: string;
  lookFor: string;
}

export type AssignmentStatus = "draft" | "published";
export type SubmissionStatus = "assigned" | "submitted" | "graded";
export type FeedbackStatus = "none" | "draft" | "approved";

export interface SpaceGuardrails {
  /** The tutor must not state a final answer. */
  noDirectAnswers: boolean;
  /** A full worked solution may be shown after a genuine attempt. */
  workedExampleAfterAttempt: boolean;
  /** 1 = questions only, 2 = hints, 3 = worked steps. */
  maxHintLevel: 1 | 2 | 3;
}

/** Reference content a space's tutor can coach around. */
export interface SpaceProblem {
  id: string;
  prompt: string;
  keywords: string[];
  hints: string[];
  steps: string[];
  answer: string;
}

export type AttendanceStatus = "present" | "absent" | "late" | "excused";
export type RiskLevel = "on_track" | "watch" | "concern";
export type AlertSeverity = "low" | "high";
export type AlertStatus = "open" | "acknowledged" | "resolved";
export type AlertCategory =
  | "self_harm"
  | "distress"
  | "bullying"
  | "harmful_content"
  | "personal_information"
  | "personal_relationship"
  | "off_task";
export type SessionStatus = "active" | "ended" | "limit_reached";
export type MessageRole = "student" | "tutor" | "teacher" | "system";
export type Audience = "all" | "parents" | "teachers" | "students";

export const UNDER_13_GRADE = 7; // grades 7 and below are treated as under 13 for consent
export function requiresConsent(gradeLevel: number | null): boolean {
  return gradeLevel !== null && gradeLevel <= UNDER_13_GRADE;
}

/** Longest AI-use statement a student may attach to a submission, in characters. */
export const AI_USE_NOTE_MAX = 500;

export type FormStatus = "draft" | "published" | "closed";
export type FormAudience = "school" | "grade" | "class";

/** One question or statement on a form. Ids are assigned in order: f1, f2, … */
export interface FormField {
  id: string;
  label: string;
  type: "text" | "checkbox";
  required: boolean;
}
