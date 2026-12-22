import { defineFeature } from "./define";
import { asCount, asString, hasKeys, isObject, str, strArray, strings, times } from "./shared";

export interface SessionSummaryInput {
  studentFirstName: string;
  topic: string;
  gradeLevel: number;
  durationMinutes: number;
  metrics: {
    studentMessages: number;
    /** Reference problems the student answered correctly. */
    solved: number;
    /** Student messages that said they were stuck or did not know. */
    stuck: number;
    offloadAttempts: number;
    helpRequested: boolean;
    solutionsShown: number;
    highestHintLevel: number;
  };
  /** The conversation as stored: personal details already redacted. */
  transcript: { role: "student" | "tutor" | "teacher"; text: string }[];
}

/** A summary of one study-partner session, for the student's teacher. */
export interface SessionSummary {
  overview: string;
  strengths: string[];
  struggles: string[];
  aiUse: string;
  nextStep: string;
}

export function isSessionSummary(value: unknown): value is SessionSummary {
  return (
    isObject(value) &&
    hasKeys(value, ["overview", "strengths", "struggles", "aiUse", "nextStep"]) &&
    str(value.overview) &&
    strArray(value.strengths) &&
    strArray(value.struggles) &&
    str(value.aiUse) &&
    str(value.nextStep)
  );
}

function demo(p: SessionSummaryInput): SessionSummary {
  const name = asString(p.studentFirstName, "The student");
  const topic = asString(p.topic, "the topic");
  const minutes = asCount(p.durationMinutes);
  const m = p.metrics ?? ({} as SessionSummaryInput["metrics"]);
  const messages = asCount(m.studentMessages);
  const solved = asCount(m.solved);
  const stuck = asCount(m.stuck);
  const offloads = asCount(m.offloadAttempts);
  const solutions = asCount(m.solutionsShown);
  const highest = asCount(m.highestHintLevel);

  const strengths: string[] = [];
  if (solved > 0) strengths.push(`Worked out ${times(solved, "problem")} correctly after hints.`);
  if (highest >= 2) strengths.push(`Reached step ${Math.min(highest, 3)} of the hint ladder.`);
  if (strengths.length === 0 && messages > 1) strengths.push("Kept going after the first prompt.");

  const struggles: string[] = [];
  if (stuck > 0) struggles.push(`Said they were stuck or did not know ${times(stuck, "time")}.`);
  if (solutions > 0) struggles.push(`Was shown a full worked solution ${times(solutions, "time")}.`);

  const aiUse =
    offloads === 0
      ? "Tried an answer or asked about the work before each hint. Did not ask for the answer."
      : `Asked for the answer ${times(offloads, "time")}. The study partner asked for an attempt instead.`;

  const nextStep = m.helpRequested
    ? `${name} asked for the teacher. Check in, then ask ${name} to explain the last step in their own words.`
    : `Ask ${name} to explain the last problem in their own words.`;

  return {
    overview: `${name} worked on ${topic} for ${times(minutes, "minute")} and sent ${times(messages, "message")}.`,
    strengths,
    struggles,
    aiUse,
    nextStep,
  };
}

export const sessionSummary = defineFeature("session_summary", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["overview", "strengths", "struggles", "aiUse", "nextStep"],
    properties: {
      overview: { type: "string" },
      strengths: strings,
      struggles: strings,
      aiUse: { type: "string" },
      nextStep: { type: "string" },
    },
  },
  instruction:
    "Summarise one study-partner session for the student's teacher. The transcript is the record: do not infer anything it does not show. Say what the student did, where they got stuck, and how they used the AI (tried first, or asked for the answer). End with one concrete next step for the teacher. Do not repeat personal details from the transcript.",
  validate: isSessionSummary,
  demo,
  sample: {
    studentFirstName: "Maya",
    topic: "adding fractions with unlike denominators",
    gradeLevel: 5,
    durationMinutes: 14,
    metrics: {
      studentMessages: 3,
      solved: 1,
      stuck: 0,
      offloadAttempts: 1,
      helpRequested: false,
      solutionsShown: 1,
      highestHintLevel: 2,
    },
    transcript: [
      { role: "student", text: "What is 1/2 + 1/4?" },
      { role: "tutor", text: "Before any hints: what have you tried?" },
      { role: "student", text: "2/4 + 1/4 = 3/4" },
    ],
  },
});
