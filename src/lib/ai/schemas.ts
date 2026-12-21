import type { FeedbackFlagKind } from "@/lib/domain/feedback-language";
import type { BuiltInToolName } from "./tools";
import type { FeatureToolName } from "./feature-tools";

/**
 * JSON schemas for structured model output. They live in their own module so
 * that a provider can read a tool's schema without importing the tool runner,
 * which imports the providers: that would be a cycle. Every property is
 * required and no object takes extra properties.
 */

export const FLAG_KINDS: FeedbackFlagKind[] = [
  "deficit_language",
  "label",
  "comparison",
  "absolute",
  "tone",
  "clarity",
];

/** JSON schemas for structured output. Every property is required. */
export const TOOL_SCHEMAS: Record<BuiltInToolName, Record<string, unknown>> = {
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

const strings = { type: "array", items: { type: "string" } } as const;

/** JSON schemas for structured output. Every property is required. */
export const FEATURE_SCHEMAS: Record<FeatureToolName, Record<string, unknown>> = {
  session_summary: {
    type: "object",
    additionalProperties: false,
    required: ["overview", "strengths", "struggles", "aiUse", "nextStep"],
    properties: {
      overview: { type: "string" },
      strengths: strings,
      struggles: strings,
      aiUse: { type: "string" },
      nextStep: { type: "string" },
    },
  },
  assignment_report: {
    type: "object",
    additionalProperties: false,
    required: ["overview", "gaps", "review", "smallGroup"],
    properties: {
      overview: { type: "string" },
      gaps: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["question", "misconception", "reteach"],
          properties: {
            question: { type: "string" },
            misconception: { type: "string" },
            reteach: { type: "string" },
          },
        },
      },
      review: strings,
      smallGroup: { type: "string" },
    },
  },
  feedback_check: {
    type: "object",
    additionalProperties: false,
    required: ["flags", "alignment", "revised"],
    properties: {
      flags: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["kind", "phrase", "why", "suggestion"],
          properties: {
            kind: { type: "string", enum: FLAG_KINDS },
            phrase: { type: "string" },
            why: { type: "string" },
            suggestion: { type: "string" },
          },
        },
      },
      alignment: { type: "string" },
      revised: { type: "string" },
    },
  },
  check_in: {
    type: "object",
    additionalProperties: false,
    required: ["subject", "body"],
    properties: { subject: { type: "string" }, body: { type: "string" } },
  },
  child_summary: {
    type: "object",
    additionalProperties: false,
    required: ["headline", "goingWell", "needsAttention", "atHome", "questionsToAsk"],
    properties: {
      headline: { type: "string" },
      goingWell: strings,
      needsAttention: strings,
      atHome: strings,
      questionsToAsk: strings,
    },
  },
  differentiate: {
    type: "object",
    additionalProperties: false,
    required: ["support", "core", "extension", "teacherNote"],
    properties: {
      support: {
        type: "object",
        additionalProperties: false,
        required: ["text", "glossary"],
        properties: {
          text: { type: "string" },
          glossary: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["term", "meaning"],
              properties: { term: { type: "string" }, meaning: { type: "string" } },
            },
          },
        },
      },
      core: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: { text: { type: "string" } },
      },
      extension: {
        type: "object",
        additionalProperties: false,
        required: ["text", "questions"],
        properties: { text: { type: "string" }, questions: strings },
      },
      teacherNote: { type: "string" },
    },
  },
  support_plan: {
    type: "object",
    additionalProperties: false,
    required: ["goal", "strategy", "checkIn"],
    properties: {
      goal: { type: "string" },
      strategy: { type: "string" },
      checkIn: { type: "string" },
    },
  },
  session_recap: {
    type: "object",
    additionalProperties: false,
    required: ["did", "nextTime"],
    properties: { did: { type: "string" }, nextTime: { type: "string" } },
  },
};
