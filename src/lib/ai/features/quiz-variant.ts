import type { RubricCriterion } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, isObject } from "./shared";
import {
  PRACTICE_BANK,
  QUESTION_SCHEMA,
  RUBRIC_SCHEMA,
  isPracticeDraft,
  readPracticeQuestion,
  readRubric,
  type PracticeDraft,
  type PracticeQuestion,
} from "./reteach-practice";

export interface QuizVariantInput {
  assignmentTitle: string;
  gradeLevel: number;
  /** The quiz's own questions, with their answers. The teacher's material; no student's work. */
  questions: PracticeQuestion[];
  rubric: RubricCriterion[];
}

/** A second form of a quiz: the same skills, different questions, with its own answer key. */
export type QuizVariantDraft = PracticeDraft;

export function isQuizVariantDraft(value: unknown): value is QuizVariantDraft {
  return isPracticeDraft(value);
}

/**
 * Move the options along, so that the right answer is not where it was in
 * the original question. Deterministic: the new place depends only on the
 * question's position and on where the original had its right answer.
 */
function rotate(question: PracticeQuestion, original: PracticeQuestion, index: number): PracticeQuestion {
  const count = question.options.length;
  if (question.type !== "multiple_choice" || count < 2 || question.correctIndex < 0) return question;
  const originalIndex = original.correctIndex >= 0 && original.correctIndex < count ? original.correctIndex : 0;
  const target = (originalIndex + 1 + (index % (count - 1))) % count;
  const by = (question.correctIndex - target + count) % count;
  const options = question.options.map((_, position) => question.options[(position + by) % count]);
  return { ...question, options, correctIndex: target };
}

function demo(p: QuizVariantInput): QuizVariantDraft {
  const title = asString(p.assignmentTitle, "the quiz").trim() || "the quiz";
  const source = (Array.isArray(p.questions) ? p.questions : []).filter(isObject).slice(0, 12);
  const rubric = readRubric(p.rubric);

  const used = new Set<string>();
  const unchanged: number[] = [];
  const questions = source.map((question, index) => {
    const original = readPracticeQuestion(question, `q${index + 1}`);
    const candidates = PRACTICE_BANK.filter(
      (candidate) => candidate.match.test(original.prompt.toLowerCase()) && !used.has(candidate.id),
    );
    // Only a second form in the question's own format replaces it; anything else would test a
    // different kind of question. The points stay the original's, so the two forms add up the same.
    const entry = candidates.find((candidate) => candidate.question.type === original.type);
    if (!entry) {
      unchanged.push(index + 1);
      return original;
    }
    used.add(entry.id);
    return rotate({ ...entry.question, id: `v${index + 1}`, points: original.points }, original, index);
  });

  const list = unchanged.join(", ");
  const teacherNote = [
    "Check every answer before you publish.",
    unchanged.length > 0
      ? `The offline provider had no second form for question${unchanged.length === 1 ? "" : "s"} ${list}, so ${unchanged.length === 1 ? "it is" : "they are"} unchanged and marked. Edit ${unchanged.length === 1 ? "it" : "them"} yourself, or use the Claude provider.`
      : "Every question was replaced by a second form from the offline provider's bank.",
    "The right option is not in the same place in every question.",
  ].join(" ");

  return {
    title: `${title} (form B)`,
    description: `A second form of ${title.toLowerCase()}. It tests the same skills with different numbers, wording or contexts.`,
    questions,
    rubric,
    teacherNote,
  };
}

export const quizVariant = defineFeature("quiz_variant", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "description", "questions", "rubric", "teacherNote"],
    properties: {
      title: { type: "string" },
      description: { type: "string" },
      questions: { type: "array", items: QUESTION_SCHEMA },
      rubric: { type: "array", items: RUBRIC_SCHEMA },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Write a second form of a quiz: for every question, a different question that tests the same skill at the same difficulty, with different numbers, wording or context and its own answer key. Keep the order and the points of the original questions, and keep the rubric, which describes the same skills. Give each new question an id, a hint that points to the method, and an explanation of the right answer. A multiple-choice question has two to four options and a correctIndex that points to the right one, with acceptedAnswers empty; put the right option in a different place in different questions. A short-answer question has options empty, correctIndex -1 and its acceptedAnswers. Write in English, the language of the quiz. Do not change the skill a question tests, do not make a question easier or harder, and do not invent a fact. If a question cannot be varied, copy it unchanged with its original id and say so in teacherNote. In teacherNote, say what the teacher should check before publishing.",
  validate: isQuizVariantDraft,
  demo,
  sample: {
    assignmentTitle: "Adding fractions with unlike denominators",
    gradeLevel: 5,
    questions: [
      {
        id: "q1",
        type: "multiple_choice",
        prompt: "What is 1/2 + 1/4?",
        points: 1,
        options: ["3/4", "2/6", "1/6", "2/4"],
        correctIndex: 0,
        acceptedAnswers: [],
        hint: "Rewrite 1/2 as fourths.",
        explanation: "1/2 = 2/4, and 2/4 + 1/4 = 3/4.",
      },
      {
        id: "q2",
        type: "short_answer",
        prompt: "What is 3/4 − 1/4? Write your answer as a fraction.",
        points: 2,
        options: [],
        correctIndex: -1,
        acceptedAnswers: ["1/2", "2/4"],
        hint: "The denominators match, so subtract the numerators.",
        explanation: "3/4 − 1/4 = 2/4 = 1/2.",
      },
      {
        id: "q3",
        type: "multiple_choice",
        prompt: "Which is the least common denominator of 1/3 and 1/6?",
        points: 1,
        options: ["6", "3", "9", "12"],
        correctIndex: 0,
        acceptedAnswers: [],
        hint: "List the multiples of 3 and of 6.",
        explanation: "6 is the smallest number that both 3 and 6 divide into.",
      },
    ],
    rubric: [
      { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
      { id: "working", criterion: "Working shown", lookFor: "Shows each step, not only the result." },
      { id: "accuracy", criterion: "Accuracy", lookFor: "Computes or names correctly." },
    ],
  },
});
