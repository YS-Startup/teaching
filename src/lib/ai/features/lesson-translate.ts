import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, asStringArray, hasKeys, isObject, str, strArray, strings } from "./shared";

export interface LessonTranslateInput {
  lessonId: string;
  title: string;
  body: string[];
  question: string;
  options: string[];
  targetLocale: Locale;
}

export interface LessonTranslation {
  title: string;
  body: string[];
  question: string;
  options: string[];
  /** False when the offline provider has no translation; the English text is then returned. */
  available: boolean;
}

export function isLessonTranslation(value: unknown): value is LessonTranslation {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "body", "question", "options", "available"]) &&
    str(value.title) &&
    strArray(value.body) &&
    str(value.question) &&
    strArray(value.options) &&
    typeof value.available === "boolean"
  );
}

function demo(p: LessonTranslateInput): LessonTranslation {
  // The offline provider holds no translation of the lessons.
  return {
    title: asString(p.title),
    body: asStringArray(p.body),
    question: asString(p.question),
    options: asStringArray(p.options),
    available: false,
  };
}

export const lessonTranslate = defineFeature("lesson_translate", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "body", "question", "options", "available"],
    properties: {
      title: { type: "string" },
      body: strings,
      question: { type: "string" },
      options: strings,
      available: { type: "boolean" },
    },
  },
  instruction:
    "Translate one AI literacy lesson for a student into the target language (en is English, es is Spanish, zh is Simplified Chinese). Translate the title, every paragraph, the check question and every option. Keep the meaning, keep the order of the options, and do not add or remove anything. Set available to true when you have translated the lesson.",
  validate: isLessonTranslation,
  demo,
  sample: {
    lessonId: "what-is-ai",
    title: "What AI is, and what it is not",
    body: ["AI stands for artificial intelligence.", "AI does not think or feel the way you do."],
    question: "Which statement is true?",
    options: ["AI is a person who answers your questions", "AI is software that predicts answers from patterns"],
    targetLocale: "es",
  },
});
