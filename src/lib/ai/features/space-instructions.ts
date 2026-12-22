import type { SpaceGuardrails } from "@/lib/types";
import { defineFeature } from "./define";
import { asNumber, asString, hasKeys, isObject, str } from "./shared";

/**
 * The instructions a space gives the study partner: how to coach this topic,
 * what language to use, and what not to do. The teacher reads the draft,
 * edits it and saves the space.
 */
export interface SpaceInstructionsInput {
  title: string;
  topic: string;
  subject: string;
  gradeLevel: number;
  guardrails: SpaceGuardrails;
  /** The instructions the teacher has written so far. May be empty. */
  instructions: string;
}

export interface SpaceInstructionsDraft {
  instructions: string;
  /** Why the instructions are worded this way. */
  rationale: string;
  teacherNote: string;
}

export function isSpaceInstructionsDraft(value: unknown): value is SpaceInstructionsDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["instructions", "rationale", "teacherNote"]) &&
    str(value.instructions) &&
    str(value.rationale) &&
    str(value.teacherNote)
  );
}

/** One coaching line per topic the offline provider knows. */
const COACHING_LINES: { match: RegExp; line: string }[] = [
  {
    match: /fraction|denominator|numerator/,
    line: "Ask the student to find a common denominator before adding, and to say how many of each part they have.",
  },
  {
    match: /ecosystem|food chain|habitat|producer|consumer/,
    line: "Use one food chain the class has already met, and ask where the energy comes from at each level.",
  },
  {
    match: /main idea|reading|comprehension|non-?fiction/,
    line: "Ask the student to say what the text is mostly about in ten words or fewer before giving any hint.",
  },
  {
    match: /linear equation|equation|solve for x/,
    line: "Ask which operation is farthest from x and what undoing it would do.",
  },
  {
    match: /multi-?digit multiplication|multiplication|times tables/,
    line: "Ask the student to split the number into tens and ones before multiplying.",
  },
];

const LADDER: Record<1 | 2 | 3, string> = {
  1: "Stop at questions: give no hints and no worked steps.",
  2: "Give one hint at a time, and no worked steps.",
  3: "Move up the ladder one step at a time: a question, then a hint, then one worked step.",
};

function readGuardrails(value: unknown): SpaceGuardrails {
  const raw: Record<string, unknown> = isObject(value) ? value : {};
  const step = raw.maxHintLevel;
  return {
    noDirectAnswers: raw.noDirectAnswers !== false,
    workedExampleAfterAttempt: raw.workedExampleAfterAttempt === true,
    maxHintLevel: step === 1 || step === 2 ? step : 3,
  };
}

function demo(p: SpaceInstructionsInput): SpaceInstructionsDraft {
  const topic = asString(p.topic, "the topic").trim() || "the topic";
  const subject = asString(p.subject, "the subject").trim() || "the subject";
  const grade = asNumber(p.gradeLevel, 5);
  const guardrails = readGuardrails(p.guardrails);
  const own = asString(p.instructions).trim();
  const known = COACHING_LINES.find((entry) => entry.match.test(topic.toLowerCase()));

  const lines = [
    `Coach ${topic} one step at a time. Ask what the student has tried before giving any help.`,
    known
      ? known.line
      : `Keep the conversation on ${topic}. If the student goes off topic, ask them to come back to the work.`,
    `Use plain ${subject} words that a grade ${grade} student reads easily, and keep replies to two or three sentences.`,
    guardrails.noDirectAnswers
      ? "Do not state the final answer before the student has made a genuine attempt."
      : "State the final answer only after the student has made a genuine attempt.",
    guardrails.workedExampleAfterAttempt
      ? "After a genuine attempt, a full worked solution may be shown at the last step."
      : "Never show a full worked solution.",
    LADDER[guardrails.maxHintLevel],
    "If the student asks about anything outside this topic, do not answer it. Say to ask the teacher.",
    "End each reply with one question that keeps the student thinking.",
  ];
  if (own) lines.push(`The teacher also asked: ${own}`);

  const limits = [
    guardrails.noDirectAnswers ? "no answer before an attempt" : "an answer only after an attempt",
    guardrails.workedExampleAfterAttempt ? "a worked solution at the last step" : "no full worked solution",
    `up to hint step ${guardrails.maxHintLevel}`,
  ];
  const rationale = `These instructions keep the study partner on ${topic}, at a grade ${grade} reading level, and inside the guardrails you set: ${limits.join(", ")}.`;

  const teacherNote = [
    "Read the wording before you save it: the study partner follows these instructions in every session of this space.",
    known
      ? "The offline provider took the coaching line from its bank for this topic."
      : "The offline provider has no coaching line for this topic, so that line is general; write your own for the exact skill.",
    own ? "What you had already written is kept at the end." : "",
  ]
    .filter(Boolean)
    .join(" ");

  return { instructions: lines.join("\n"), rationale, teacherNote };
}

export const spaceInstructions = defineFeature("space_instructions", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["instructions", "rationale", "teacherNote"],
    properties: {
      instructions: { type: "string" },
      rationale: { type: "string" },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Write the instructions a study-partner space gives the study partner: how to coach this topic, what language to use, and what not to do. The instructions must stay inside the space's guardrails and must not weaken them. Keep what the teacher has already written and add to it. In rationale, say in one or two sentences why the instructions are worded this way. In teacherNote, say what the teacher should check before saving. Do not mention any student.",
  validate: isSpaceInstructionsDraft,
  demo,
  sample: {
    title: "Fractions: adding with unlike denominators",
    topic: "adding fractions with unlike denominators",
    subject: "Math",
    gradeLevel: 5,
    guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 2 },
    instructions: "Use the pizza example if they need a picture.",
  },
});
