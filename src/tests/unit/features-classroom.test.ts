import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { isClassAiUseDraft, type ClassAiUseDraft } from "@/lib/ai/features/class-ai-use";
import { isClassUpdateDraft, type ClassUpdateDraft } from "@/lib/ai/features/class-update";
import { isCoverLessonDraft, type CoverLessonDraft } from "@/lib/ai/features/cover-lesson";
import { isSpaceInstructionsDraft, type SpaceInstructionsDraft } from "@/lib/ai/features/space-instructions";
import { isSpaceProblemsDraft, type SpaceProblemsDraft } from "@/lib/ai/features/space-problems";
import { isTeacherReplyDraft, type TeacherReplyDraft } from "@/lib/ai/features/teacher-reply";

const STRICT = { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 3 as const };

async function run<T>(tool: string, payload: Record<string, unknown>): Promise<T> {
  const result = await demoProvider.runTool(tool as never, payload);
  return result.data as T;
}

const spaceFacts = {
  title: "Fractions: adding with unlike denominators",
  topic: "adding fractions with unlike denominators",
  subject: "Math",
  gradeLevel: 5,
  guardrails: STRICT,
  instructions: "",
};

describe("offline study-partner problems", () => {
  it("takes three problems from its bank, with keywords, hints, steps and an answer", async () => {
    const draft = await run<SpaceProblemsDraft>("space_problems", spaceFacts);
    expect(draft.problems).toHaveLength(3);
    expect(draft.problems.map((problem) => problem.id)).toEqual(["p1", "p2", "p3"]);
    expect(draft.problems[0].prompt).toBe("What is 3/4 + 1/8?");
    expect(draft.problems[0].answer).toBe("7/8");
    expect(draft.problems[0].keywords.length).toBeGreaterThan(0);
    expect(draft.problems[0].hints.length).toBeGreaterThan(0);
    expect(draft.problems[0].steps.length).toBeGreaterThan(0);
    expect(draft.teacherNote).toContain("bank for this topic");
    expect(isSpaceProblemsDraft(draft)).toBe(true);
  });

  it("writes general coaching questions for a topic it has no bank for, and says so", async () => {
    const draft = await run<SpaceProblemsDraft>("space_problems", { ...spaceFacts, topic: "the water cycle" });
    expect(draft.problems).toHaveLength(3);
    expect(draft.problems[0].prompt).toContain("the water cycle");
    expect(draft.teacherNote).toContain("no bank for this topic");
  });

  it("describes what the guardrails mean for the problems it drafted", async () => {
    const strict = await run<SpaceProblemsDraft>("space_problems", spaceFacts);
    expect(strict.teacherNote).toContain("will not state an answer before a genuine attempt");
    const hintsOnly = await run<SpaceProblemsDraft>("space_problems", {
      ...spaceFacts,
      guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 1 },
    });
    expect(hintsOnly.teacherNote).toContain("It stops at questions");
  });

  it("says when it could not use the instructions the teacher typed", async () => {
    const draft = await run<SpaceProblemsDraft>("space_problems", { ...spaceFacts, instructions: "Use the pizza example." });
    expect(draft.teacherNote).toContain("instructions you typed");
  });

  it("answers a malformed payload without throwing", async () => {
    const draft = await run<SpaceProblemsDraft>("space_problems", { topic: 42, guardrails: "strict" });
    expect(draft.problems).toHaveLength(3);
    expect(isSpaceProblemsDraft(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    expect(isSpaceProblemsDraft(undefined)).toBe(false);
    const draft = { problems: [], teacherNote: "y" };
    // A draft with no problem is not usable, so it is turned away here rather than at save time.
    expect(isSpaceProblemsDraft(draft)).toBe(false);
    expect(isSpaceProblemsDraft({ ...draft, extra: 1 })).toBe(false);
    const problem = { id: "p1", prompt: "p", keywords: [], hints: [], steps: [], answer: "a" };
    expect(isSpaceProblemsDraft({ ...draft, problems: [problem] })).toBe(true);
    expect(isSpaceProblemsDraft({ ...draft, problems: [{ ...problem, prompt: "  " }] })).toBe(false);
    expect(isSpaceProblemsDraft({ ...draft, problems: [{ ...problem, answer: "" }] })).toBe(false);
    expect(isSpaceProblemsDraft({ ...draft, problems: Array(21).fill(problem) })).toBe(false);
    expect(isSpaceProblemsDraft({ ...draft, problems: [{ ...problem, extra: 1 }] })).toBe(false);
    expect(isSpaceProblemsDraft({ ...draft, problems: [{ ...problem, keywords: [1] }] })).toBe(false);
    expect(isSpaceProblemsDraft({ ...draft, problems: [{ ...problem, answer: undefined }] })).toBe(false);
  });
});

describe("offline coaching instructions", () => {
  it("writes instructions from the topic and the guardrails, and keeps what the teacher wrote", async () => {
    const draft = await run<SpaceInstructionsDraft>("space_instructions", {
      ...spaceFacts,
      guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 2 },
      instructions: "Use the pizza example.",
    });
    expect(draft.instructions).toContain("adding fractions with unlike denominators");
    expect(draft.instructions).toContain("common denominator");
    expect(draft.instructions).toContain("Do not state the final answer");
    expect(draft.instructions).toContain("Never show a full worked solution.");
    expect(draft.instructions).toContain("no worked steps");
    expect(draft.instructions).toContain("The teacher also asked: Use the pizza example.");
    expect(draft.rationale).toContain("up to hint step 2");
    expect(draft.teacherNote).toContain("bank for this topic");
    expect(isSpaceInstructionsDraft(draft)).toBe(true);
  });

  it("says when the coaching line is general", async () => {
    const draft = await run<SpaceInstructionsDraft>("space_instructions", { ...spaceFacts, topic: "the water cycle" });
    expect(draft.instructions).toContain("Keep the conversation on the water cycle");
    expect(draft.teacherNote).toContain("no coaching line for this topic");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = { instructions: "i", rationale: "r", teacherNote: "n" };
    expect(isSpaceInstructionsDraft(draft)).toBe(true);
    expect(isSpaceInstructionsDraft({ ...draft, extra: 1 })).toBe(false);
    expect(isSpaceInstructionsDraft({ instructions: "i", rationale: "r" })).toBe(false);
    expect(isSpaceInstructionsDraft({ ...draft, instructions: 3 })).toBe(false);
  });
});

const coverFacts = {
  className: "Grade 5 Math",
  subject: "Math",
  gradeLevel: 5,
  period: "1",
  rosterSize: 24,
  workDue: [
    {
      title: "Adding fractions with unlike denominators",
      dueDate: "2026-12-23",
      description: "Find a common denominator, then add.",
    },
  ],
  spaces: [
    {
      title: "Fractions: adding with unlike denominators",
      topic: "adding fractions with unlike denominators",
      instructions: "Ask for a common denominator first.",
      guardrails: STRICT,
      timeLimitMinutes: 20,
    },
  ],
};

describe("offline cover lesson", () => {
  it("builds a 45-minute lesson from the work still due and the open spaces", async () => {
    const draft = await run<CoverLessonDraft>("cover_lesson", coverFacts);
    expect(draft.title).toBe("Grade 5 Math cover lesson (period 1)");
    expect(draft.objective).toContain("Adding fractions with unlike denominators");
    expect(draft.timeline.reduce((sum, step) => sum + step.minutes, 0)).toBe(45);
    expect(draft.timeline.map((step) => step.title)).toEqual([
      "Start and the plan",
      "Work still due: Adding fractions with unlike denominators",
      "Study partner: Fractions: adding with unlike denominators",
      "Wrap-up and hand-in",
    ]);
    expect(draft.timeline[1].whatToDo).toContain("due Dec 23, 2026");
    expect(draft.timeline[2].whatToDo).toContain("does not hand over answers");
    expect(draft.whatToCollect[0]).toContain("finished or not");
    expect(draft.ifStudentsAreStuck).toContain("Do not give the answer");
    expect(draft.ifStudentsAreStuck).toContain("Ask for a common denominator first.");
    expect(draft.teacherNote).toContain("pair them");
    expect(isCoverLessonDraft(draft)).toBe(true);
  });

  it("runs a review when nothing is due and no space is open", async () => {
    const draft = await run<CoverLessonDraft>("cover_lesson", { ...coverFacts, workDue: [], spaces: [], rosterSize: 0 });
    expect(draft.timeline).toHaveLength(3);
    expect(draft.timeline.reduce((sum, step) => sum + step.minutes, 0)).toBe(45);
    expect(draft.timeline[1].title).toBe("Review and practice");
    expect(draft.teacherNote).toContain("has not seen your lesson plans");
  });

  it("keeps 45 minutes when only one of the two is there", async () => {
    const workOnly = await run<CoverLessonDraft>("cover_lesson", { ...coverFacts, spaces: [] });
    expect(workOnly.timeline.reduce((sum, step) => sum + step.minutes, 0)).toBe(45);
    expect(workOnly.teacherNote).toContain("No study-partner space is open");
    const spaceOnly = await run<CoverLessonDraft>("cover_lesson", { ...coverFacts, workDue: [] });
    expect(spaceOnly.timeline.reduce((sum, step) => sum + step.minutes, 0)).toBe(45);
  });

  it("answers a malformed payload without throwing", async () => {
    const draft = await run<CoverLessonDraft>("cover_lesson", { workDue: "none", spaces: [null, 7], rosterSize: "many" });
    expect(draft.timeline.reduce((sum, step) => sum + step.minutes, 0)).toBe(45);
    expect(isCoverLessonDraft(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const step = { minutes: 5, title: "t", whatToDo: "w" };
    const draft = { title: "t", objective: "o", timeline: [step], whatToCollect: [], ifStudentsAreStuck: "s", teacherNote: "n" };
    expect(isCoverLessonDraft(draft)).toBe(true);
    expect(isCoverLessonDraft({ ...draft, extra: 1 })).toBe(false);
    expect(isCoverLessonDraft({ ...draft, timeline: [{ ...step, minutes: "5" }] })).toBe(false);
    expect(isCoverLessonDraft({ ...draft, timeline: [{ ...step, whatToDo: undefined }] })).toBe(false);
    expect(isCoverLessonDraft({ ...draft, whatToCollect: [1] })).toBe(false);
  });
});

const usage = {
  title: "Fractions: adding with unlike denominators",
  topic: "adding fractions with unlike denominators",
  guardrails: STRICT,
  sessions: 4,
  minutes: 51,
  students: 4,
  messages: 20,
  answerRequests: 6,
  solutionsShown: 1,
  helpRequests: 1,
  highestHintStep: 2,
};

describe("offline class study-partner use", () => {
  it("describes the counts and suggests adjustments that name the space", async () => {
    const draft = await run<ClassAiUseDraft>("class_ai_use", {
      className: "Grade 5 Math",
      subject: "Math",
      gradeLevel: 5,
      days: 30,
      spaces: [usage, { ...usage, title: "Multiplication review", topic: "multi-digit multiplication", sessions: 0, minutes: 0, students: 0, messages: 0, answerRequests: 0, solutionsShown: 0, helpRequests: 0, highestHintStep: 0 }],
    });
    expect(draft.overview).toBe(
      "Grade 5 Math used the study partner for 51 minutes in 4 sessions over the last 30 days, in 1 of 2 spaces.",
    );
    const patterns = draft.patterns.map((entry) => entry.pattern);
    expect(patterns).toContain("Asked for the answer");
    expect(patterns).toContain("Full solutions shown");
    expect(patterns).toContain("Asked for the teacher");
    expect(patterns).toContain("How far sessions got");
    expect(patterns).toContain("Not used");
    expect(draft.patterns.find((entry) => entry.pattern === "Full solutions shown")?.detail).toContain("set never to show one");
    expect(draft.suggestions.join(" ")).toContain("Multiplication review");
    expect(draft.suggestions.join(" ")).toContain("stopped at step 2");
    expect(draft.teacherNote).toContain("not why");
    expect(isClassAiUseDraft(draft)).toBe(true);
  });

  it("says when nothing was used", async () => {
    const draft = await run<ClassAiUseDraft>("class_ai_use", {
      className: "Grade 5 Math",
      subject: "Math",
      gradeLevel: 5,
      days: 30,
      spaces: [{ ...usage, sessions: 0, minutes: 0, students: 0, messages: 0, answerRequests: 0, solutionsShown: 0, helpRequests: 0, highestHintStep: 0 }],
    });
    expect(draft.overview).toContain("No study-partner sessions");
    expect(draft.suggestions).toHaveLength(1);
  });

  it("answers a malformed payload without throwing", async () => {
    const draft = await run<ClassAiUseDraft>("class_ai_use", { spaces: [{ title: 7, sessions: "many" }], days: null });
    expect(draft.overview).toContain("No study-partner sessions");
    expect(isClassAiUseDraft(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = { overview: "o", patterns: [{ pattern: "p", detail: "d" }], suggestions: [], teacherNote: "n" };
    expect(isClassAiUseDraft(draft)).toBe(true);
    expect(isClassAiUseDraft({ ...draft, extra: 1 })).toBe(false);
    expect(isClassAiUseDraft({ ...draft, patterns: [{ pattern: "p" }] })).toBe(false);
    expect(isClassAiUseDraft({ ...draft, patterns: [{ pattern: "p", detail: "d", extra: 1 }] })).toBe(false);
    expect(isClassAiUseDraft({ ...draft, suggestions: "none" })).toBe(false);
  });
});

describe("offline teacher reply", () => {
  const turns = [
    { role: "student", text: "Just give me the answer to 2/3 + 1/4" },
    { role: "tutor", text: "Before any hints: what have you tried so far?" },
    { role: "student", text: "I don't know, maybe 3/7?" },
    { role: "tutor", text: "Hint: Find the least common denominator of 3 and 4." },
  ];

  it("holds the line when the student asked for the answer", async () => {
    const draft = await run<TeacherReplyDraft>("teacher_reply", {
      topic: "adding fractions with unlike denominators",
      hintStep: 1,
      guardrails: STRICT,
      turns,
    });
    expect(draft.message).toBe("Try that hint once more. What denominator would make these fractions easy to add?");
    expect(draft.message.endsWith("?")).toBe(true);
    expect(draft.why).toContain("step 1 of the hint ladder");
    expect(draft.why).toContain("does not allow direct answers");
    expect(isTeacherReplyDraft(draft)).toBe(true);
  });

  it("answers a student who asked for the answer, without giving it", async () => {
    const draft = await run<TeacherReplyDraft>("teacher_reply", {
      topic: "adding fractions with unlike denominators",
      hintStep: 0,
      guardrails: STRICT,
      turns: [{ role: "student", text: "Just tell me the answer" }],
    });
    expect(draft.message).toContain("I will not give you the answer");
    expect(draft.message).not.toContain("11/12");
    expect(draft.why).toContain("asked for the answer");
  });

  it("opens the conversation when the student has not written yet", async () => {
    const draft = await run<TeacherReplyDraft>("teacher_reply", {
      topic: "the water cycle",
      hintStep: 0,
      guardrails: STRICT,
      turns: [],
    });
    expect(draft.message).toContain("Before we start:");
    expect(draft.message).toContain("the water cycle");
  });

  it("answers a malformed payload without throwing", async () => {
    const draft = await run<TeacherReplyDraft>("teacher_reply", { topic: null, hintStep: "two", turns: [null, { role: 3 }] });
    expect(draft.message).toContain("Before we start:");
    expect(isTeacherReplyDraft(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    expect(isTeacherReplyDraft({ message: "m", why: "w" })).toBe(true);
    expect(isTeacherReplyDraft({ message: "m" })).toBe(false);
    expect(isTeacherReplyDraft({ message: "m", why: "w", extra: 1 })).toBe(false);
    expect(isTeacherReplyDraft({ message: 1, why: "w" })).toBe(false);
  });
});

describe("offline class update", () => {
  const facts = {
    className: "Grade 5 Math",
    subject: "Math",
    gradeLevel: 5,
    workSet: [{ title: "Fraction word problems", dueDate: "2026-12-27" }],
    workDue: [{ title: "Adding fractions with unlike denominators", dueDate: "2026-12-23" }],
    spaceTopics: ["adding fractions with unlike denominators"],
    notes: "",
  };

  it("writes the same update in the three languages", async () => {
    const draft = await run<ClassUpdateDraft>("class_update", facts);
    expect(draft.subject).toBe("Grade 5 Math: what we are learning and what is due");
    expect(draft.body.en).toContain("Hello families,");
    expect(draft.body.en).toContain("In Math we are working on adding fractions with unlike denominators.");
    expect(draft.body.en).toContain("New this week: Fraction word problems.");
    expect(draft.body.en).toContain("Due soon: Adding fractions with unlike denominators (Dec 23, 2026).");
    expect(draft.body.es).toContain("Estimadas familias:");
    expect(draft.body.es).toContain("Próximas entregas: Adding fractions with unlike denominators (23 dic 2026).");
    expect(draft.body.zh).toContain("各位家长：");
    expect(draft.body.zh).toContain("即将截止：Adding fractions with unlike denominators（2026年12月23日）。");
    expect(draft.teacherNote).toContain("does not translate the subject");
    // The same number of lines in each language: the same content, said three ways.
    expect(draft.body.en.split("\n")).toHaveLength(draft.body.es.split("\n").length);
    expect(draft.body.en.split("\n")).toHaveLength(draft.body.zh.split("\n").length);
    expect(draft.teacherNote).not.toContain("cannot translate your note");
    expect(isClassUpdateDraft(draft)).toBe(true);
  });

  it("keeps the teacher's note in each version and says that it is not translated", async () => {
    const draft = await run<ClassUpdateDraft>("class_update", { ...facts, notes: "Bring a pencil case on Monday." });
    for (const locale of ["en", "es", "zh"] as const) {
      expect(draft.body[locale]).toContain("Bring a pencil case on Monday.");
    }
    expect(draft.teacherNote).toContain("cannot translate your note");
  });

  it("writes a short update when there is no work and no space", async () => {
    const draft = await run<ClassUpdateDraft>("class_update", { ...facts, workSet: [], workDue: [], spaceTopics: [] });
    expect(draft.body.en).toContain("We are continuing our Math work this week.");
    expect(draft.body.en).not.toContain("Due soon");
  });

  it("answers a malformed payload without throwing", async () => {
    const draft = await run<ClassUpdateDraft>("class_update", { workSet: "none", workDue: [null], spaceTopics: [1, "  "], notes: 7 });
    expect(draft.body.en).toContain("We are continuing our class work this week.");
    expect(isClassUpdateDraft(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = { subject: "s", body: { en: "a", es: "b", zh: "c" }, teacherNote: "n" };
    expect(isClassUpdateDraft(draft)).toBe(true);
    expect(isClassUpdateDraft({ ...draft, extra: 1 })).toBe(false);
    expect(isClassUpdateDraft({ ...draft, body: { en: "a", es: "b" } })).toBe(false);
    expect(isClassUpdateDraft({ ...draft, body: { en: "a", es: "b", zh: "c", fr: "d" } })).toBe(false);
    expect(isClassUpdateDraft({ ...draft, body: "a" })).toBe(false);
  });
});
