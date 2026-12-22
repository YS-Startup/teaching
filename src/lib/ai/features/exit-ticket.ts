import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str, strArray, strings } from "./shared";

export interface ExitTicketInput {
  topic: string;
  subject: string;
  gradeLevel: number;
  /** What the lesson covered, in the teacher's words. May be empty. */
  notes: string;
}

export interface ExitTicketDraft {
  title: string;
  questions: { prompt: string; answer: string; lookFor: string }[];
  /** How to group the answers for the next lesson. */
  sortInto: string[];
  teacherNote: string;
}

export function isExitTicketDraft(value: unknown): value is ExitTicketDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "questions", "sortInto", "teacherNote"]) &&
    str(value.title) &&
    Array.isArray(value.questions) &&
    value.questions.every(
      (question) =>
        isObject(question) &&
        hasKeys(question, ["prompt", "answer", "lookFor"]) &&
        str(question.prompt) &&
        str(question.answer) &&
        str(question.lookFor),
    ) &&
    strArray(value.sortInto) &&
    str(value.teacherNote)
  );
}

interface BankQuestion {
  prompt: string;
  answer: string;
  lookFor: string;
}

const BANKS: { match: RegExp; questions: BankQuestion[] }[] = [
  {
    match: /fraction|denominator|numerator/,
    questions: [
      {
        prompt: "Add 1/3 + 1/6. Show your working.",
        answer: "1/2",
        lookFor: "Rewrites 1/3 as 2/6 before adding.",
      },
      {
        prompt: "Is 2/4 the same amount as 1/2? Explain in one sentence.",
        answer: "Yes. Both are the same amount.",
        lookFor: "Says the parts are the same size, not only that the numbers look different.",
      },
    ],
  },
  {
    match: /ecosystem|food chain|habitat|producer|consumer/,
    questions: [
      {
        prompt: "Name one producer and one consumer in a pond habitat.",
        answer: "A plant (producer) and a fish or an insect (consumer).",
        lookFor: "Names something that makes its own food and something that eats others.",
      },
      {
        prompt: "What would happen to the consumers if the producers disappeared? Say why.",
        answer: "They would have less food and their numbers would fall.",
        lookFor: "Links the change to where the energy comes from.",
      },
    ],
  },
  {
    match: /main idea|reading|comprehension|non-?fiction/,
    questions: [
      {
        prompt: "Write the main idea of today's text in one sentence.",
        answer: "A sentence that covers what the whole text is about, not one detail.",
        lookFor: "The sentence covers the whole text rather than one fact.",
      },
      {
        prompt: "Which detail in the text best supports that main idea?",
        answer: "Any detail the student can justify.",
        lookFor: "The student says why the detail supports the idea.",
      },
    ],
  },
  {
    match: /linear equation|equation|solve for x/,
    questions: [
      {
        prompt: "Solve 2x + 3 = 11. Show each step.",
        answer: "x = 4",
        lookFor: "Subtracts 3 first, then divides by 2.",
      },
      {
        prompt: "Check your answer by putting it back into the equation.",
        answer: "2(4) + 3 = 11, so it is right.",
        lookFor: "Substitutes the value and compares both sides.",
      },
    ],
  },
];

function generalQuestions(topic: string): BankQuestion[] {
  return [
    {
      prompt: `In one sentence, explain ${topic} in your own words.`,
      answer: "A sentence that says what the idea is and what it does.",
      lookFor: "The student says what it is, not only what it is called.",
    },
    {
      prompt: `What is one thing about ${topic} you can do now that you could not do before this lesson?`,
      answer: "Any honest example.",
      lookFor: "The student names a specific skill or idea.",
    },
    {
      prompt: `What is one question you still have about ${topic}?`,
      answer: "Any question about the topic.",
      lookFor: "A question about the topic rather than about the lesson routine.",
    },
  ];
}

const SORT_INTO = [
  "Got it: ready to move on.",
  "Nearly there: one more example together.",
  "Needs another look: reteach in a small group.",
];

function demo(p: ExitTicketInput): ExitTicketDraft {
  const topic = asString(p.topic, "the topic").trim() || "the topic";
  const bank = BANKS.find((entry) => entry.match.test(topic.toLowerCase()));
  const questions = bank ? bank.questions : generalQuestions(topic);
  const notes = asString(p.notes).trim();
  const teacherNote = [
    "Check the answers before you use this.",
    bank
      ? "The offline provider took these questions from its bank for this topic."
      : "The offline provider has no bank for this topic, so the questions are general.",
    notes ? "It cannot use the notes you typed; the Claude provider writes questions for the exact lesson." : "",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    title: `Exit ticket: ${topic}`,
    questions,
    sortInto: SORT_INTO,
    teacherNote,
  };
}

export const exitTicket = defineFeature("exit_ticket", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "questions", "sortInto", "teacherNote"],
    properties: {
      title: { type: "string" },
      questions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["prompt", "answer", "lookFor"],
          properties: {
            prompt: { type: "string" },
            answer: { type: "string" },
            lookFor: { type: "string" },
          },
        },
      },
      sortInto: strings,
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Draft a short exit ticket for the end of a lesson: two or three quick questions that check whether students understood the topic, with the answer to each and what to look for in a student's answer. Each question should take a few minutes, need no notes where that is possible, and check understanding rather than recall of a definition. In sortInto, say how to group the answers for the next lesson. In teacherNote, say what the teacher should check before using it.",
  validate: isExitTicketDraft,
  demo,
  sample: {
    topic: "adding fractions with unlike denominators",
    subject: "Math",
    gradeLevel: 5,
    notes: "Worked on common denominators in pairs.",
  },
});
