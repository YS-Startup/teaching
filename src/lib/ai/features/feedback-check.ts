import type { FeedbackFlag } from "@/lib/domain/feedback-language";
import { findFeedbackFlags, reviseFeedback } from "@/lib/domain/feedback-language";
import type { RubricCriterion } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";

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

export const FLAG_KINDS = [
  "deficit_language",
  "label",
  "comparison",
  "absolute",
  "tone",
  "clarity",
] as const;

export function isFeedbackFlag(value: unknown): value is FeedbackFlag {
  return (
    isObject(value) &&
    hasKeys(value, ["kind", "phrase", "why", "suggestion"]) &&
    str(value.kind) &&
    (FLAG_KINDS as readonly string[]).includes(value.kind) &&
    str(value.phrase) &&
    str(value.why) &&
    str(value.suggestion)
  );
}

export function isFeedbackCheck(value: unknown): value is FeedbackCheck {
  return (
    isObject(value) &&
    hasKeys(value, ["flags", "alignment", "revised"]) &&
    Array.isArray(value.flags) &&
    value.flags.every(isFeedbackFlag) &&
    str(value.alignment) &&
    str(value.revised)
  );
}

const STOP_WORDS = new Set(["the", "and", "for", "with", "that", "this", "from", "shows", "show", "each", "not", "only"]);

function contentWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length >= 4 && !STOP_WORDS.has(word));
}

function demo(p: FeedbackCheckInput): FeedbackCheck {
  const comment = asString(p.comment);
  const flags: FeedbackFlag[] = findFeedbackFlags(comment);
  const rubric = Array.isArray(p.rubric) ? p.rubric : [];
  const results = Array.isArray(p.results) ? p.results : [];
  const lower = comment.toLowerCase();

  const covered = rubric.filter((criterion) =>
    contentWords(asString(criterion.criterion)).some((word) => lower.includes(word)),
  ).length;
  const right = results.filter((item) => item.correct === true).length;
  const wrong = results.filter((item) => item.correct === false).length;
  const review = results.filter((item) => item.correct === null).length;

  const parts = [`The work shows ${right} correct, ${wrong} to revisit and ${review} for the teacher to judge.`];
  if (rubric.length > 0) {
    parts.push(`The comment speaks to ${covered} of ${rubric.length} rubric criteria.`);
  }

  return { flags, alignment: parts.join(" "), revised: flags.length > 0 ? reviseFeedback(comment) : comment };
}

export const feedbackCheck = defineFeature("feedback_check", {
  schema: {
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
            kind: { type: "string", enum: [...FLAG_KINDS] },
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
  instruction:
    "Review a teacher's draft feedback before it is released to a student. Flag deficit language, labels, comparisons with other students, absolutes such as always and never, a reprimanding tone, and anything the results do not support. For each flag quote the phrase, say why it matters and suggest a replacement. Then say how the comment fits the rubric, and give a revised comment that keeps the teacher's meaning and every fact. If nothing needs flagging, return an empty flags list and the comment unchanged.",
  validate: isFeedbackCheck,
  demo,
  sample: {
    comment: "Maya is careless and always rushes. She failed to show her working.",
    assignmentTitle: "Equivalent fractions",
    rubric: [
      { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
      { id: "working", criterion: "Working shown", lookFor: "Shows each step, not only the result." },
    ],
    results: [
      { prompt: "Which fraction is equivalent to 2/3?", correct: false },
      { prompt: "What is 1/2 + 1/4?", correct: true },
      { prompt: "Explain why 2/4 equals 1/2.", correct: null },
    ],
  },
});
