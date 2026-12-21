import type {
  Audience,
  Locale,
  Question,
  RubricCriterion,
} from "@/lib/types";
import type { FeatureToolName } from "./feature-tools";
import { run, type ToolOutput } from "./run";

/**
 * Teacher, leader and parent tools. Every result is a draft for a person to
 * review. Each tool has an input type, an output type, a JSON schema for
 * structured model output, and a validator that checks the model's result.
 */

// The schemas and the runner have their own modules, so a provider can read a
// schema without a cycle through this file. They are re-exported here because
// this is where the tools are defined.
export { TOOL_SCHEMAS } from "./schemas";
export { AiToolError, run, type ToolOutput } from "./run";

export type BuiltInToolName =
  | "lesson_plan"
  | "quiz"
  | "feedback"
  | "improve_message"
  | "translate"
  | "explain"
  | "announcement";

/** Every tool a provider can run: the seven built in here, and the feature tools. */
export type ToolName = BuiltInToolName | FeatureToolName;

export const TOOL_LABELS: Record<BuiltInToolName, string> = {
  lesson_plan: "Lesson plan draft",
  quiz: "Quiz draft",
  feedback: "Feedback draft",
  improve_message: "Message improvement",
  translate: "Translation",
  explain: "Plain-language explanation",
  announcement: "Announcement draft",
};

export interface LessonPlanInput {
  topic: string;
  subject: string;
  gradeLevel: number;
  durationMinutes: number;
  notes: string;
}

export interface LessonPlanDraft {
  title: string;
  objective: string;
  materials: string[];
  warmUp: string;
  activities: { minutes: number; title: string; description: string }[];
  differentiation: { support: string; extension: string };
  exitTicket: string;
}

export interface QuizInput {
  topic: string;
  subject: string;
  gradeLevel: number;
  questionCount: number;
  notes: string;
}

export interface QuizDraft {
  title: string;
  description: string;
  questions: Question[];
  rubric: RubricCriterion[];
}

export interface FeedbackInput {
  studentFirstName: string;
  assignmentTitle: string;
  questions: Question[];
  answers: Record<string, string>;
  score: number | null;
  maxScore: number | null;
  rubric: RubricCriterion[];
  gradeLevel: number;
}

export interface FeedbackDraft {
  strengths: string;
  nextSteps: string;
  /** The full comment a teacher can edit and approve. */
  comment: string;
}

export interface ImproveMessageInput {
  draft: string;
  audience: string;
  tone: string;
}

export interface ImprovedMessage {
  text: string;
  changes: string[];
}

export interface TranslateInput {
  text: string;
  targetLocale: Locale;
}

export interface Translation {
  text: string;
  targetLocale: Locale;
  /** Machine translation always: a person should review it before it matters. */
  machine: true;
  /** False when the offline provider has no translation for this text. */
  available: boolean;
}

export interface ExplainInput {
  text: string;
  locale: Locale;
}

export interface Explanation {
  explanation: string;
  examples: string[];
  questionsToAsk: string[];
}

export interface AnnouncementInput {
  topic: string;
  details: string;
  audience: Audience;
}

export interface AnnouncementDraft {
  title: string;
  body: string;
}

function str(value: unknown): value is string {
  return typeof value === "string";
}

function strArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(str);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isLessonPlanDraft(value: unknown): value is LessonPlanDraft {
  if (!isObject(value)) return false;
  return (
    str(value.title) &&
    str(value.objective) &&
    strArray(value.materials) &&
    str(value.warmUp) &&
    Array.isArray(value.activities) &&
    value.activities.every(
      (a) => isObject(a) && typeof a.minutes === "number" && str(a.title) && str(a.description),
    ) &&
    isObject(value.differentiation) &&
    str(value.differentiation.support) &&
    str(value.differentiation.extension) &&
    str(value.exitTicket)
  );
}

export function isQuizDraft(value: unknown): value is QuizDraft {
  if (!isObject(value)) return false;
  if (!str(value.title) || !str(value.description) || !Array.isArray(value.questions)) return false;
  if (!Array.isArray(value.rubric)) return false;
  const questionsOk = value.questions.every((q) => {
    if (!isObject(q)) return false;
    if (!str(q.id) || !str(q.prompt) || typeof q.points !== "number") return false;
    if (q.type === "multiple_choice") {
      return (
        strArray(q.options) &&
        q.options.length >= 2 &&
        typeof q.correctIndex === "number" &&
        Number.isInteger(q.correctIndex) &&
        q.correctIndex >= 0 &&
        q.correctIndex < q.options.length
      );
    }
    // An empty accepted list means the item is judged by the teacher, not by a rule.
    if (q.type === "short_answer") return strArray(q.acceptedAnswers);
    return false;
  });
  const rubricOk = value.rubric.every(
    (r) => isObject(r) && str(r.id) && str(r.criterion) && str(r.lookFor),
  );
  return questionsOk && rubricOk;
}

export function isFeedbackDraft(value: unknown): value is FeedbackDraft {
  return isObject(value) && str(value.strengths) && str(value.nextSteps) && str(value.comment);
}

export function isImprovedMessage(value: unknown): value is ImprovedMessage {
  return isObject(value) && str(value.text) && strArray(value.changes);
}

export function isTranslation(value: unknown): value is Translation {
  return (
    isObject(value) &&
    str(value.text) &&
    str(value.targetLocale) &&
    value.machine === true &&
    typeof value.available === "boolean"
  );
}

export function isExplanation(value: unknown): value is Explanation {
  return (
    isObject(value) &&
    str(value.explanation) &&
    strArray(value.examples) &&
    strArray(value.questionsToAsk)
  );
}

export function isAnnouncementDraft(value: unknown): value is AnnouncementDraft {
  return isObject(value) && str(value.title) && str(value.body);
}

export function draftLessonPlan(input: LessonPlanInput): Promise<ToolOutput<LessonPlanDraft>> {
  return run("lesson_plan", { ...input }, isLessonPlanDraft);
}

export function draftQuiz(input: QuizInput): Promise<ToolOutput<QuizDraft>> {
  return run("quiz", { ...input }, isQuizDraft);
}

export function draftFeedback(input: FeedbackInput): Promise<ToolOutput<FeedbackDraft>> {
  return run("feedback", { ...input }, isFeedbackDraft);
}

export function improveMessage(input: ImproveMessageInput): Promise<ToolOutput<ImprovedMessage>> {
  return run("improve_message", { ...input }, isImprovedMessage);
}

export function translateText(input: TranslateInput): Promise<ToolOutput<Translation>> {
  return run("translate", { ...input }, isTranslation);
}

export function explainText(input: ExplainInput): Promise<ToolOutput<Explanation>> {
  return run("explain", { ...input }, isExplanation);
}

export function draftAnnouncement(input: AnnouncementInput): Promise<ToolOutput<AnnouncementDraft>> {
  return run("announcement", { ...input }, isAnnouncementDraft);
}
