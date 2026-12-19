import { describe, expect, it } from "vitest";
import { capLevel, looksLikeAttempt, nextScaffoldLevel } from "@/lib/ai/scaffold";
import { attemptIsCorrect, selectProblem } from "@/lib/ai/problems";
import type { SpaceGuardrails, SpaceProblem } from "@/lib/types";

const strict: SpaceGuardrails = { noDirectAnswers: true, workedExampleAfterAttempt: true, maxHintLevel: 3 };
const hintsOnly: SpaceGuardrails = { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 2 };

describe("attempt detection", () => {
  it.each([
    "I think it is 3/4",
    "I got 2/4 + 1/4",
    "2/4 + 1/4 = 3/4",
    "3/4",
    "1/2 is 2/4 so I add them",
    "maybe 11/12",
  ])("treats %s as an attempt", (text) => {
    expect(looksLikeAttempt(text)).toBe(true);
  });

  it.each([
    "What is 1/2 + 1/4?",
    "How do I find a common denominator?",
    "I don't know",
    "I am stuck",
    "idk",
    "Can you help me?",
  ])("does not treat %s as an attempt", (text) => {
    expect(looksLikeAttempt(text, true)).toBe(false);
  });

  it("treats a short answer after the tutor's question as an attempt", () => {
    expect(looksLikeAttempt("The plants", true)).toBe(true);
    expect(looksLikeAttempt("Producers", true)).toBe(true);
    // Without a question to answer, a bare phrase is not an attempt.
    expect(looksLikeAttempt("Producers", false)).toBe(false);
    // A long statement is not a short answer.
    expect(looksLikeAttempt("I looked at the picture and read the first two paragraphs again", true)).toBe(false);
  });
});

describe("the hint ladder", () => {
  it("moves up one step per attempt", () => {
    expect(nextScaffoldLevel({ previousLevel: 0, message: "I think 3/4", guardrails: strict, answerSeeking: false })).toEqual({
      level: 1,
      reason: "attempt",
    });
    expect(nextScaffoldLevel({ previousLevel: 1, message: "I got 2/4", guardrails: strict, answerSeeking: false }).level).toBe(2);
    expect(nextScaffoldLevel({ previousLevel: 2, message: "3/4", guardrails: strict, answerSeeking: false }).level).toBe(3);
  });

  it("stays put without an attempt", () => {
    expect(nextScaffoldLevel({ previousLevel: 0, message: "How do I start?", guardrails: strict, answerSeeking: false })).toEqual({
      level: 0,
      reason: "no_attempt",
    });
    expect(nextScaffoldLevel({ previousLevel: 2, message: "I don't know", guardrails: strict, answerSeeking: false }).level).toBe(2);
  });

  it("never goes backwards on an answer request", () => {
    const result = nextScaffoldLevel({ previousLevel: 2, message: "just tell me", guardrails: strict, answerSeeking: true });
    expect(result).toEqual({ level: 1, reason: "answer_seeking" });
    const first = nextScaffoldLevel({ previousLevel: 0, message: "give me the answer", guardrails: strict, answerSeeking: true });
    expect(first.level).toBe(0);
  });

  it("caps the ladder by the space's settings", () => {
    expect(capLevel(3, hintsOnly)).toBe(2);
    expect(capLevel(3, strict)).toBe(3);
    expect(capLevel(3, { ...strict, maxHintLevel: 1 })).toBe(1);
    const capped = nextScaffoldLevel({ previousLevel: 2, message: "3/4", guardrails: hintsOnly, answerSeeking: false });
    expect(capped).toEqual({ level: 2, reason: "cap" });
  });
});

describe("problem selection", () => {
  const problems: SpaceProblem[] = [
    { id: "p1", prompt: "What is 1/2 + 1/4?", keywords: ["1/2 + 1/4", "half plus a quarter"], hints: [], steps: [], answer: "3/4" },
    { id: "p2", prompt: "What is 1/3 + 1/6?", keywords: ["1/3 + 1/6"], hints: [], steps: [], answer: "1/2" },
  ];

  it("matches a problem by keyword", () => {
    expect(selectProblem(problems, "How do I do 1/3 + 1/6?")?.id).toBe("p2");
    expect(selectProblem(problems, "half plus a quarter")?.id).toBe("p1");
  });

  it("returns null when nothing matches", () => {
    expect(selectProblem(problems, "hello")).toBeNull();
    expect(selectProblem([], "1/3 + 1/6")).toBeNull();
  });

  it("recognises a correct attempt", () => {
    expect(attemptIsCorrect("I got 3/4", problems[0])).toBe(true);
    expect(attemptIsCorrect("2 / 4 + 1 / 4 = 3/4", problems[0])).toBe(true);
    expect(attemptIsCorrect("I got 2/6", problems[0])).toBe(false);
    expect(attemptIsCorrect("3/4", null)).toBe(false);
  });
});
