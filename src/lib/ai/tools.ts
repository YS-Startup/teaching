import { getAiProvider } from "./providers";
import type {
  Audience,
  Locale,
  Question,
  RubricCriterion,
} from "@/lib/types";

/**
 * Teacher, leader and parent tools. Every result is a draft for a person to
 * review. Each tool has an input type, an output type, a JSON schema for
 * structured model output, and a validator that checks the model's result.
 */

export type ToolName =
  | "lesson_plan"
  | "quiz"
  | "feedback"
  | "improve_message"
  | "translate"
  | "explain"
  | "announcement";

export const TOOL_LABELS: Record<ToolName, string> = {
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

export interface ToolOutput<T> {
  data: T;
  provider: "demo" | "claude";
  model: string;
  /** True when the configured provider failed and the offline provider stepped in. */
  fallback: boolean;
  aiGenerated: true;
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

/** JSON schemas for structured output. Every property is required. */
export const TOOL_SCHEMAS: Record<ToolName, Record<string, unknown>> = {
  lesson_plan: {
    type: "object",
    additionalProperties: false,
    required: ["title", "objective", "materials", "warmUp", "activities", "differentiation", "exitTicket"],
    properties: {
      title: { type: "string" },
      objective: { type: "string" },
      materials: { type: "array", items: { type: "string" } },
      warmUp: { type: "string" },
      activities: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["minutes", "title", "description"],
          properties: {
            minutes: { type: "integer" },
            title: { type: "string" },
            description: { type: "string" },
          },
        },
      },
      differentiation: {
        type: "object",
        additionalProperties: false,
        required: ["support", "extension"],
        properties: { support: { type: "string" }, extension: { type: "string" } },
      },
      exitTicket: { type: "string" },
    },
  },
  quiz: {
    type: "object",
    additionalProperties: false,
    required: ["title", "description", "questions", "rubric"],
    properties: {
      title: { type: "string" },
      description: { type: "string" },
      questions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "type", "prompt", "points", "options", "correctIndex", "acceptedAnswers", "hint", "explanation"],
          properties: {
            id: { type: "string" },
            type: { type: "string", enum: ["multiple_choice", "short_answer"] },
            prompt: { type: "string" },
            points: { type: "integer" },
            options: { type: "array", items: { type: "string" } },
            correctIndex: { type: ["integer", "null"] },
            acceptedAnswers: { type: "array", items: { type: "string" } },
            hint: { type: "string" },
            explanation: { type: "string" },
          },
        },
      },
      rubric: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "criterion", "lookFor"],
          properties: {
            id: { type: "string" },
            criterion: { type: "string" },
            lookFor: { type: "string" },
          },
        },
      },
    },
  },
  feedback: {
    type: "object",
    additionalProperties: false,
    required: ["strengths", "nextSteps", "comment"],
    properties: {
      strengths: { type: "string" },
      nextSteps: { type: "string" },
      comment: { type: "string" },
    },
  },
  improve_message: {
    type: "object",
    additionalProperties: false,
    required: ["text", "changes"],
    properties: {
      text: { type: "string" },
      changes: { type: "array", items: { type: "string" } },
    },
  },
  translate: {
    type: "object",
    additionalProperties: false,
    required: ["text", "targetLocale", "machine", "available"],
    properties: {
      text: { type: "string" },
      targetLocale: { type: "string", enum: ["en", "es", "zh"] },
      machine: { type: "boolean", enum: [true] },
      available: { type: "boolean" },
    },
  },
  explain: {
    type: "object",
    additionalProperties: false,
    required: ["explanation", "examples", "questionsToAsk"],
    properties: {
      explanation: { type: "string" },
      examples: { type: "array", items: { type: "string" } },
      questionsToAsk: { type: "array", items: { type: "string" } },
    },
  },
  announcement: {
    type: "object",
    additionalProperties: false,
    required: ["title", "body"],
    properties: { title: { type: "string" }, body: { type: "string" } },
  },
};

export class AiToolError extends Error {}

async function run<T>(
  tool: ToolName,
  payload: Record<string, unknown>,
  isValid: (value: unknown) => value is T,
): Promise<ToolOutput<T>> {
  const configured = getAiProvider();
  try {
    const result = await configured.runTool(tool, payload);
    if (!isValid(result.data)) {
      throw new AiToolError(`${tool}: provider returned an unexpected shape`);
    }
    return {
      data: result.data,
      provider: configured.name,
      model: result.model,
      fallback: false,
      aiGenerated: true,
    };
  } catch (error) {
    if (configured.name === "demo") throw error;
    // A configured provider failed. Fall back so the teacher still gets a draft.
    const { demoProvider } = await import("./providers/demo");
    const result = await demoProvider.runTool(tool, payload);
    if (!isValid(result.data)) throw new AiToolError(`${tool}: fallback returned an unexpected shape`);
    return {
      data: result.data,
      provider: "demo",
      model: result.model,
      fallback: true,
      aiGenerated: true,
    };
  }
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
