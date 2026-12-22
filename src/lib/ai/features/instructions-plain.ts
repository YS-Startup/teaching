import { defineFeature } from "./define";
import { asCount, asNumber, asString, asStringArray, hasKeys, isObject, str, strArray, strings } from "./shared";

export interface InstructionsPlainInput {
  title: string;
  /** The assignment's own description, in the teacher's words. May be empty. */
  description: string;
  /** The prompts of the assignment's questions, at most twelve. */
  prompts: string[];
  /** How many questions the assignment has, which may be more than the prompts sent. */
  questionCount: number;
  gradeLevel: number;
}

export interface InstructionsPlainDraft {
  /** Short numbered steps a student can follow. */
  steps: string[];
  /** One line for a family: what the work is, and a place for the due date. */
  familyNote: string;
  teacherNote: string;
}

/** Where the due date goes. The service fills it in; it is never sent to the provider. */
export const DUE_DATE_PLACEHOLDER = "[due date]";

export function isInstructionsPlainDraft(value: unknown): value is InstructionsPlainDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["steps", "familyNote", "teacherNote"]) &&
    strArray(value.steps) &&
    str(value.familyNote) &&
    str(value.teacherNote)
  );
}

function shorten(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

function demo(p: InstructionsPlainInput): InstructionsPlainDraft {
  const title = asString(p.title, "this work").trim() || "this work";
  const description = asString(p.description).trim();
  const prompts = asStringArray(p.prompts)
    .map((prompt) => prompt.trim())
    .filter(Boolean);
  const gradeLevel = asNumber(p.gradeLevel, 5);
  const count = asCount(p.questionCount) || prompts.length;

  const steps: string[] = [];
  for (const sentence of description.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean)) {
    if (steps.length >= 5) break;
    steps.push(sentence);
  }
  if (steps.length === 0) steps.push("Read every question before you start.");
  if (count > 0) {
    steps.push(
      `Answer all ${count === 1 ? "the question" : `${count} questions`}.${prompts[0] ? ` The first is: “${shorten(prompts[0], 120)}”` : ""}`,
    );
  } else {
    steps.push("Do what the instructions ask.");
  }
  steps.push("Check your work before you turn it in.");

  const familyNote =
    count > 0
      ? `This work is about ${title.toLowerCase()}. It has ${count === 1 ? "one question" : `${count} questions`}. It is due on ${DUE_DATE_PLACEHOLDER}.`
      : `This work is about ${title.toLowerCase()}. It is due on ${DUE_DATE_PLACEHOLDER}.`;

  const teacherNote = [
    "The offline provider put your own description and questions in order; it did not rewrite them.",
    "It was not given the due date. The page fills it in.",
    `The steps are written for a grade ${gradeLevel} reader; read them as one of your students would.`,
  ].join(" ");

  return { steps, familyNote, teacherNote };
}

export const instructionsPlain = defineFeature("instructions_plain", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["steps", "familyNote", "teacherNote"],
    properties: {
      steps: strings,
      familyNote: { type: "string" },
      teacherNote: { type: "string" },
    },
  },
  instruction: `Rewrite an assignment's instructions as short numbered steps a student can follow: one action in each step, in the order the work is done, in plain words a student in this grade can read. Use only what the title, the description and the questions say; do not add a requirement, a material or a rule that is not there, and do not leave out a step the description asks for. Then write one line for a family, saying what the work is about and how many questions it has, and ending with exactly "It is due on ${DUE_DATE_PLACEHOLDER}." because the due date is not given here. Write in English, the language of the assignment. Mention no student, no score and no class result. In teacherNote, say what the teacher should check before copying the steps into the assignment.`,
  validate: isInstructionsPlainDraft,
  demo,
  sample: {
    title: "Adding fractions with unlike denominators",
    description: "Find a common denominator, then add. Show each step.",
    prompts: [
      "What is 1/2 + 1/4?",
      "What is 1/3 + 1/6?",
      "What is 3/4 − 1/4? Write your answer as a fraction.",
      "A recipe needs 2/3 cup of flour. How much is needed for a double batch? Write your answer as a fraction.",
    ],
    questionCount: 4,
    gradeLevel: 5,
  },
});
