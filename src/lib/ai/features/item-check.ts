import type { RubricCriterion } from "@/lib/types";
import { defineFeature } from "./define";
import { asNumber, hasKeys, isObject, str } from "./shared";
import { readPracticeQuestion, readRubric, type PracticeQuestion } from "./reteach-practice";

export const ITEM_ISSUE_KINDS = ["ambiguity", "giveaway", "weak_distractor", "reading_level", "mismatch"] as const;
export type ItemIssueKind = (typeof ITEM_ISSUE_KINDS)[number];

export const ITEM_VERDICTS = ["ready", "revise"] as const;
export type ItemVerdict = (typeof ITEM_VERDICTS)[number];

export interface ItemIssue {
  kind: ItemIssueKind;
  note: string;
  suggestion: string;
}

export interface ItemCheckItem {
  questionId: string;
  prompt: string;
  issues: ItemIssue[];
  verdict: ItemVerdict;
}

export interface ItemCheck {
  items: ItemCheckItem[];
  overall: string;
  teacherNote: string;
}

export interface ItemCheckInput {
  gradeLevel: number;
  /** The draft's questions, with their answers. The teacher's material; no student's work. */
  questions: PracticeQuestion[];
  rubric: RubricCriterion[];
}

export function isItemIssue(value: unknown): value is ItemIssue {
  return (
    isObject(value) &&
    hasKeys(value, ["kind", "note", "suggestion"]) &&
    str(value.kind) &&
    (ITEM_ISSUE_KINDS as readonly string[]).includes(value.kind) &&
    str(value.note) &&
    str(value.suggestion)
  );
}

export function isItemCheckItem(value: unknown): value is ItemCheckItem {
  return (
    isObject(value) &&
    hasKeys(value, ["questionId", "prompt", "issues", "verdict"]) &&
    str(value.questionId) &&
    str(value.prompt) &&
    Array.isArray(value.issues) &&
    value.issues.every(isItemIssue) &&
    str(value.verdict) &&
    (ITEM_VERDICTS as readonly string[]).includes(value.verdict)
  );
}

export function isItemCheck(value: unknown): value is ItemCheck {
  return (
    isObject(value) &&
    hasKeys(value, ["items", "overall", "teacherNote"]) &&
    Array.isArray(value.items) &&
    value.items.every(isItemCheckItem) &&
    str(value.overall) &&
    str(value.teacherNote)
  );
}

/* ------------------------------------------------------- the fixed checks */

function syllables(word: string): number {
  const letters = word.toLowerCase().replace(/[^a-z]/g, "");
  if (letters.length <= 3) return 1;
  const groups = letters.replace(/e$/, "").match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

/**
 * A Flesch-Kincaid estimate of the grade a text reads at. It is a formula,
 * not a placement: it says nothing about whether the ideas are right or
 * whether a particular student can read the text.
 */
export function estimateGradeLevel(text: string): number {
  const cleaned = text.replace(/[“”"()]/g, " ").trim();
  const sentences = cleaned
    .split(/[.!?]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const words = cleaned.split(/\s+/).filter((word) => /[a-z0-9]/i.test(word));
  if (words.length === 0 || sentences.length === 0) return 0;
  const count = words.reduce((sum, word) => sum + syllables(word), 0);
  const grade = 0.39 * (words.length / sentences.length) + 11.8 * (count / words.length) - 15.59;
  return Math.max(0, Math.round(grade * 10) / 10);
}

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9/.-]+/)
    .map((token) => token.replace(/[.-]+$/, ""))
    .filter(Boolean);
}

/** Does `text` contain `phrase` as whole words, in order? */
function mentions(text: string, phrase: string): boolean {
  const needle = tokens(phrase);
  if (needle.length === 0) return false;
  const haystack = tokens(text);
  return haystack.some((_, start) => needle.every((token, offset) => haystack[start + offset] === token));
}

function shorten(text: string, max = 60): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

function ambiguityIssues(question: PracticeQuestion): ItemIssue[] {
  const issues: ItemIssue[] = [];
  const prompt = question.prompt.trim();
  if (tokens(prompt).length < 3) {
    issues.push({
      kind: "ambiguity",
      note: "The question is so short that what the student should do may not be clear.",
      suggestion: "Say what the student should do and what the answer should look like.",
    });
  }
  if (/\b(not|never|no|none)\b[^.?!]*\b(not|never|no|none)\b/i.test(prompt)) {
    issues.push({
      kind: "ambiguity",
      note: "The question has two negatives, so it is hard to tell what is being asked.",
      suggestion: "Ask it positively, or keep one negative and say what the student should look for.",
    });
  }
  if ((prompt.match(/\?/g) ?? []).length >= 2 || /\band (explain|why|show|describe|justify)\b/i.test(prompt)) {
    issues.push({
      kind: "ambiguity",
      note: "The question asks for two things at once, so a student may do only one.",
      suggestion: "Ask for one thing, or say that both are needed.",
    });
  }
  if (/\b(etc\.|and so on|and more)\b/i.test(prompt)) {
    issues.push({
      kind: "ambiguity",
      note: "“etc.” leaves it open how much the student must give.",
      suggestion: "List what is needed, or say how many examples.",
    });
  }
  if (
    question.type === "short_answer" &&
    /\d/.test(prompt) &&
    !/\b(write|in simplest form|as a fraction|as a decimal|round)\b/i.test(prompt)
  ) {
    issues.push({
      kind: "ambiguity",
      note: "The question does not say what form the answer should take.",
      suggestion: "Say whether to write a fraction, a decimal, just the number, or a sentence.",
    });
  }
  return issues;
}

function giveawayIssues(question: PracticeQuestion): ItemIssue[] {
  const issues: ItemIssue[] = [];
  if (question.type === "multiple_choice") {
    const correct = (question.options[question.correctIndex] ?? "").trim();
    const wrong = question.options.filter((_, index) => index !== question.correctIndex).map((option) => option.trim());
    if (wrong.length > 0 && correct) {
      const longestWrong = Math.max(...wrong.map((option) => option.length));
      if (correct.length >= longestWrong * 1.6 && correct.length - longestWrong >= 12) {
        issues.push({
          kind: "giveaway",
          note: "The right option is much longer than the wrong ones, which is a clue to it.",
          suggestion: "Make the wrong options about as long and as specific as the right one.",
        });
      }
      if (/\d/.test(correct) && !wrong.some((option) => /\d/.test(option))) {
        issues.push({
          kind: "giveaway",
          note: "The right option is the only one with a number in it.",
          suggestion: "Give the wrong options the same kind of content as the right one.",
        });
      }
      if (/^[A-Z]/.test(correct) && !wrong.some((option) => /^[A-Z]/.test(option))) {
        issues.push({
          kind: "giveaway",
          note: "The right option is the only one that starts with a capital letter.",
          suggestion: "Start every option in the same way.",
        });
      }
      if (/[.!?]$/.test(correct) && !wrong.some((option) => /[.!?]$/.test(option))) {
        issues.push({
          kind: "giveaway",
          note: "The right option is the only one that ends with punctuation.",
          suggestion: "End every option in the same way, or none of them.",
        });
      }
    }
    if (correct && mentions(question.hint, correct)) {
      issues.push({
        kind: "giveaway",
        note: "The hint states the right option.",
        suggestion: "Rewrite the hint so that it points to the method, not the answer.",
      });
    }
    return issues;
  }
  if (question.acceptedAnswers.some((answer) => mentions(question.hint, answer))) {
    issues.push({
      kind: "giveaway",
      note: "The hint states an accepted answer.",
      suggestion: "Rewrite the hint so that it points to the method, not the answer.",
    });
  }
  return issues;
}

function weakDistractorIssues(question: PracticeQuestion): ItemIssue[] {
  if (question.type !== "multiple_choice") return [];
  const issues: ItemIssue[] = [];
  const options = question.options.map((option) => option.trim());
  const seen = new Set(options.map((option) => option.toLowerCase().replace(/\s+/g, " ")));
  if (seen.size < options.length) {
    issues.push({
      kind: "weak_distractor",
      note: "Two options are the same, so one of them cannot be a real choice.",
      suggestion: "Replace the repeated option with a wrong answer someone might really give.",
    });
  }
  const empty = options.findIndex((option) => option === "");
  if (empty !== -1) {
    issues.push({
      kind: "weak_distractor",
      note: `Option ${empty + 1} is empty.`,
      suggestion: "Write an option, or remove it.",
    });
  }
  const catchAll = options.findIndex(
    (option, index) =>
      index !== question.correctIndex &&
      /^(all|none|both) of the (above|these)\b|^both a and b\b/i.test(option),
  );
  if (catchAll !== -1) {
    issues.push({
      kind: "weak_distractor",
      note: `“${shorten(options[catchAll])}” can be ruled in or out without knowing the topic.`,
      suggestion: "Replace it with a wrong answer that fits the question.",
    });
  }
  const lengths = options.map((option) => option.length).sort((a, b) => a - b);
  const median = lengths[Math.floor(lengths.length / 2)] ?? 0;
  const tiny = options.findIndex(
    (option, index) => index !== question.correctIndex && option.length <= 2 && median >= 10,
  );
  if (tiny !== -1) {
    issues.push({
      kind: "weak_distractor",
      note: `“${shorten(options[tiny])}” is so much shorter than the other options that it is unlikely to be chosen.`,
      suggestion: "Replace it with a wrong answer someone might really give.",
    });
  }
  return issues;
}

const ACCURACY = /accura|correct|comput|calculat|solve|answer|result|name/i;
const REASONING = /understand|explain|own words|working|step|reason|justif|show|describe|think/i;

function mismatchIssues(question: PracticeQuestion, rubric: RubricCriterion[]): ItemIssue[] {
  if (rubric.length === 0) {
    return [
      {
        kind: "mismatch",
        note: "No rubric was given, so nothing says what this question is meant to show.",
        suggestion: "Add a criterion that names what a right answer here shows.",
      },
    ];
  }
  const rubricText = rubric.map((criterion) => `${criterion.criterion} ${criterion.lookFor}`).join(" ");
  const judgedByTeacher = question.type === "short_answer" && question.acceptedAnswers.length === 0;
  if (judgedByTeacher ? REASONING.test(rubricText) : ACCURACY.test(rubricText)) return [];
  return [
    judgedByTeacher
      ? {
          kind: "mismatch",
          note: "This answer is marked by the teacher, and the rubric has no criterion about explaining or showing working.",
          suggestion: "Add a criterion for what a complete answer shows.",
        }
      : {
          kind: "mismatch",
          note: "The rubric has no criterion about a right answer, so nothing says what this question is meant to show.",
          suggestion: "Add a criterion for accuracy, or name the skill this question checks.",
        },
  ];
}

/**
 * The fixed checks on one question. They run in the service on every
 * question, whichever provider is in use, so the clearest cases are always
 * caught; the model's own findings are added to them.
 */
export function findItemIssues(question: PracticeQuestion, rubric: RubricCriterion[], gradeLevel: number): ItemIssue[] {
  const issues = [
    ...ambiguityIssues(question),
    ...giveawayIssues(question),
    ...weakDistractorIssues(question),
    ...mismatchIssues(question, rubric),
  ];
  const text = [question.prompt, ...question.options].join(" ");
  const level = estimateGradeLevel(text);
  if (level > gradeLevel + 1) {
    issues.push({
      kind: "reading_level",
      note: `The wording reads at about grade ${level} by a formula, which is above grade ${gradeLevel}.`,
      suggestion: "Shorten the sentences and replace long words. The formula is an estimate, not a placement.",
    });
  }
  return issues;
}

/* --------------------------------------------------- the offline provider */

function demo(p: ItemCheckInput): ItemCheck {
  const gradeLevel = asNumber(p.gradeLevel, 5);
  const questions = (Array.isArray(p.questions) ? p.questions : [])
    .filter(isObject)
    .map((question, index) => readPracticeQuestion(question, `q${index + 1}`));
  const rubric = readRubric(p.rubric);

  const items: ItemCheckItem[] = questions.map((question) => {
    const issues = findItemIssues(question, rubric, gradeLevel);
    return {
      questionId: question.id,
      prompt: question.prompt,
      issues,
      verdict: issues.length > 0 ? "revise" : "ready",
    };
  });

  const flagged = items.filter((item) => item.issues.length > 0).length;
  const choices = questions.filter((question) => question.type === "multiple_choice" && question.options.length > 0);
  const answerFirst = choices.length >= 2 && choices.every((question) => question.correctIndex === 0);
  const overall = [
    flagged === 0
      ? `The offline checks found nothing to change in ${questions.length === 1 ? "the question" : `the ${questions.length} questions`}.`
      : `${flagged} of ${questions.length} question${questions.length === 1 ? "" : "s"} need a change before you publish.`,
    answerFirst
      ? "The right answer is the first option in every multiple-choice question, so a student can guess without reading."
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    items,
    overall,
    teacherNote:
      "The offline provider runs fixed checks for ambiguity, giveaways, weak wrong options, reading level and rubric cover. The reading level is a formula, not a placement, and none of the checks can tell whether the content is right.",
  };
}

export const itemCheck = defineFeature("item_check", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["items", "overall", "teacherNote"],
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["questionId", "prompt", "issues", "verdict"],
          properties: {
            questionId: { type: "string" },
            prompt: { type: "string" },
            issues: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["kind", "note", "suggestion"],
                properties: {
                  kind: { type: "string", enum: [...ITEM_ISSUE_KINDS] },
                  note: { type: "string" },
                  suggestion: { type: "string" },
                },
              },
            },
            verdict: { type: "string", enum: [...ITEM_VERDICTS] },
          },
        },
      },
      overall: { type: "string" },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Check a draft quiz before it is published, one question at a time. For each question, list what a student could trip over: ambiguity (two negatives, two things asked at once, a question that does not say what form the answer takes), a giveaway (the right option is longer, more specific or formatted differently from the wrong ones, or the hint states the answer), a weak wrong option (a duplicate, an empty option, “all of the above”, an option nobody would choose), a reading level above the grade, and a question the rubric does not cover. Give each issue a short note on what is wrong and a suggestion the teacher can act on. Use the kind values ambiguity, giveaway, weak_distractor, reading_level and mismatch, the questionId and prompt of the question as given, and the verdict ready when a question has no issue and revise when it has one. Do not rewrite the quiz, do not judge whether the content is right, and do not invent an issue to fill a list: a question with nothing wrong has an empty issues list. Write in English. In overall, say how many questions need a change. In teacherNote, say what the teacher should still check.",
  validate: isItemCheck,
  demo,
  sample: {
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
        type: "multiple_choice",
        prompt: "Which is not not a producer?",
        points: 1,
        options: ["A plant", "A fish", "A fungus", "All of the above"],
        correctIndex: 0,
        acceptedAnswers: [],
        hint: "The answer is a plant.",
        explanation: "Plants make their own food.",
      },
      {
        id: "q3",
        type: "short_answer",
        prompt: "What is 3/4 − 1/4?",
        points: 2,
        options: [],
        correctIndex: -1,
        acceptedAnswers: ["1/2", "2/4"],
        hint: "The denominators match, so subtract the numerators.",
        explanation: "3/4 − 1/4 = 2/4 = 1/2.",
      },
    ],
    rubric: [
      { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
      { id: "working", criterion: "Working shown", lookFor: "Shows each step, not only the result." },
      { id: "accuracy", criterion: "Accuracy", lookFor: "Computes or names correctly." },
    ],
  },
});
