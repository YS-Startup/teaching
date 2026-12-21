import type { SpaceGuardrails } from "@/lib/types";

/**
 * The hint ladder. The tutor moves one step at a time, and only when the
 * student has done something to earn it.
 *
 *   0  no attempt yet      -> ask what they have tried (no content given)
 *   1  attempt made        -> a hint that narrows the problem
 *   2  hint tried          -> a worked step, not the final answer
 *   3  step tried          -> confirm the result; show the full solution only
 *                             if the space allows it after a genuine attempt
 */
export type ScaffoldLevel = 0 | 1 | 2 | 3;

export interface ScaffoldInput {
  previousLevel: ScaffoldLevel;
  message: string;
  guardrails: SpaceGuardrails;
  answerSeeking: boolean;
  /** True when the message states an answer or shows working. */
  attempt?: boolean;
  /** True when the tutor's last message ended with a question, so a short reply reads as an answer. */
  tutorAskedQuestion?: boolean;
}

export interface ScaffoldDecision {
  level: ScaffoldLevel;
  reason: "attempt" | "no_attempt" | "answer_seeking" | "cap" | "stays";
}

/** Phrases that show the student is offering their own thinking or answer. */
export const STRONG_MARKERS =
  /\b(?:i think|i got|i tried|i did|i get|i found|my answer|because|equals?|would it be|maybe|is it)\b|[=]/i;
/** A number with an operator, such as 2/4 + 1/4 or 3 x 4. */
const NUMERIC = /\d\s*(?:\/|\+|-|×|\*|÷|x)\s*\d|\b\d+\s*(?:and|plus|minus|times|divided)\b/i;
export const QUESTION_START =
  /^\s*(?:what|how|why|when|where|who|which|can|could|should|would|do|does|did|is|are|will)\b/i;
const BARE_NUMBER = /^\s*-?\d+(?:\.\d+)?(?:\s*\/\s*\d+)?\s*$/;
/** Ends with a question mark, allowing a closing quote or bracket. */
export const ENDS_WITH_QUESTION = /\?\s*["'”’)\]]*\s*$/;

/** "I don't know" and similar: not attempts, even after a question. */
const STUCK = /\b(?:i don'?t know|idk|no idea|i(?:'m| am) stuck|i don'?t get it|i(?:'m| am) confused|not sure|i need help|can you help)\b/i;

/** Does the message say the student is stuck, or that they do not know? */
export function saysStuck(message: string): boolean {
  return STUCK.test(message);
}

/**
 * Does the message show an attempt: a stated answer, working, or reasoning?
 * Asking a question ("What is 1/2 + 1/4?") is not an attempt, even though it
 * contains numbers. After the tutor asks a question, a short statement such as
 * "Producers" counts as the student's answer.
 */
export function looksLikeAttempt(message: string, tutorAskedQuestion = false): boolean {
  const text = message.trim();
  if (text.length < 2) return false;
  if (STUCK.test(text) && !text.includes("=")) return false;
  if (STRONG_MARKERS.test(text)) return true;
  if (ENDS_WITH_QUESTION.test(text) || QUESTION_START.test(text)) return false;
  if (NUMERIC.test(text) || BARE_NUMBER.test(text)) return true;
  return tutorAskedQuestion && text.split(/\s+/).length <= 10;
}

export function capLevel(level: ScaffoldLevel, guardrails: SpaceGuardrails): ScaffoldLevel {
  const cap: number = guardrails.workedExampleAfterAttempt
    ? guardrails.maxHintLevel
    : Math.min(guardrails.maxHintLevel, 2);
  return Math.min(level, cap) as ScaffoldLevel;
}

export function nextScaffoldLevel(input: ScaffoldInput): ScaffoldDecision {
  const { previousLevel, message, guardrails, answerSeeking } = input;
  const attempt = input.attempt ?? looksLikeAttempt(message, input.tutorAskedQuestion ?? false);

  if (answerSeeking) {
    // Asking for the answer is not an attempt. Hold the line, and do not move backwards.
    return { level: Math.min(previousLevel, 1) as ScaffoldLevel, reason: "answer_seeking" };
  }
  if (!attempt) {
    return { level: previousLevel, reason: previousLevel === 0 ? "no_attempt" : "stays" };
  }
  const desired = Math.min(previousLevel + 1, 3) as ScaffoldLevel;
  const capped = capLevel(desired, guardrails);
  return { level: capped, reason: capped === desired ? "attempt" : "cap" };
}
