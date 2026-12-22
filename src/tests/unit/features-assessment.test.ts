import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { classifyAiUse, isAiUseSummaryDraft, type AiUseSummaryDraft } from "@/lib/ai/features/ai-use-summary";
import {
  isConferencePointsDraft,
  type ConferencePointsDraft,
  type StudentTermFacts,
} from "@/lib/ai/features/conference-points";
import { estimateGradeLevel, findItemIssues, isItemCheck, type ItemCheck } from "@/lib/ai/features/item-check";
import {
  DUE_DATE_PLACEHOLDER,
  isInstructionsPlainDraft,
  type InstructionsPlainDraft,
} from "@/lib/ai/features/instructions-plain";
import { isQuizVariantDraft, type QuizVariantDraft } from "@/lib/ai/features/quiz-variant";
import { isReportCommentDraft, type ReportCommentDraft } from "@/lib/ai/features/report-comment";
import {
  isPracticeDraft,
  isPracticeQuestion,
  type PracticeDraft,
  type PracticeQuestion,
} from "@/lib/ai/features/reteach-practice";
import { isShortAnswerScoreDraft, type ShortAnswerScoreDraft } from "@/lib/ai/features/short-answer-score";
import { isStudentRubricDraft, type StudentRubricDraft } from "@/lib/ai/features/student-rubric";
import type { RubricCriterion } from "@/lib/types";

const RUBRIC: RubricCriterion[] = [
  { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
  { id: "working", criterion: "Working shown", lookFor: "Shows each step, not only the result." },
  { id: "accuracy", criterion: "Accuracy", lookFor: "Computes or names correctly." },
];

function mc(id: string, prompt: string, options: string[], correctIndex: number, hint = "", explanation = ""): PracticeQuestion {
  return { id, type: "multiple_choice", prompt, points: 1, options, correctIndex, acceptedAnswers: [], hint, explanation };
}

function sa(id: string, prompt: string, acceptedAnswers: string[], hint = "", explanation = ""): PracticeQuestion {
  return { id, type: "short_answer", prompt, points: 2, options: [], correctIndex: -1, acceptedAnswers, hint, explanation };
}

const FACTS: StudentTermFacts = {
  studentFirstName: "Maya",
  gradeLevel: 5,
  attendance: { present: 19, absent: 0, late: 1, excused: 1 },
  work: { turnedIn: 2, missing: 0, dueSoon: 3 },
  feedback: ["Maya showed a good understanding of equivalent fractions. Next step: keep writing each step so the reasoning is easy to follow."],
  studyPartnerMinutes: 23,
};

describe("offline reteach practice", () => {
  const payload = {
    assignmentTitle: "Adding fractions with unlike denominators",
    subject: "Math",
    gradeLevel: 5,
    weakQuestions: [
      { prompt: "What is 1/3 + 1/6?", correctRate: 0.4, commonWrong: "2/9", explanation: "1/3 = 2/6, and 2/6 + 1/6 = 3/6 = 1/2." },
      { prompt: "A recipe needs 2/3 cup of flour. How much is needed for a double batch? Write your answer as a fraction.", correctRate: 0.5, commonWrong: "4/6", explanation: "2/3 + 2/3 = 4/3, which is 1 1/3." },
    ],
  };

  it("writes a new question for a gap it has a bank entry for, and tops the set up to three", async () => {
    const draft = (await demoProvider.runTool("reteach_practice", payload)).data as PracticeDraft;
    expect(draft.title).toBe("Reteach practice: Adding fractions with unlike denominators");
    expect(draft.questions).toHaveLength(3);
    expect(draft.questions[0].prompt).toBe("What is 1/2 + 1/6?");
    expect(draft.questions[0].options?.[draft.questions[0].correctIndex ?? -1]).toBe("2/3");
    expect(draft.questions[1].prompt).toContain("3/4 cup of milk");
    expect(draft.questions[2].acceptedAnswers).toEqual([]);
    expect(draft.rubric.length).toBeGreaterThanOrEqual(3);
    expect(draft.teacherNote).toContain("general question");
    expect(isPracticeDraft(draft)).toBe(true);
  });

  it("says nothing about how the class did in a set that will be given to students", async () => {
    const draft = (await demoProvider.runTool("reteach_practice", payload)).data as PracticeDraft;
    const text = JSON.stringify(draft);
    expect(text).not.toContain("0.4");
    expect(text).not.toContain("2/9");
    expect(text).not.toMatch(/correct rate|per cent|%/i);
  });

  it("asks for the steps when it has no bank entry for a gap, and says so", async () => {
    const draft = (await demoProvider.runTool("reteach_practice", {
      ...payload,
      weakQuestions: [{ prompt: "Why does the moon have phases?", correctRate: 0.3, commonWrong: "The Earth blocks it", explanation: "" }],
    })).data as PracticeDraft;
    // The question says nothing about how the class did: a wrong answer a student gave is not put in front of the class.
    expect(draft.questions[0].prompt).toBe("Show how you would answer “Why does the moon have phases?”. Write each step.");
    expect(draft.questions[0].prompt).not.toContain("The Earth blocks it");
    expect(draft.questions[0].type).toBe("short_answer");
    expect(draft.teacherNote).toContain("no new question");
    expect(draft.rubric.some((criterion) => criterion.id === "mistake")).toBe(true);
  });

  it("answers a payload it cannot read without throwing", async () => {
    const draft = (await demoProvider.runTool("reteach_practice", {})).data as PracticeDraft;
    expect(isPracticeDraft(draft)).toBe(true);
    expect(draft.questions).toHaveLength(3);
    expect(draft.teacherNote).toContain("No gaps were given");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft: PracticeDraft = { title: "t", description: "d", questions: [mc("q1", "p", ["a", "b"], 0)], rubric: RUBRIC, teacherNote: "n" };
    expect(isPracticeDraft(draft)).toBe(true);
    expect(isPracticeDraft(undefined)).toBe(false);
    expect(isPracticeDraft({ ...draft, extra: 1 })).toBe(false);
    expect(isPracticeDraft({ ...draft, questions: [{ ...draft.questions[0], extra: 1 }] })).toBe(false);
    expect(isPracticeDraft({ ...draft, rubric: [{ id: "x", criterion: "c" }] })).toBe(false);
    // A multiple-choice question whose right option is not among the options cannot be published.
    expect(isPracticeQuestion(mc("q1", "p", ["a", "b"], 5))).toBe(false);
    expect(isPracticeQuestion(mc("q1", "p", ["a"], 0))).toBe(false);
    expect(isPracticeQuestion({ ...sa("q1", "p", ["a"]), type: "essay" })).toBe(false);
    expect(isPracticeQuestion({ ...sa("q1", "p", ["a"]), points: 0 })).toBe(false);
  });
});

describe("offline quiz variant", () => {
  const payload = {
    assignmentTitle: "Adding fractions with unlike denominators",
    gradeLevel: 5,
    questions: [
      mc("q1", "What is 1/2 + 1/4?", ["3/4", "2/6", "1/6", "2/4"], 0, "Rewrite 1/2 as fourths.", "1/2 = 2/4, and 2/4 + 1/4 = 3/4."),
      sa("q2", "What is 3/4 − 1/4? Write your answer as a fraction.", ["1/2", "2/4"], "The denominators match.", "3/4 − 1/4 = 2/4 = 1/2."),
      mc("q3", "Why do we line up the digits by place value?", ["To add the right place", "To make the sum bigger", "To count the digits", "To draw them"], 0),
    ],
    rubric: RUBRIC,
  };

  it("replaces the questions it has a bank entry for and moves the right option", async () => {
    const draft = (await demoProvider.runTool("quiz_variant", payload)).data as QuizVariantDraft;
    expect(draft.title).toBe("Adding fractions with unlike denominators (form B)");
    expect(draft.questions).toHaveLength(3);
    expect(draft.questions[0].prompt).toBe("What is 1/4 + 3/8?");
    expect(draft.questions[0].options[draft.questions[0].correctIndex]).toBe("5/8");
    // The original had the right answer first; the second form does not.
    expect(draft.questions[0].correctIndex).not.toBe(payload.questions[0].correctIndex);
    expect(draft.questions[1].prompt).toBe("What is 5/6 − 1/6? Write your answer as a fraction.");
    expect(draft.questions[1].acceptedAnswers).toEqual(["4/6", "2/3"]);
    expect(draft.rubric).toEqual(RUBRIC);
    expect(isQuizVariantDraft(draft)).toBe(true);
  });

  it("keeps every option and only changes their order", async () => {
    const draft = (await demoProvider.runTool("quiz_variant", {
      ...payload,
      questions: [
        mc("q1", "What is 1/2 + 1/4?", ["3/4", "2/6", "1/6", "2/4"], 0),
        mc("q2", "What is 1/3 + 1/6?", ["1/2", "2/9", "2/6", "1/9"], 0),
      ],
    })).data as QuizVariantDraft;
    const second = draft.questions[1];
    expect(second.prompt).toBe("What is 1/2 + 1/6?");
    expect([...second.options].sort()).toEqual(["1/3", "2/3", "2/8", "5/6"]);
    expect(second.options[second.correctIndex]).toBe("2/3");
    expect(second.correctIndex).toBe(2);
  });

  it("leaves a question it cannot vary unchanged, with its id, and says so", async () => {
    const draft = (await demoProvider.runTool("quiz_variant", payload)).data as QuizVariantDraft;
    expect(draft.questions[2]).toEqual(payload.questions[2]);
    expect(draft.teacherNote).toContain("question 3");
    expect(draft.teacherNote).toContain("unchanged");
  });

  it("leaves a question unchanged when the bank has no second form in the same format", async () => {
    const draft = (await demoProvider.runTool("quiz_variant", {
      ...payload,
      questions: [mc("q1", "Write 5/10 in simplest form.", ["1/2", "5/10", "1/5", "2/10"], 0)],
    })).data as QuizVariantDraft;
    // The only bank entry for "simplest form" is a short answer. Swapping a multiple-choice question for a
    // short answer would test a different kind of question, so the original stays and is marked.
    expect(draft.questions[0].type).toBe("multiple_choice");
    expect(draft.questions[0].prompt).toBe("Write 5/10 in simplest form.");
    expect(draft.teacherNote).toContain("question 1");
  });

  it("keeps the points of the original question", async () => {
    const draft = (await demoProvider.runTool("quiz_variant", {
      ...payload,
      questions: [{ ...mc("q1", "What is 1/2 + 1/4?", ["3/4", "2/6", "1/6", "2/4"], 0), points: 5 }],
    })).data as QuizVariantDraft;
    expect(draft.questions[0].prompt).not.toBe("What is 1/2 + 1/4?");
    expect(draft.questions[0].points).toBe(5);
  });

  it("answers a payload it cannot read without throwing", async () => {
    const draft = (await demoProvider.runTool("quiz_variant", { questions: "none" })).data as QuizVariantDraft;
    expect(isQuizVariantDraft(draft)).toBe(true);
    expect(draft.questions).toEqual([]);
  });
});

describe("offline item check", () => {
  const clean = mc("q1", "What is 1/2 + 1/4?", ["3/4", "2/6", "1/6", "2/4"], 1, "Rewrite 1/2 as fourths.", "1/2 = 2/4, and 2/4 + 1/4 = 3/4.");
  const giveaway = mc("q2", "Which organism makes its own food?", ["A plant", "A fish", "A heron", "A snail"], 0, "The answer is a plant.");
  const weak = mc("q3", "Which organism makes its own food?", ["A plant", "A plant", "None of the above", "A fish"], 0);
  const ambiguous = sa("q4", "What is 3/4 − 1/4? Explain why.", ["1/2"]);

  it("leaves a clean question ready", async () => {
    const check = (await demoProvider.runTool("item_check", { gradeLevel: 5, questions: [clean], rubric: RUBRIC })).data as ItemCheck;
    expect(check.items).toEqual([{ questionId: "q1", prompt: clean.prompt, issues: [], verdict: "ready" }]);
    expect(check.overall).toContain("nothing to change");
    expect(isItemCheck(check)).toBe(true);
  });

  it("flags a hint that states the answer, a repeated option and a question that asks two things", async () => {
    const check = (await demoProvider.runTool("item_check", {
      gradeLevel: 5,
      questions: [giveaway, weak, ambiguous],
      rubric: RUBRIC,
    })).data as ItemCheck;
    const kinds = (id: string) => check.items.find((item) => item.questionId === id)?.issues.map((issue) => issue.kind);
    expect(kinds("q2")).toContain("giveaway");
    expect(kinds("q3")).toContain("weak_distractor");
    expect(kinds("q4")).toContain("ambiguity");
    expect(check.items.every((item) => item.verdict === "revise")).toBe(true);
    expect(check.overall).toContain("3 of 3");
  });

  it("flags a question the rubric does not cover", () => {
    const issues = findItemIssues(clean, [{ id: "neat", criterion: "Neatness", lookFor: "Writes on the lines." }], 5);
    expect(issues.map((issue) => issue.kind)).toEqual(["mismatch"]);
    expect(findItemIssues(sa("q5", "Explain why the sky is blue.", []), [{ id: "r", criterion: "Reasoning", lookFor: "Explains the idea in own words." }], 5)).toEqual([]);
    expect(findItemIssues(clean, [], 5).map((issue) => issue.kind)).toEqual(["mismatch"]);
  });

  it("flags a right option that stands out from the wrong ones", () => {
    const long = mc("q6", "What happens to a food chain if the producers disappear?", ["It collapses, because every other level depends on the energy the producers capture", "Nothing", "A little", "Some change"], 0);
    expect(findItemIssues(long, RUBRIC, 5).some((issue) => issue.kind === "giveaway")).toBe(true);
  });

  it("estimates a reading level by formula and says it is an estimate", () => {
    expect(estimateGradeLevel("What is 1/2 + 1/4?")).toBe(0);
    const hard = "Explain how the author's point of view shapes what a primary source includes and leaves out, and why historians check it.";
    const level = estimateGradeLevel(hard);
    expect(level).toBeGreaterThan(6);
    const issues = findItemIssues(sa("q7", hard, []), RUBRIC, 5);
    const reading = issues.find((issue) => issue.kind === "reading_level");
    expect(reading?.note).toContain("formula");
    expect(reading?.suggestion).toContain("not a placement");
  });

  it("says when the right answer is the first option in every question", async () => {
    const check = (await demoProvider.runTool("item_check", {
      gradeLevel: 5,
      questions: [
        mc("q1", "What is 1/2 + 1/4?", ["3/4", "2/6", "1/6", "2/4"], 0, "Rewrite 1/2 as fourths."),
        mc("q8", "What is 1/3 + 1/6?", ["1/2", "2/9", "2/6", "1/9"], 0, "Rewrite 1/3 as sixths."),
      ],
      rubric: RUBRIC,
    })).data as ItemCheck;
    expect(check.items.every((item) => item.verdict === "ready")).toBe(true);
    expect(check.overall).toContain("first option in every multiple-choice question");
  });

  it("answers a payload it cannot read without throwing", async () => {
    const check = (await demoProvider.runTool("item_check", {})).data as ItemCheck;
    expect(isItemCheck(check)).toBe(true);
    expect(check.items).toEqual([]);
  });

  it("turns away an answer of the wrong shape", () => {
    const check: ItemCheck = { items: [], overall: "o", teacherNote: "n" };
    expect(isItemCheck(check)).toBe(true);
    expect(isItemCheck({ ...check, extra: 1 })).toBe(false);
    expect(isItemCheck({ ...check, items: [{ questionId: "q1", prompt: "p", issues: [], verdict: "maybe" }] })).toBe(false);
    expect(isItemCheck({ ...check, items: [{ questionId: "q1", prompt: "p", issues: [{ kind: "vague", note: "n", suggestion: "s" }], verdict: "revise" }] })).toBe(false);
    expect(isItemCheck({ ...check, items: [{ questionId: "q1", prompt: "p", issues: [{ kind: "giveaway", note: "n", suggestion: "s", extra: 1 }], verdict: "revise" }] })).toBe(false);
  });
});

describe("offline plain-language instructions", () => {
  const payload = {
    title: "Adding fractions with unlike denominators",
    description: "Find a common denominator, then add. Show each step.",
    prompts: ["What is 1/2 + 1/4?", "What is 1/3 + 1/6?", "What is 3/4 − 1/4? Write your answer as a fraction."],
    gradeLevel: 5,
  };

  it("puts the description and the questions in order as steps", async () => {
    const draft = (await demoProvider.runTool("instructions_plain", payload)).data as InstructionsPlainDraft;
    expect(draft.steps[0]).toBe("Find a common denominator, then add.");
    expect(draft.steps[1]).toBe("Show each step.");
    expect(draft.steps[2]).toContain("Answer all 3 questions.");
    expect(draft.steps[2]).toContain("What is 1/2 + 1/4?");
    expect(draft.familyNote).toBe(`This work is about adding fractions with unlike denominators. It has 3 questions. It is due on ${DUE_DATE_PLACEHOLDER}.`);
    expect(draft.teacherNote).toContain("due date");
    expect(isInstructionsPlainDraft(draft)).toBe(true);
  });

  it("answers a payload it cannot read without throwing", async () => {
    const draft = (await demoProvider.runTool("instructions_plain", {})).data as InstructionsPlainDraft;
    expect(isInstructionsPlainDraft(draft)).toBe(true);
    expect(draft.steps.length).toBeGreaterThan(0);
    expect(draft.familyNote).toContain(DUE_DATE_PLACEHOLDER);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft: InstructionsPlainDraft = { steps: ["s"], familyNote: "f", teacherNote: "n" };
    expect(isInstructionsPlainDraft(draft)).toBe(true);
    expect(isInstructionsPlainDraft({ ...draft, extra: 1 })).toBe(false);
    expect(isInstructionsPlainDraft({ ...draft, steps: [1] })).toBe(false);
  });
});

describe("offline student rubric", () => {
  it("turns each criterion into a statement a student can check", async () => {
    const draft = (await demoProvider.runTool("student_rubric", {
      assignmentTitle: "Equivalent fractions",
      rubric: RUBRIC,
    })).data as StudentRubricDraft;
    expect(draft.title).toBe("Equivalent fractions: what I need to do");
    expect(draft.items).toEqual([
      { criterion: "Understanding", whatToDo: "I can explain the idea in my own words." },
      { criterion: "Working shown", whatToDo: "I can show each step, not only the result." },
      { criterion: "Accuracy", whatToDo: "I can compute or name correctly." },
    ]);
    expect(isStudentRubricDraft(draft)).toBe(true);
  });

  it("marks a line it cannot turn into a statement", async () => {
    const draft = (await demoProvider.runTool("student_rubric", {
      assignmentTitle: "Lab report",
      rubric: [{ id: "r", criterion: "Care", lookFor: "Careful with the equipment." }],
    })).data as StudentRubricDraft;
    expect(draft.items[0].whatToDo).toBe("I need to show: Careful with the equipment.");
    expect(draft.teacherNote).toContain("One line could not be turned");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft: StudentRubricDraft = { title: "t", items: [{ criterion: "c", whatToDo: "w" }], teacherNote: "n" };
    expect(isStudentRubricDraft(draft)).toBe(true);
    expect(isStudentRubricDraft({ ...draft, items: [{ criterion: "c" }] })).toBe(false);
    expect(isStudentRubricDraft({ ...draft, extra: 1 })).toBe(false);
  });
});

describe("offline AI-use summary", () => {
  const statements = [
    "None. I worked it out on my own.",
    "I asked the study partner what a producer is, then wrote the answers in my own words.",
    "I used a chatbot to check my spelling after I had finished the answers.",
    "No AI. I used the class notes.",
  ];

  it("sorts a statement into one kind of use by the words it uses", () => {
    expect(classifyAiUse("None. I worked it out on my own.")).toBe("none");
    expect(classifyAiUse("No AI.")).toBe("none");
    expect(classifyAiUse("I did not use the chatbot.")).toBe("none");
    expect(classifyAiUse("I used a chatbot to check my spelling.")).toBe("checking");
    expect(classifyAiUse("I asked the study partner what a producer is.")).toBe("ideas");
    expect(classifyAiUse("It helped me write the first paragraph.")).toBe("drafting");
    expect(classifyAiUse("It fixed my grammar.")).toBe("editing");
    expect(classifyAiUse("I used it for the pictures.")).toBe("other");
  });

  it("groups the statements into themes that add up to the counts", async () => {
    const draft = (await demoProvider.runTool("ai_use_summary", {
      assignmentTitle: "Ecosystem vocabulary",
      statements,
      counts: { none: 2, checking: 1, ideas: 1, drafting: 0, editing: 0, other: 0 },
    })).data as AiUseSummaryDraft;
    expect(draft.overview).toBe("Of the 4 statements, 2 say no AI was used, 1 describe checking finished work, 1 describe asking for ideas or explanations.");
    expect(draft.themes.map((theme) => [theme.theme, theme.count])).toEqual([
      ["No AI was used", 2],
      ["Checking finished work", 1],
      ["Asking for ideas or explanations", 1],
    ]);
    expect(draft.themes[1].example).toBe(statements[2]);
    expect(draft.followUp.length).toBeGreaterThan(0);
    expect(draft.teacherNote).toContain("No student is named");
    expect(isAiUseSummaryDraft(draft)).toBe(true);
  });

  it("answers a payload it cannot read without throwing", async () => {
    const draft = (await demoProvider.runTool("ai_use_summary", { statements: [1, null] })).data as AiUseSummaryDraft;
    expect(isAiUseSummaryDraft(draft)).toBe(true);
    expect(draft.overview).toContain("No AI-use statements");
    expect(draft.followUp.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft: AiUseSummaryDraft = { overview: "o", themes: [{ theme: "t", count: 1, example: "e" }], followUp: [], teacherNote: "n" };
    expect(isAiUseSummaryDraft(draft)).toBe(true);
    expect(isAiUseSummaryDraft({ ...draft, themes: [{ theme: "t", count: -1, example: "e" }] })).toBe(false);
    expect(isAiUseSummaryDraft({ ...draft, themes: [{ theme: "t", count: 1 }] })).toBe(false);
    expect(isAiUseSummaryDraft({ ...draft, extra: 1 })).toBe(false);
  });
});

describe("offline short-answer score", () => {
  const base = { prompt: "Solve 3x = 21. Write just the number.", points: 2, rubric: RUBRIC, gradeLevel: 7 };

  it("suggests the full marks for an answer that shows working, and says it cannot check the result", async () => {
    const draft = (await demoProvider.runTool("short_answer_score", { ...base, answer: "I divided 21 by 3 and got 7" })).data as ShortAnswerScoreDraft;
    expect(draft.suggestedPoints).toBe(2);
    expect(draft.maxPoints).toBe(2);
    expect(draft.missing).toBe("");
    expect(draft.confidence).toBe("medium");
    expect(draft.reason).toContain("answer key");
    expect(isShortAnswerScoreDraft(draft)).toBe(true);
  });

  it("suggests half marks for a bare result, and says what is missing", async () => {
    const draft = (await demoProvider.runTool("short_answer_score", { ...base, answer: "7" })).data as ShortAnswerScoreDraft;
    expect(draft.suggestedPoints).toBe(1);
    expect(draft.missing).toContain("steps");
    expect(draft.confidence).toBe("low");
  });

  it("does not ask for working when the rubric does not", async () => {
    const draft = (await demoProvider.runTool("short_answer_score", {
      ...base,
      rubric: [{ id: "accuracy", criterion: "Accuracy", lookFor: "Names the right word." }],
      answer: "habitat",
    })).data as ShortAnswerScoreDraft;
    expect(draft.missing).toBe("");
    expect(draft.reason).toContain("bare result");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft: ShortAnswerScoreDraft = { suggestedPoints: 1, maxPoints: 2, reason: "r", missing: "", confidence: "low" };
    expect(isShortAnswerScoreDraft(draft)).toBe(true);
    expect(isShortAnswerScoreDraft({ ...draft, confidence: "certain" })).toBe(false);
    expect(isShortAnswerScoreDraft({ ...draft, suggestedPoints: "1" })).toBe(false);
    expect(isShortAnswerScoreDraft({ ...draft, extra: 1 })).toBe(false);
  });
});

describe("offline conference points", () => {
  it("builds the points from the counts and the teacher's own comments", async () => {
    const draft = (await demoProvider.runTool("conference_points", { ...FACTS })).data as ConferencePointsDraft;
    expect(draft.goingWell[0]).toBe("Maya has turned in 2 pieces of work set in your classes.");
    expect(draft.goingWell[1]).toBe("Maya has been at school on 20 of the last 21 school days.");
    expect(draft.goingWell[2]).toBe("Maya has spent 23 minutes with the study partner.");
    expect(draft.goingWell[3]).toContain("Your own comment");
    expect(draft.toDiscuss).toEqual([
      "3 pieces of work are due in the next week.",
      "In the last 30 days: 1 late arrival.",
    ]);
    expect(draft.questionsToAsk.some((question) => question.includes("Maya"))).toBe(true);
    expect(draft.nextSteps.length).toBeGreaterThan(0);
    expect(draft.caution).toContain("not why");
    expect(isConferencePointsDraft(draft)).toBe(true);
  });

  it("names what is past due and what the counts do not show", async () => {
    const draft = (await demoProvider.runTool("conference_points", {
      ...FACTS,
      attendance: { present: 14, absent: 4, late: 2, excused: 1 },
      work: { turnedIn: 1, missing: 2, dueSoon: 0 },
      feedback: [],
      studyPartnerMinutes: 0,
    })).data as ConferencePointsDraft;
    expect(draft.toDiscuss[0]).toBe("2 pieces of work set in your classes are past due.");
    expect(draft.toDiscuss[1]).toBe("In the last 30 days: 4 absences and 2 late arrivals.");
    expect(draft.toDiscuss[2]).toContain("has not used the study partner");
    expect(draft.nextSteps[0]).toContain("which work will be completed");
    const text = JSON.stringify(draft);
    expect(text).not.toMatch(/always|never|compared|other students|risk|score/i);
  });

  it("answers a payload it cannot read without throwing", async () => {
    const draft = (await demoProvider.runTool("conference_points", {})).data as ConferencePointsDraft;
    expect(isConferencePointsDraft(draft)).toBe(true);
    expect(draft.goingWell.length).toBeGreaterThan(0);
    expect(draft.toDiscuss.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft: ConferencePointsDraft = { goingWell: [], toDiscuss: [], questionsToAsk: [], nextSteps: [], caution: "c" };
    expect(isConferencePointsDraft(draft)).toBe(true);
    expect(isConferencePointsDraft({ ...draft, caution: 1 })).toBe(false);
    expect(isConferencePointsDraft({ ...draft, extra: 1 })).toBe(false);
  });
});

describe("offline report comment", () => {
  it("writes one paragraph that says what the record shows", async () => {
    const draft = (await demoProvider.runTool("report_comment", { ...FACTS, subject: "Math" })).data as ReportCommentDraft;
    expect(draft.comment).toBe(
      "In math this term, Maya was at school on 20 of the last 21 school days. Maya turned in every piece of work set so far. Maya spent 23 minutes with the study partner. Maya showed a good understanding of equivalent fractions. Keep writing each step so the reasoning is easy to follow.",
    );
    expect(draft.strengths).toBe("Maya showed a good understanding of equivalent fractions.");
    expect(draft.nextStep).toBe("Keep writing each step so the reasoning is easy to follow.");
    expect(draft.teacherNote).toContain("not why");
    expect(isReportCommentDraft(draft)).toBe(true);
  });

  it("says when there is not enough on the record", async () => {
    const draft = (await demoProvider.runTool("report_comment", {
      studentFirstName: "Sam",
      gradeLevel: 5,
      subject: "Math",
      attendance: { present: 0, absent: 0, late: 0, excused: 0 },
      work: { turnedIn: 0, missing: 0, dueSoon: 0 },
      feedback: [],
      studyPartnerMinutes: 0,
    })).data as ReportCommentDraft;
    expect(draft.comment).toContain("not enough on the record");
    expect(draft.nextStep).toContain("next step");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft: ReportCommentDraft = { comment: "c", strengths: "s", nextStep: "n", teacherNote: "t" };
    expect(isReportCommentDraft(draft)).toBe(true);
    expect(isReportCommentDraft({ ...draft, strengths: undefined })).toBe(false);
    expect(isReportCommentDraft({ ...draft, extra: 1 })).toBe(false);
  });
});
