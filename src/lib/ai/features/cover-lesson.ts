import type { SpaceGuardrails } from "@/lib/types";
import { formatDate } from "@/lib/domain/dates";
import { defineFeature } from "./define";
import { asCount, asNumber, asString, hasKeys, isObject, str, strArray, strings, times } from "./shared";

/**
 * A 45-minute lesson a substitute can run, built from the work still due and
 * the study-partner spaces of a class. It carries nothing about a student:
 * no name, risk level, attendance, behaviour or grade.
 */
export interface CoverLessonInput {
  className: string;
  subject: string;
  gradeLevel: number;
  /** The period the class meets, when the school records one. May be empty. */
  period: string;
  /** How many students are on the roster. */
  rosterSize: number;
  workDue: { title: string; dueDate: string; description: string }[];
  spaces: {
    title: string;
    topic: string;
    instructions: string;
    guardrails: SpaceGuardrails;
    timeLimitMinutes: number;
  }[];
}

export interface CoverLessonDraft {
  title: string;
  objective: string;
  timeline: { minutes: number; title: string; whatToDo: string }[];
  whatToCollect: string[];
  ifStudentsAreStuck: string;
  teacherNote: string;
}

export function isCoverLessonDraft(value: unknown): value is CoverLessonDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "objective", "timeline", "whatToCollect", "ifStudentsAreStuck", "teacherNote"]) &&
    str(value.title) &&
    str(value.objective) &&
    Array.isArray(value.timeline) &&
    value.timeline.every(
      (step) =>
        isObject(step) &&
        hasKeys(step, ["minutes", "title", "whatToDo"]) &&
        typeof step.minutes === "number" &&
        Number.isFinite(step.minutes) &&
        str(step.title) &&
        str(step.whatToDo),
    ) &&
    strArray(value.whatToCollect) &&
    str(value.ifStudentsAreStuck) &&
    str(value.teacherNote)
  );
}

const LESSON_MINUTES = 45;
const OPENING_MINUTES = 5;
const CLOSING_MINUTES = 5;

function readGuardrails(value: unknown): SpaceGuardrails {
  const raw: Record<string, unknown> = isObject(value) ? value : {};
  const step = raw.maxHintLevel;
  return {
    noDirectAnswers: raw.noDirectAnswers !== false,
    workedExampleAfterAttempt: raw.workedExampleAfterAttempt === true,
    maxHintLevel: step === 1 || step === 2 ? step : 3,
  };
}

/** A due date a family or a substitute can read, or the text as it was given. */
function dueLabel(value: unknown): string {
  const iso = asString(value).trim();
  if (!iso) return "";
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? formatDate(iso, "en") : iso.slice(0, 40);
}

function readWork(value: unknown): CoverLessonInput["workDue"] {
  if (!Array.isArray(value)) return [];
  return value.filter(isObject).map((row) => ({
    title: asString(row.title).trim().slice(0, 160),
    dueDate: asString(row.dueDate).trim().slice(0, 40),
    description: asString(row.description).trim().slice(0, 400),
  }));
}

function readSpaces(value: unknown): CoverLessonInput["spaces"] {
  if (!Array.isArray(value)) return [];
  return value.filter(isObject).map((row) => ({
    title: asString(row.title).trim().slice(0, 160),
    topic: asString(row.topic).trim().slice(0, 200),
    instructions: asString(row.instructions).trim().slice(0, 600),
    guardrails: readGuardrails(row.guardrails),
    timeLimitMinutes: asCount(row.timeLimitMinutes),
  }));
}

function demo(p: CoverLessonInput): CoverLessonDraft {
  const className = asString(p.className, "the class").trim() || "the class";
  const subject = asString(p.subject, "the subject").trim() || "the subject";
  const grade = asNumber(p.gradeLevel, 5);
  const period = asString(p.period).trim();
  const roster = asCount(p.rosterSize);
  const work = readWork(p.workDue).filter((item) => item.title);
  const spaces = readSpaces(p.spaces).filter((space) => space.title);

  const firstWork = work[0];
  const firstSpace = spaces[0];
  const workDue = (item: CoverLessonInput["workDue"][number]): string => {
    const label = dueLabel(item.dueDate);
    return label ? `"${item.title}" (due ${label})` : `"${item.title}"`;
  };
  const topics = spaces.map((space) => space.topic).filter(Boolean);

  const objective = firstWork && firstSpace
    ? `Students make progress on ${firstWork.title}, and can say what ${firstSpace.topic} means in their own words.`
    : firstWork
      ? `Students make progress on ${firstWork.title} and can explain the step they are on.`
      : firstSpace
        ? `Students can say what ${firstSpace.topic} means in their own words after working in the study-partner space.`
        : `Students review recent ${subject} work and can name the step they find hardest.`;

  const timeline: CoverLessonDraft["timeline"] = [
    {
      minutes: OPENING_MINUTES,
      title: "Start and the plan",
      whatToDo: `Write the objective on the board: ${objective} Take the roll, then read the plan aloud so that everyone knows what they are doing and what to hand in.`,
    },
  ];
  const middle = LESSON_MINUTES - OPENING_MINUTES - CLOSING_MINUTES;

  if (firstWork) {
    const rest = work.slice(1, 3).map(workDue);
    const minutes = firstSpace ? 15 : middle;
    timeline.push({
      minutes,
      title: `Work still due: ${firstWork.title}`,
      whatToDo: [
        `Students who still have ${workDue(firstWork)} start with it.`,
        rest.length > 0 ? `Anyone who has finished moves on to ${rest.join(" and ")}.` : "",
        firstWork.description ? `The task: ${firstWork.description}` : "",
        "Walk the room and check that each student has written something down.",
      ]
        .filter(Boolean)
        .join(" "),
    });
  }

  if (firstSpace) {
    const guardrails = firstSpace.guardrails;
    const rules = [
      guardrails.noDirectAnswers
        ? "The study partner gives hints and asks for an attempt; it does not hand over answers."
        : "The study partner may state an answer only after a genuine attempt.",
      guardrails.workedExampleAfterAttempt
        ? "It may show a full worked solution at the last step."
        : "It never shows a full worked solution.",
    ].join(" ");
    const others = spaces.slice(1, 3).map((space) => `"${space.title}" (${space.topic})`);
    const limit = firstSpace.timeLimitMinutes > 0 ? ` for up to ${times(firstSpace.timeLimitMinutes, "minute")}` : "";
    timeline.push({
      minutes: firstWork ? middle - 15 : middle,
      title: `Study partner: ${firstSpace.title}`,
      whatToDo: [
        `Students who have finished open the space "${firstSpace.title}" on ${firstSpace.topic}${limit}.`,
        others.length > 0 ? `The other open spaces are ${others.join(" and ")}.` : "",
        rules,
        "Circulate and check that students are typing their own attempts.",
      ]
        .filter(Boolean)
        .join(" "),
    });
  }

  if (!firstWork && !firstSpace) {
    timeline.push({
      minutes: middle,
      title: "Review and practice",
      whatToDo: `Nothing is due and no study-partner space is open, so run a review. Write three ${subject} questions from the last two weeks on the board. Students work in pairs, show each step, and say which question was hardest and why.`,
    });
  }

  timeline.push({
    minutes: CLOSING_MINUTES,
    title: "Wrap-up and hand-in",
    whatToDo:
      "Bring the class back. Ask two students to say one thing they worked out. Collect what is listed below, and leave it on the teacher's desk with a note of anything that did not get done.",
  });

  const whatToCollect = [
    ...work.slice(0, 3).map((item) => `${workDue(item)}, finished or not.`),
    ...(firstSpace ? ["Nothing on paper from the study partner: the teacher can see the sessions."] : []),
    "A list of students who could not get started, with what they tried.",
    ...(roster > 0 ? [`A note of the headcount: ${times(roster, "student")} are on the roster.`] : []),
  ];

  const stuck = [
    "Ask what they have tried, then point them to the first step of the work.",
    firstSpace
      ? `In the study partner, the first hint appears after the student has typed an attempt. ${
          firstSpace.guardrails.noDirectAnswers
            ? "Do not give the answer; the space is set so that the study partner does not either."
            : "The space allows an answer only after a genuine attempt."
        }`
      : "",
    firstSpace?.instructions ? `The teacher's own instruction to the study partner is: "${firstSpace.instructions}"` : "",
    "If a student is still stuck after two tries, write their name on the list for the teacher and move on.",
  ]
    .filter(Boolean)
    .join(" ");

  const teacherNote = [
    "Check the timings and the work against your class before you leave this.",
    roster >= 24 ? `With ${roster} students, plan to pair them for the study-partner part.` : "",
    topics.length === 0 && firstWork
      ? "No study-partner space is open for this class, so the lesson is built on the work still due."
      : "",
    "The offline provider wrote this from the work still due and the spaces of the class; it has not seen your lesson plans.",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    title: `${className} cover lesson${period ? ` (period ${period})` : ""}`,
    objective,
    timeline,
    whatToCollect,
    ifStudentsAreStuck: stuck,
    teacherNote,
  };
}

export const coverLesson = defineFeature("cover_lesson", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "objective", "timeline", "whatToCollect", "ifStudentsAreStuck", "teacherNote"],
    properties: {
      title: { type: "string" },
      objective: { type: "string" },
      timeline: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["minutes", "title", "whatToDo"],
          properties: {
            minutes: { type: "number" },
            title: { type: "string" },
            whatToDo: { type: "string" },
          },
        },
      },
      whatToCollect: strings,
      ifStudentsAreStuck: { type: "string" },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Draft a 45-minute lesson that a substitute can run with this class, from the work still due and the study-partner spaces. The timeline must add up to 45 minutes. Write what to do in plain steps a person who does not know the class can follow, what to collect, and what to do when a student is stuck. Respect the spaces' guardrails: tell the substitute not to give answers that the study partner is not allowed to give. Do not mention any student, and do not mention risk, attendance, behaviour or grades. In teacherNote, say what the teacher should check before leaving this.",
  validate: isCoverLessonDraft,
  demo,
  sample: {
    className: "Grade 5 Math",
    subject: "Math",
    gradeLevel: 5,
    period: "1",
    rosterSize: 24,
    workDue: [
      {
        title: "Adding fractions with unlike denominators",
        dueDate: "2026-12-23",
        description: "Find a common denominator, then add. Show each step.",
      },
    ],
    spaces: [
      {
        title: "Fractions: adding with unlike denominators",
        topic: "adding fractions with unlike denominators",
        instructions: "Ask the student to find a common denominator before adding.",
        guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 3 },
        timeLimitMinutes: 20,
      },
    ],
  },
});
