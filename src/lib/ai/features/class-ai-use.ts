import type { SpaceGuardrails } from "@/lib/types";
import { defineFeature } from "./define";
import { asCount, asString, hasKeys, isObject, str, strArray, strings, times } from "./shared";

/**
 * How a class used the study partner over a period, per space, and what a
 * teacher might adjust. Everything sent is a count worked out by the service;
 * no student is named and no transcript is sent.
 */
export interface ClassSpaceUsage {
  title: string;
  topic: string;
  guardrails: SpaceGuardrails;
  sessions: number;
  minutes: number;
  /** Distinct students who started a session. */
  students: number;
  messages: number;
  /** Times a student asked for the answer instead of trying. */
  answerRequests: number;
  /** Times a full worked solution was shown. */
  solutionsShown: number;
  /** Sessions in which the student asked for the teacher. */
  helpRequests: number;
  /** The highest step of the hint ladder any session reached. */
  highestHintStep: number;
}

export interface ClassAiUseInput {
  className: string;
  subject: string;
  gradeLevel: number;
  /** The period the counts cover, in days. */
  days: number;
  spaces: ClassSpaceUsage[];
}

export interface ClassAiUseDraft {
  overview: string;
  patterns: { pattern: string; detail: string }[];
  suggestions: string[];
  teacherNote: string;
}

export function isClassAiUseDraft(value: unknown): value is ClassAiUseDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["overview", "patterns", "suggestions", "teacherNote"]) &&
    str(value.overview) &&
    Array.isArray(value.patterns) &&
    value.patterns.every(
      (entry) =>
        isObject(entry) && hasKeys(entry, ["pattern", "detail"]) && str(entry.pattern) && str(entry.detail),
    ) &&
    strArray(value.suggestions) &&
    str(value.teacherNote)
  );
}

function readGuardrails(value: unknown): SpaceGuardrails {
  const raw: Record<string, unknown> = isObject(value) ? value : {};
  const step = raw.maxHintLevel;
  return {
    noDirectAnswers: raw.noDirectAnswers !== false,
    workedExampleAfterAttempt: raw.workedExampleAfterAttempt === true,
    maxHintLevel: step === 1 || step === 2 ? step : 3,
  };
}

function readSpaces(value: unknown): ClassSpaceUsage[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isObject).map((row) => ({
    title: asString(row.title).trim().slice(0, 160) || "Untitled space",
    topic: asString(row.topic).trim().slice(0, 200),
    guardrails: readGuardrails(row.guardrails),
    sessions: asCount(row.sessions),
    minutes: asCount(row.minutes),
    students: asCount(row.students),
    messages: asCount(row.messages),
    answerRequests: asCount(row.answerRequests),
    solutionsShown: asCount(row.solutionsShown),
    helpRequests: asCount(row.helpRequests),
    highestHintStep: Math.min(3, asCount(row.highestHintStep)),
  }));
}

function demo(p: ClassAiUseInput): ClassAiUseDraft {
  const className = asString(p.className, "the class").trim() || "the class";
  const days = Math.max(1, asCount(p.days) || 30);
  const spaces = readSpaces(p.spaces);

  const sessions = spaces.reduce((sum, space) => sum + space.sessions, 0);
  const minutes = spaces.reduce((sum, space) => sum + space.minutes, 0);
  const used = spaces.filter((space) => space.sessions > 0);

  const overview =
    spaces.length === 0
      ? `${className} has no study-partner spaces yet.`
      : sessions === 0
        ? `No study-partner sessions in ${className} in the last ${days} days, across ${times(spaces.length, "space")}.`
        : `${className} used the study partner for ${times(minutes, "minute")} in ${times(sessions, "session")} over the last ${days} days, in ${used.length} of ${times(spaces.length, "space")}.`;

  const patterns: ClassAiUseDraft["patterns"] = [];
  const suggestions: string[] = [];

  for (const space of spaces) {
    const name = `"${space.title}"`;
    if (space.sessions === 0) {
      patterns.push({
        pattern: "Not used",
        detail: `${name} had no sessions in the last ${days} days.`,
      });
      suggestions.push(
        `Find out why ${name} was not used: whether it is open, whether students know about it, or whether the class has moved on.`,
      );
      continue;
    }

    const average = Math.max(1, Math.round(space.minutes / space.sessions));
    patterns.push({
      pattern: "How sessions went",
      detail: `${name}: ${times(space.sessions, "session")} by ${times(space.students, "student")}, about ${times(average, "minute")} each, with ${times(space.messages, "message")}.`,
    });

    if (space.answerRequests > 0) {
      patterns.push({
        pattern: "Asked for the answer",
        detail: `${name}: students asked for the answer ${times(space.answerRequests, "time")}. The study partner asked for an attempt instead.`,
      });
      if (space.guardrails.noDirectAnswers) {
        suggestions.push(
          `In ${name}, say in the instructions that the student shows an attempt before the first hint.`,
        );
      }
    }

    if (space.solutionsShown > 0) {
      patterns.push({
        pattern: "Full solutions shown",
        detail: `${name}: a full solution was shown ${times(space.solutionsShown, "time")}. ${
          space.guardrails.workedExampleAfterAttempt
            ? "The space allows that only at the last step, after an attempt."
            : "The space is set never to show one, so look at those sessions."
        }`,
      });
      if (!space.guardrails.workedExampleAfterAttempt) {
        suggestions.push(`Look at the sessions in ${name} that showed a full solution, since the space is set not to.`);
      }
    }

    if (space.helpRequests > 0) {
      patterns.push({
        pattern: "Asked for the teacher",
        detail: `${name}: ${times(space.helpRequests, "session")} asked for the teacher to join.`,
      });
    }

    const allowed = space.guardrails.maxHintLevel;
    patterns.push({
      pattern: "How far sessions got",
      detail: `${name}: the furthest any session got was step ${space.highestHintStep} of the ${allowed} the space allows.`,
    });
    if (space.highestHintStep < allowed) {
      suggestions.push(
        `In ${name}, sessions stopped at step ${space.highestHintStep} while the space allows step ${allowed}. Check whether the instructions stop the study partner earlier than you meant.`,
      );
    }
  }

  if (suggestions.length === 0) {
    suggestions.push("These counts suggest no change. Read a session or two before changing a space.");
  }

  const teacherNote = [
    "These are counts: they show what happened, not why. Check a pattern against what you saw in class before changing a space.",
    "The offline provider described the counts by rule; a model can suggest adjustments for your exact topic.",
  ].join(" ");

  return {
    overview,
    patterns: patterns.slice(0, 12),
    suggestions: suggestions.slice(0, 6),
    teacherNote,
  };
}

export const classAiUse = defineFeature("class_ai_use", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["overview", "patterns", "suggestions", "teacherNote"],
    properties: {
      overview: { type: "string" },
      patterns: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["pattern", "detail"],
          properties: { pattern: { type: "string" }, detail: { type: "string" } },
        },
      },
      suggestions: strings,
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Describe how this class used the study partner over the period, from the counts per space, and suggest adjustments to a space. Say only what the counts show. Do not state a cause, do not label or compare students, and do not name anyone. A suggestion must name the space and the change to the space's instructions or guardrails, not a change to a student. In teacherNote, remind the teacher that counts show what happened and not why.",
  validate: isClassAiUseDraft,
  demo,
  sample: {
    className: "Grade 5 Math",
    subject: "Math",
    gradeLevel: 5,
    days: 30,
    spaces: [
      {
        title: "Fractions: adding with unlike denominators",
        topic: "adding fractions with unlike denominators",
        guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 3 },
        sessions: 4,
        minutes: 51,
        students: 4,
        messages: 20,
        answerRequests: 6,
        solutionsShown: 1,
        helpRequests: 1,
        highestHintStep: 2,
      },
      {
        title: "Multiplication review",
        topic: "multi-digit multiplication",
        guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 2 },
        sessions: 0,
        minutes: 0,
        students: 0,
        messages: 0,
        answerRequests: 0,
        solutionsShown: 0,
        helpRequests: 0,
        highestHintStep: 0,
      },
    ],
  },
});
