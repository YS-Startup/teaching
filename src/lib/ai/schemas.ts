import type { FeedbackFlagKind } from "@/lib/domain/feedback-language";
import { FEATURES, type FeatureToolName } from "./features";

/**
 * JSON schemas for structured model output. A feature's schema lives with the
 * feature, in `src/lib/ai/features`; this module collects them for the
 * providers, and holds the schemas of the seven built-in tools. Every property
 * is required and no object takes extra properties.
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
export const TOOL_SCHEMAS: Record<string, Record<string, unknown>> = {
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

function featureSchemas(): Record<FeatureToolName, Record<string, unknown>> {
  const schemas = {} as Record<FeatureToolName, Record<string, unknown>>;
  for (const name of Object.keys(FEATURES) as FeatureToolName[]) {
    schemas[name] = FEATURES[name].schema;
  }
  return schemas;
}

/** JSON schemas for structured output, one per feature. Every property is required. */
export const FEATURE_SCHEMAS = featureSchemas();
