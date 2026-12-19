import { describe, expect, it } from "vitest";
import { demoProvider, DEMO_MODEL } from "@/lib/ai/providers/demo";
import type { TutorReplyInput } from "@/lib/ai/providers/types";
import type { Question, SpaceGuardrails, SpaceProblem } from "@/lib/types";

const problem: SpaceProblem = {
  id: "p1",
  prompt: "What is 1/2 + 1/4?",
  keywords: ["1/2 + 1/4"],
  hints: ["Rewrite 1/2 so that it has a denominator of 4."],
  steps: ["1/2 = 2/4.", "2/4 + 1/4 = 3/4."],
  answer: "3/4",
};

const strict: SpaceGuardrails = { noDirectAnswers: true, workedExampleAfterAttempt: true, maxHintLevel: 3 };
const hintsOnly: SpaceGuardrails = { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 2 };

function input(overrides: Partial<TutorReplyInput> = {}): TutorReplyInput {
  return {
    systemPrompt: "",
    history: [],
    message: "I tried 2/4",
    level: 0,
    problem,
    guardrails: strict,
    topic: "adding fractions",
    studentFirstName: "Maya",
    ...overrides,
  };
}

describe("offline tutor replies", () => {
  it("asks for an attempt before giving content", async () => {
    const result = await demoProvider.tutorReply(input({ level: 0 }));
    expect(result.model).toBe(DEMO_MODEL);
    expect(result.reply).toContain("what have you tried");
    expect(result.reply).toContain(problem.prompt);
    expect(result.reply).not.toContain("3/4");
  });

  it("gives one hint, then one step", async () => {
    const hint = await demoProvider.tutorReply(input({ level: 1 }));
    expect(hint.reply).toContain(problem.hints[0]);
    expect(hint.reply).not.toContain("3/4");
    const step = await demoProvider.tutorReply(input({ level: 2 }));
    expect(step.reply).toContain(problem.steps[0]);
    expect(step.reply).not.toContain("3/4");
  });

  it("shows the full working at the last step only when the space allows it", async () => {
    const allowed = await demoProvider.tutorReply(input({ level: 3, message: "I think 2/6" }));
    expect(allowed.reply).toContain(problem.steps[1]);
    expect(allowed.reply).toContain("3/4");
    const withheld = await demoProvider.tutorReply(input({ level: 3, message: "I think 2/6", guardrails: hintsOnly }));
    expect(withheld.reply).not.toContain("3/4");
    expect(withheld.reply).toContain("ask the teacher");
  });

  it("confirms a correct answer without repeating the whole method", async () => {
    const result = await demoProvider.tutorReply(input({ level: 1, message: "3/4" }));
    expect(result.reply).toContain("That matches: 3/4");
    expect(result.reply).toContain("What did you do first?");
  });

  it("uses general scaffolding when no problem is in play", async () => {
    const result = await demoProvider.tutorReply(input({ problem: null, level: 1 }));
    expect(result.reply).toContain("adding fractions");
    expect(result.reply).not.toContain("3/4");
  });

  it("is deterministic", async () => {
    const a = await demoProvider.tutorReply(input({ level: 2 }));
    const b = await demoProvider.tutorReply(input({ level: 2 }));
    expect(a).toEqual(b);
  });
});

describe("offline teacher tools", () => {
  it("drafts a lesson plan that fits the requested time", async () => {
    const { data } = await demoProvider.runTool("lesson_plan", {
      topic: "Adding fractions",
      subject: "Math",
      gradeLevel: 5,
      durationMinutes: 40,
      notes: "Use fraction strips",
    });
    const plan = data as { title: string; activities: { minutes: number; description: string }[]; differentiation: { support: string } };
    expect(plan.title).toContain("Adding fractions");
    expect(plan.activities.reduce((sum, activity) => sum + activity.minutes, 0)).toBeLessThan(40);
    expect(plan.activities[0].description).toContain("Use fraction strips");
    expect(plan.differentiation.support.length).toBeGreaterThan(10);
  });

  it("drafts a quiz on a known topic with a key and a rubric", async () => {
    const { data } = await demoProvider.runTool("quiz", { topic: "Adding fractions", subject: "Math", gradeLevel: 5, questionCount: 3, notes: "" });
    const quiz = data as { questions: Question[]; rubric: unknown[] };
    expect(quiz.questions).toHaveLength(3);
    for (const question of quiz.questions) {
      if (question.type === "multiple_choice") {
        expect(typeof question.correctIndex).toBe("number");
        expect(question.correctIndex!).toBeLessThan(question.options!.length);
      } else {
        expect(Array.isArray(question.acceptedAnswers)).toBe(true);
      }
    }
    expect(quiz.rubric.length).toBeGreaterThan(0);
  });

  it("falls back to study-skill questions on an unknown topic", async () => {
    const { data } = await demoProvider.runTool("quiz", { topic: "Photosynthesis", subject: "Science", gradeLevel: 5, questionCount: 2, notes: "" });
    const quiz = data as { questions: { prompt: string; acceptedAnswers?: string[] }[] };
    expect(quiz.questions).toHaveLength(2);
    expect(quiz.questions[1].acceptedAnswers).toEqual([]);
  });

  it("clamps the question count to a sensible range", async () => {
    const few = await demoProvider.runTool("quiz", { topic: "fractions", questionCount: 1 });
    const many = await demoProvider.runTool("quiz", { topic: "fractions", questionCount: 50 });
    expect((few.data as { questions: unknown[] }).questions).toHaveLength(2);
    expect((many.data as { questions: unknown[] }).questions).toHaveLength(8);
  });

  it("improves a message for families", async () => {
    const { data } = await demoProvider.runTool("improve_message", {
      draft: "Please be advised that we will utilize the time prior to the break in order to review fractions, and we will commence the project afterwards.",
      audience: "families",
      tone: "warm",
    });
    const improved = data as { text: string; changes: string[] };
    expect(improved.text).toMatch(/^Hello,/);
    expect(improved.text).toContain("use the time before the break to review fractions");
    expect(improved.text).toContain("start the project");
    expect(improved.text).toContain("Please reply");
    expect(improved.changes.length).toBeGreaterThanOrEqual(3);
  });

  it("says when a draft is too long for a family message", async () => {
    const { data } = await demoProvider.runTool("improve_message", { draft: `Hello, ${"word ".repeat(160)}`.trim() });
    const improved = data as { changes: string[] };
    expect(improved.changes.some((change) => change.includes("150 words"))).toBe(true);
  });

  it("leaves a clear message alone apart from the greeting", async () => {
    const { data } = await demoProvider.runTool("improve_message", { draft: "Hello, Maya did well today. Could you ask her about the quiz?" });
    expect((data as { text: string }).text).toBe("Hello, Maya did well today. Could you ask her about the quiz?");
  });

  it("translates only phrases it holds, and says so otherwise", async () => {
    const known = await demoProvider.runTool("translate", {
      text: "Thank you for meeting with me today. Here are the two steps we agreed on for Leo.",
      targetLocale: "zh",
    });
    expect(known.data).toMatchObject({ available: true, machine: true, targetLocale: "zh" });
    const unknown = await demoProvider.runTool("translate", { text: "Something else entirely.", targetLocale: "es" });
    expect(unknown.data).toMatchObject({ available: false, text: "", machine: true });
  });

  it("explains school terms from its glossary", async () => {
    const { data } = await demoProvider.runTool("explain", { text: "Your child has an IEP and a 504 plan.", locale: "en" });
    const explanation = data as { explanation: string; examples: string[]; questionsToAsk: string[] };
    expect(explanation.explanation).toContain("special education");
    expect(explanation.explanation).toContain("accommodations");
    expect(explanation.examples.length).toBeGreaterThanOrEqual(2);
    expect(explanation.questionsToAsk.length).toBeGreaterThanOrEqual(2);
  });

  it("drafts an announcement with a way to ask questions", async () => {
    const { data } = await demoProvider.runTool("announcement", { topic: "Sports day", details: "Bring water.", audience: "all" });
    expect(data).toEqual({
      title: "Sports day",
      body: "Bring water.\n\nPlease contact the school office if you have any questions.",
    });
  });
});
