import type { RubricCriterion } from "@/lib/types";
import { defineFeature } from "./define";
import { asNumber, asString, hasKeys, isObject, str } from "./shared";
import { readRubric } from "./reteach-practice";

export const SCORE_CONFIDENCE = ["low", "medium", "high"] as const;
export type ScoreConfidence = (typeof SCORE_CONFIDENCE)[number];

export interface ShortAnswerScoreInput {
  /** The question the student answered. */
  prompt: string;
  /** The points the question is worth. */
  points: number;
  /** The student's answer, as written. */
  answer: string;
  rubric: RubricCriterion[];
  gradeLevel: number;
}

export interface ShortAnswerScoreDraft {
  suggestedPoints: number;
  maxPoints: number;
  /** Why the suggestion was made, in words a teacher can check. */
  reason: string;
  /** What the answer does not show, or "" when nothing is missing. */
  missing: string;
  confidence: ScoreConfidence;
}

export function isShortAnswerScoreDraft(value: unknown): value is ShortAnswerScoreDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["suggestedPoints", "maxPoints", "reason", "missing", "confidence"]) &&
    typeof value.suggestedPoints === "number" &&
    Number.isFinite(value.suggestedPoints) &&
    typeof value.maxPoints === "number" &&
    Number.isFinite(value.maxPoints) &&
    str(value.reason) &&
    str(value.missing) &&
    str(value.confidence) &&
    (SCORE_CONFIDENCE as readonly string[]).includes(value.confidence)
  );
}

const WORKING =
  /\b(because|so|then|first|next|since|therefore|step|steps|divided|multiplied|added|subtracted|rewrote|changed|put|used|counted|drew)\b|[=+\-×÷]/i;

function demo(p: ShortAnswerScoreInput): ShortAnswerScoreDraft {
  const maxPoints = Math.max(1, asNumber(p.points, 1));
  const answer = asString(p.answer).trim();
  const rubric = readRubric(p.rubric);
  const words = answer.split(/\s+/).filter(Boolean);
  const showsWorking = words.length >= 3 && WORKING.test(answer);
  const needsWorking = rubric.some((criterion) => /step|working|show|explain|own words|reason|justif/i.test(criterion.lookFor));

  if (showsWorking) {
    return {
      suggestedPoints: maxPoints,
      maxPoints,
      reason:
        "The answer shows working or an explanation, so it speaks to the rubric. The offline provider was not given the answer key, so it cannot tell whether the result is right: check that yourself.",
      missing: "",
      confidence: "medium",
    };
  }
  return {
    suggestedPoints: maxPoints / 2,
    maxPoints,
    reason: needsWorking
      ? "The answer gives a result but no working or explanation, and the rubric asks for both. The offline provider was not given the answer key, so it cannot tell whether the result is right."
      : "The answer is a bare result. The offline provider was not given the answer key, so it cannot tell whether it is right.",
    missing: needsWorking ? "The steps, or a sentence saying how the answer was reached." : "",
    confidence: "low",
  };
}

export const shortAnswerScore = defineFeature("short_answer_score", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["suggestedPoints", "maxPoints", "reason", "missing", "confidence"],
    properties: {
      suggestedPoints: { type: "number" },
      maxPoints: { type: "number" },
      reason: { type: "string" },
      missing: { type: "string" },
      confidence: { type: "string", enum: [...SCORE_CONFIDENCE] },
    },
  },
  instruction:
    "Suggest a score for one short answer that a marking rule could not mark. Judge the answer against the rubric and the question only. suggestedPoints is a number from 0 up to maxPoints, which is the points the question is worth. In reason, say in one or two sentences what in the answer supports the score, and name the criterion it meets or does not meet. In missing, say what the answer does not show, or leave it empty when nothing is missing. confidence is high only when the answer plainly meets or plainly fails the rubric, medium when the judgement is likely, and low when the answer could be read either way or the question is open-ended. You are not given the answer key and you are not given the student's name: do not guess what the right answer is, and write nothing about the student as a person. Write in English.",
  validate: isShortAnswerScoreDraft,
  demo,
  sample: {
    prompt: "Solve 3x = 21. Write just the number.",
    points: 2,
    answer: "I divided 21 by 3 and got 7",
    rubric: [
      { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
      { id: "working", criterion: "Working shown", lookFor: "Shows each step, not only the result." },
      { id: "accuracy", criterion: "Accuracy", lookFor: "Computes or names correctly." },
    ],
    gradeLevel: 7,
  },
});
