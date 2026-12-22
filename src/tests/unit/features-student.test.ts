import { describe, expect, it } from "vitest";
import { runCoachTurn } from "@/lib/ai/coach";
import { demoProvider } from "@/lib/ai/providers/demo";
import { isLessonTranslation, type LessonTranslation } from "@/lib/ai/features/lesson-translate";
import { containsFinalAnswer } from "@/lib/ai/guardrails";
import type { TutorReplyInput } from "@/lib/ai/providers/types";
import type { Locale, SpaceProblem } from "@/lib/types";

// The tests run on the offline provider, whatever the machine has configured.
process.env.AI_PROVIDER = "demo";

const problem: SpaceProblem = {
  id: "p1",
  prompt: "What is 1/2 + 1/4?",
  keywords: ["1/2", "1/4"],
  hints: ["Rewrite 1/2 as fourths."],
  steps: ["Change 1/2 to 2/4.", "Add 2/4 + 1/4 to get 3/4."],
  answer: "3/4",
};

function coach(overrides: Partial<TutorReplyInput>) {
  return demoProvider.tutorReply({
    systemPrompt: "",
    history: [],
    message: "",
    level: 0,
    problem,
    guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 1 },
    topic: "adding fractions",
    studentFirstName: "Maya",
    ...overrides,
  });
}

async function translate(payload: Record<string, unknown>): Promise<LessonTranslation> {
  const result = await demoProvider.runTool("lesson_translate", payload);
  return result.data as LessonTranslation;
}

describe("offline lesson translation", () => {
  const input = {
    lessonId: "what-is-ai",
    title: "What AI is",
    body: ["AI is software."],
    question: "Which statement is true?",
    options: ["AI is a person", "AI is software"],
    targetLocale: "es",
  };

  it("returns the English lesson and says it has no translation", async () => {
    const result = await translate(input);
    expect(result).toEqual({ title: "What AI is", body: ["AI is software."], question: "Which statement is true?", options: ["AI is a person", "AI is software"], available: false });
    expect(isLessonTranslation(result)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const result = { title: "x", body: [], question: "q", options: [], available: false };
    expect(isLessonTranslation(result)).toBe(true);
    expect(isLessonTranslation({ ...result, extra: 1 })).toBe(false);
    expect(isLessonTranslation({ ...result, available: "no" })).toBe(false);
    expect(isLessonTranslation({ ...result, body: "text" })).toBe(false);
  });
});

describe("offline coaching turns", () => {
  it("asks about a step the explanation leaves out, and names no answer", async () => {
    const vague = await coach({ mode: "self_explain", message: "I just added them and it worked." });
    expect(vague.reply).toBe("The explanation says how you got there. What did you do first, and what did you do next?");
    expect(vague.concern).toBe(null);

    const full = await coach({ mode: "self_explain", message: "I changed 1/2 to 2/4, then I added 2/4 + 1/4." });
    expect(full.reply).toBe("The explanation names each step. Which step would you change if the numbers were different?");
  });

  it("restates the last message in plainer words", async () => {
    const result = await coach({
      mode: "rephrase",
      message: "One way to start is to utilize a number line. What do you get when you try that?",
    });
    expect(result.reply).toBe("In other words: One way to start is to use a number line. What do you get when you try that?");
  });

  it("explains a word it holds, and says when it does not hold one", async () => {
    const known = await coach({ mode: "word_help", message: "denominator" });
    expect(known.reply).toContain("bottom number");
    expect(known.reply).toContain("In three quarters, the denominator is four.");
    const unknown = await coach({ mode: "word_help", message: "photosynthesis" });
    expect(unknown.reply).toContain("does not have a meaning");
    expect(unknown.reply).toContain("photosynthesis");
  });

  it("quotes the reflection and asks for an example", async () => {
    const result = await coach({ mode: "reflection", message: "I learned to find a common denominator." });
    expect(result.reply).toBe(
      "You wrote: “I learned to find a common denominator.”. What is one example of adding fractions you could explain to someone at home?",
    );
  });

  it("asks what the question wants, and adds the hint only when one is given", async () => {
    const plain = await coach({ mode: "stuck_starter", message: "" });
    expect(plain.reply).toBe("What does the question ask you to find? Write down what you know before you try.");
    const withHint = await coach({ mode: "stuck_starter", message: "I do not know where to start.", hint: "Rewrite 1/2 as fourths." });
    expect(withHint.reply).toContain("I do not know where to start.");
    expect(withHint.reply).toContain("Hint: Rewrite 1/2 as fourths.");
  });

  it("never states the answer, whatever the text", async () => {
    for (const mode of ["self_explain", "rephrase", "word_help", "reflection", "stuck_starter"] as const) {
      const result = await runCoachTurn({
        mode,
        text: "Is the answer 3/4? I think 2/4 + 1/4 = 3/4.",
        topic: "adding fractions",
        question: problem.prompt,
        hint: "The answer is 3/4.",
        gradeLevel: 5,
        locale: "en" as Locale,
        studentFirstName: "Maya",
        problems: [problem],
      });
      expect(result.provider, mode).toBe("demo");
      expect(result.fallback, mode).toBe(false);
      expect(containsFinalAnswer(result.reply, problem), mode).toBe(false);
      // The replies that would have quoted the text are the ones that were replaced.
      expect(result.withheld, mode).toBe(mode !== "self_explain");
    }
  });
});
