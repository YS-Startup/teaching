import type { SpaceGuardrails } from "@/lib/types";
import { defineFeature } from "./define";
import { asCount, asString, hasKeys, isObject, str } from "./shared";

/**
 * A short message a teacher can send into a live study-partner session that
 * moves the student's thinking forward without giving the answer. The
 * transcript is sent as stored: the service adds nothing to it.
 */
export interface TeacherReplyInput {
  topic: string;
  /** The step of the hint ladder the session is on. */
  hintStep: number;
  guardrails: SpaceGuardrails;
  /** The last turns of the session, as stored. */
  turns: { role: "student" | "tutor" | "teacher"; text: string }[];
}

export interface TeacherReplyDraft {
  message: string;
  /** Why this message, in one or two sentences, for the teacher. */
  why: string;
}

export function isTeacherReplyDraft(value: unknown): value is TeacherReplyDraft {
  return isObject(value) && hasKeys(value, ["message", "why"]) && str(value.message) && str(value.why);
}

interface Turn {
  role: string;
  text: string;
}

function readTurns(value: unknown): Turn[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isObject).map((row) => ({
    role: asString(row.role).trim(),
    text: asString(row.text).trim().slice(0, 600),
  }));
}

/** One question that hands the next step back to the student. */
const NUDGES: { match: RegExp; question: string }[] = [
  {
    match: /fraction|denominator|numerator/,
    question: "What denominator would make these fractions easy to add?",
  },
  {
    match: /ecosystem|food chain|habitat|producer|consumer/,
    question: "Where does the energy in this food chain come from first?",
  },
  {
    match: /main idea|reading|comprehension|non-?fiction/,
    question: "What is the text mostly about, in ten words or fewer?",
  },
  {
    match: /linear equation|equation|solve for x/,
    question: "Which operation would you undo first?",
  },
  {
    match: /multi-?digit multiplication|multiplication|times tables/,
    question: "How could you split the number into tens and ones?",
  },
];

const ASKS_FOR_ANSWER = /\b(answer|solve it|just tell me|tell me what|do it for me)\b/i;

function demo(p: TeacherReplyInput): TeacherReplyDraft {
  const topic = asString(p.topic, "the topic").trim() || "the topic";
  const step = Math.min(3, asCount(p.hintStep));
  const raw: Record<string, unknown> = isObject(p.guardrails) ? p.guardrails : {};
  const turns = readTurns(p.turns);
  const lastStudent = [...turns].reverse().find((turn) => turn.role === "student");
  const askedForAnswer = Boolean(lastStudent && ASKS_FOR_ANSWER.test(lastStudent.text));

  const nudge = NUDGES.find((entry) => entry.match.test(topic.toLowerCase()))?.question
    ?? `What is one thing you already know about ${topic} that could help here?`;

  let message: string;
  let why: string;
  if (!lastStudent) {
    message = `Before we start: ${nudge}`;
    why = "The student has not written anything yet, so the message opens the conversation with a question.";
  } else if (askedForAnswer) {
    message = `I will not give you the answer, but I can help you get there. ${nudge}`;
    why = "The student asked for the answer, so the message holds the line and hands the thinking back.";
  } else {
    const lead = [
      "Before any hints:",
      "Try that hint once more.",
      "Say the next step in your own words.",
      "Explain how you know your result is right.",
    ][step];
    message = `${lead} ${nudge}`;
    why = `The session is at step ${step} of the hint ladder${
      raw.noDirectAnswers === false ? "" : " and the space does not allow direct answers"
    }, so the message asks for the student's own next step.`;
  }

  return { message, why };
}

export const teacherReply = defineFeature("teacher_reply", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["message", "why"],
    properties: { message: { type: "string" }, why: { type: "string" } },
  },
  instruction:
    "Draft one short message that a teacher can send into this live study-partner session, so that the student takes the next step. Write it in the student's own words, in two or three sentences, and end with one question. Do not state the final answer, do not work the problem, and do not repeat personal details from the transcript. Stay inside the space's guardrails. In why, say in one or two sentences why this message fits this moment.",
  validate: isTeacherReplyDraft,
  demo,
  sample: {
    topic: "adding fractions with unlike denominators",
    hintStep: 1,
    guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 3 },
    turns: [
      { role: "student", text: "Just give me the answer to 2/3 + 1/4" },
      { role: "tutor", text: "Before any hints: what have you tried so far with this problem?" },
      { role: "student", text: "I don't know, maybe 3/7?" },
      { role: "tutor", text: "Hint: Find the least common denominator of 3 and 4. What do you get when you try that?" },
    ],
  },
});
