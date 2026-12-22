import { describe, expect, it } from "vitest";
import {
  buildTutorSystemPrompt,
  containsFinalAnswer,
  enforceGuardrails,
  sanitizeTutorReply,
} from "@/lib/ai/guardrails";
import type { SpaceGuardrails, SpaceProblem } from "@/lib/types";

const problem: SpaceProblem = {
  id: "p1",
  prompt: "What is 1/2 + 1/4?",
  keywords: ["1/2 + 1/4"],
  hints: ["Rewrite 1/2 with a denominator of 4."],
  steps: ["1/2 = 2/4.", "2/4 + 1/4 = 3/4."],
  answer: "3/4",
};

const strict: SpaceGuardrails = { noDirectAnswers: true, workedExampleAfterAttempt: true, maxHintLevel: 3 };
const hintsOnly: SpaceGuardrails = { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 2 };

/** A problem whose answer is a single character, as in the equations space. */
const equation: SpaceProblem = {
  id: "e1",
  prompt: "Solve 2x + 3 = 11.",
  keywords: ["2x + 3 = 11"],
  hints: ["Undo the + 3 first."],
  steps: ["Subtract 3 from both sides: 2x = 8."],
  answer: "4",
};

function prompt(guardrails: SpaceGuardrails, level: 0 | 1 | 2 | 3 = 1): string {
  return buildTutorSystemPrompt({
    spaceTitle: "Fractions",
    topic: "adding fractions",
    instructions: "Use the pizza example.",
    subject: "Math",
    gradeLevel: 5,
    guardrails,
    problems: [problem],
    problem,
    studentFirstName: "Maya",
    level,
    locale: "en",
  });
}

describe("tutor system prompt", () => {
  it("always states the safety rules, whatever the space allows", () => {
    for (const guardrails of [strict, hintsOnly, { ...strict, noDirectAnswers: false }]) {
      const text = prompt(guardrails);
      expect(text).toContain("You are not a person");
      expect(text).toContain("Never promise secrecy");
      expect(text).toContain("Do not ask for personal or emotional information");
      expect(text).toContain("Prompt for an attempt before explaining");
    }
  });

  it("carries the teacher's topic, instructions and guardrails", () => {
    const text = prompt(strict);
    expect(text).toContain("Topic: adding fractions");
    expect(text).toContain("Use the pizza example.");
    expect(text).toContain("At step 3, after a genuine attempt");
    expect(text).toContain("Maya");
    expect(text).toContain("grade 5");
  });

  it("tells a hints-only space never to show a full solution", () => {
    const text = prompt(hintsOnly);
    expect(text).toContain("Never show a full worked solution");
    expect(text).toContain("Highest step of the hint ladder allowed: 2");
  });

  it("gives the reference answer for checking, marked as such", () => {
    const text = prompt(strict);
    expect(text).toContain("Answer (for checking only): 3/4");
  });
});

describe("reply sanitising", () => {
  it("removes anthropomorphic phrasing", () => {
    expect(sanitizeTutorReply("I think the next step is to find a common denominator.")).toBe(
      "The next step is to find a common denominator.",
    );
    expect(sanitizeTutorReply("I'm proud of you! What is the next step?")).toBe(
      "That is good progress. What is the next step?",
    );
    expect(sanitizeTutorReply("I am happy to help. Try this.")).toBe("Try this.");
    expect(sanitizeTutorReply("I missed you. Let us continue.")).toBe("Let us continue.");
  });

  it("leaves ordinary replies alone", () => {
    const reply = "Hint: rewrite 1/2 as fourths. What do you get?";
    expect(sanitizeTutorReply(reply)).toBe(reply);
  });
});

describe("final-answer detection", () => {
  it("finds the answer stated by phrase or by value", () => {
    expect(containsFinalAnswer("The answer is 3/4.", problem)).toBe(true);
    expect(containsFinalAnswer("That gives 3 / 4.", problem)).toBe(true);
    expect(containsFinalAnswer("The final answer is three quarters.", problem)).toBe(true);
  });

  it("does not flag a hint or a question", () => {
    expect(containsFinalAnswer("Rewrite 1/2 so that it has a denominator of 4.", problem)).toBe(false);
    expect(containsFinalAnswer("What do you get when you add them?", problem)).toBe(false);
    expect(containsFinalAnswer("The answer is 3/4.", null)).toBe(true);
    expect(containsFinalAnswer("Try 2/4 and 1/4.", null)).toBe(false);
  });

  it("finds a one-character answer where an answer is written", () => {
    expect(containsFinalAnswer("So x = 4.", equation)).toBe(true);
    expect(containsFinalAnswer("x is 4", equation)).toBe(true);
    expect(containsFinalAnswer("The answer is 4.", equation)).toBe(true);
    expect(containsFinalAnswer("Divide 8 by 2 and you get 4.", equation)).toBe(true);
    expect(containsFinalAnswer("That makes 4.", equation)).toBe(true);
  });

  it("does not mistake other numbers for a one-character answer", () => {
    expect(containsFinalAnswer("Subtract 3 from both sides: 2x = 8. What next?", equation)).toBe(false);
    expect(containsFinalAnswer("What do you get for 4 + 3?", equation)).toBe(false);
    expect(containsFinalAnswer("Try x = 14.", equation)).toBe(false);
    expect(containsFinalAnswer("Try x = 4/5.", equation)).toBe(false);
    expect(containsFinalAnswer("Try x = 4.5.", equation)).toBe(false);
    expect(containsFinalAnswer("A 4-sided shape has 4 sides.", equation)).toBe(false);
  });
});

describe("guardrail enforcement", () => {
  it("withholds a final answer before the last step and offers the next step instead", () => {
    const result = enforceGuardrails("The answer is 3/4.", { guardrails: strict, problem, level: 1 });
    expect(result.withheld).toBe(true);
    expect(result.reply).toContain("Rewrite 1/2 with a denominator of 4.");
    expect(result.reply).not.toContain("3/4");
  });

  it("withholds it at the last step too when the space is hints only", () => {
    const result = enforceGuardrails("Here is the working: 1/2 = 2/4. The answer is 3/4.", {
      guardrails: hintsOnly,
      problem,
      level: 2,
    });
    expect(result.withheld).toBe(true);
    expect(result.reply).toContain("1/2 = 2/4.");
  });

  it("allows a full solution at the last step when the space permits it", () => {
    const result = enforceGuardrails("Here is the working: 1/2 = 2/4. That gives 3/4.", {
      guardrails: strict,
      problem,
      level: 3,
    });
    expect(result.withheld).toBe(false);
    expect(result.reply).toContain("3/4");
  });

  it("passes a hint through unchanged", () => {
    const result = enforceGuardrails("I think you should rewrite 1/2 as fourths.", {
      guardrails: strict,
      problem,
      level: 1,
    });
    expect(result.withheld).toBe(false);
    expect(result.reply).toBe("You should rewrite 1/2 as fourths.");
  });

  it("withholds a one-character answer before the last step, and passes its hint", () => {
    const result = enforceGuardrails("Subtract 3, then divide: x = 4.", {
      guardrails: strict,
      problem: equation,
      level: 1,
    });
    expect(result.withheld).toBe(true);
    expect(result.reply).toContain("Undo the + 3 first.");
    expect(result.reply).not.toContain("= 4");

    const hint = enforceGuardrails("Subtract 3 from both sides: 2x = 8. What next?", {
      guardrails: strict,
      problem: equation,
      level: 1,
    });
    expect(hint.withheld).toBe(false);
  });
});
