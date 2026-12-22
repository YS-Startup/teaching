import { defineFeature } from "./define";
import { asCount, asNumber, asString, hasKeys, isObject, percent, str, times } from "./shared";

/**
 * Attendance facts for the last 30 days and the names the first message needs.
 * No risk level, no behaviour incident, no score.
 */
export interface AttendanceOutreachInput {
  gradeLevel: number;
  /** Share of recorded days the student was at school, 0..1. */
  attendanceRate: number;
  /** Days missed for any reason, including excused days. */
  daysAbsent: number;
  /** Of the days missed, how many were excused. */
  excusedDays: number;
  daysLate: number;
  /** Whether the school has already messaged the family in the period. */
  schoolMessagedFamily: boolean;
  parentFirstName: string;
  childFirstName: string;
  leaderName: string;
  language: string;
}

export interface AttendanceOutreachDraft {
  steps: { when: string; who: string; what: string }[];
  firstMessage: { subject: string; body: string };
  caution: string;
}

export function isAttendanceOutreachDraft(value: unknown): value is AttendanceOutreachDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["steps", "firstMessage", "caution"]) &&
    Array.isArray(value.steps) &&
    value.steps.every(
      (step) =>
        isObject(step) &&
        hasKeys(step, ["when", "who", "what"]) &&
        str(step.when) &&
        str(step.who) &&
        str(step.what),
    ) &&
    isObject(value.firstMessage) &&
    hasKeys(value.firstMessage, ["subject", "body"]) &&
    str(value.firstMessage.subject) &&
    str(value.firstMessage.body) &&
    str(value.caution)
  );
}

type Language = "en" | "es" | "zh";

function languageOf(value: unknown): Language {
  return value === "es" || value === "zh" ? value : "en";
}

function rate(value: unknown): number {
  return Math.min(1, Math.max(0, asNumber(value, 0)));
}

interface Message {
  subject: string;
  body: string;
}

function message(p: AttendanceOutreachInput, language: Language): Message {
  const parent = asString(p.parentFirstName).trim();
  const child = asString(p.childFirstName).trim() || "your child";
  const leader = asString(p.leaderName).trim();
  const absent = asCount(p.daysAbsent);
  const excused = Math.min(asCount(p.excusedDays), absent);
  const late = asCount(p.daysLate);
  const nothing = absent === 0 && late === 0;

  if (language === "es") {
    const absentLine =
      absent > 0
        ? `${child} ha faltado ${absent} ${absent === 1 ? "día" : "días"} en los últimos 30 días${
            excused > 0 ? `, ${excused} ${excused === 1 ? "justificado" : "justificados"}` : ""
          }`
        : "";
    const lateLine =
      late > 0 ? `${absentLine ? "y " : ""}ha llegado tarde ${late === 1 ? "una vez" : `${late} veces`}` : "";
    const facts = nothing
      ? "Nos ponemos en contacto con usted para saber cómo va la asistencia."
      : `${absentLine}${absentLine && lateLine ? ", " : ""}${lateLine}.`;
    return {
      subject: `Seguimiento sobre ${child}`,
      body: [
        parent ? `Hola ${parent}:` : "Hola:",
        "",
        `${facts} Nos gustaría entender qué lo está dificultando y cómo puede ayudar la escuela.`,
        "",
        "¿Hay algún momento esta semana para una llamada breve?",
        "",
        leader,
      ]
        .filter((line, index, lines) => line !== "" || (index > 0 && lines[index - 1] !== ""))
        .join("\n"),
    };
  }

  if (language === "zh") {
    const absentLine = absent > 0 ? `${child} 在过去 30 天里缺勤 ${absent} 天${excused > 0 ? `，其中 ${excused} 天已请假` : ""}` : "";
    const lateLine = late > 0 ? `迟到 ${late} 次` : "";
    const facts = nothing
      ? "我们想了解一下最近的出勤情况。"
      : `${absentLine}${absentLine && lateLine ? "，" : ""}${lateLine}。`;
    return {
      subject: `关于${child}出勤情况的问候`,
      body: [
        parent ? `${parent} 您好：` : "您好：",
        "",
        `${facts}我们想了解是什么带来了困难，以及学校可以怎样帮助。`,
        "",
        "这周方便通一个简短的电话吗？",
        "",
        leader,
      ]
        .filter((line, index, lines) => line !== "" || (index > 0 && lines[index - 1] !== ""))
        .join("\n"),
    };
  }

  const absentLine =
    absent > 0
      ? `${child} has been absent ${times(absent, "day")} in the last 30 days${
          excused > 0 ? `, ${excused} of them excused` : ""
        }`
      : "";
  const lateLine = late > 0 ? `${absentLine ? "and " : ""}late ${times(late, "time")}` : "";
  const facts = nothing
    ? "We are getting in touch to see how attendance is going."
    : `${absentLine}${absentLine && lateLine ? ", " : ""}${lateLine}.`;
  return {
    subject: `Checking in about ${child}`,
    body: [
      parent ? `Hello ${parent},` : "Hello,",
      "",
      `${facts} We would like to understand what is getting in the way and how the school can help.`,
      "",
      "Is there a good time this week for a short call?",
      "",
      leader,
    ]
      .filter((line, index, lines) => line !== "" || (index > 0 && lines[index - 1] !== ""))
      .join("\n"),
  };
}

function demo(p: AttendanceOutreachInput): AttendanceOutreachDraft {
  const grade = Math.round(asNumber(p.gradeLevel, 0));
  const absent = asCount(p.daysAbsent);
  const excused = Math.min(asCount(p.excusedDays), absent);
  const late = asCount(p.daysLate);
  const attendance = rate(p.attendanceRate);
  const child = asString(p.childFirstName).trim() || "the student";
  const messaged = p.schoolMessagedFamily === true;

  const steps: AttendanceOutreachDraft["steps"] = [
    {
      when: "Before you write",
      who: "The person who will contact the family",
      what: `Check the record: ${times(absent, "day")} missed in the last 30 days (${excused} excused), ${times(late, "late arrival")}, an attendance rate of ${percent(attendance)}${grade > 0 ? `, grade ${grade}` : ""}.`,
    },
    {
      when: messaged ? "Before you write" : "Today",
      who: messaged ? "Whoever last wrote to the family" : "The attendance clerk",
      what: messaged
        ? "Read what the school has already sent, so the family is not asked the same thing twice."
        : "The school has not messaged this family in the last 30 days, so this may be their first contact about attendance.",
    },
    {
      when: "Within two school days",
      who: "The student's teacher",
      what: `Ask what is getting in the way of ${child} getting to school, and listen before offering anything.`,
    },
    {
      when: "Within a week",
      who: "The leader",
      what: "Agree one step with the family and write down who does what and when it is looked at again.",
    },
  ];
  if (late > 0) {
    steps.push({
      when: "Next week",
      who: "The attendance clerk",
      what: `Look at the ${times(late, "late arrival")}: is there a pattern in the day or the time?`,
    });
  }

  return {
    steps,
    firstMessage: message(p, languageOf(p.language)),
    caution:
      "This plan sends nothing. A person decides who contacts the family and what is sent. Check the counts against the attendance record before you write, and read the message aloud for tone.",
  };
}

export const attendanceOutreach = defineFeature("attendance_outreach", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["steps", "firstMessage", "caution"],
    properties: {
      steps: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["when", "who", "what"],
          properties: { when: { type: "string" }, who: { type: "string" }, what: { type: "string" } },
        },
      },
      firstMessage: {
        type: "object",
        additionalProperties: false,
        required: ["subject", "body"],
        properties: { subject: { type: "string" }, body: { type: "string" } },
      },
      caution: { type: "string" },
    },
  },
  instruction:
    "Draft an outreach plan for a student flagged for attendance: who contacts the family, when, and what to ask, and a first message in the family's language. The message states the attendance counts and asks what is getting in the way; it offers help and asks for a time to talk. Do not state a cause, do not blame the family or the student, and do not mention a risk level, a behaviour incident or a score. Nothing in the draft is sent.",
  validate: isAttendanceOutreachDraft,
  demo,
  sample: {
    gradeLevel: 4,
    attendanceRate: 0.76,
    daysAbsent: 5,
    excusedDays: 2,
    daysLate: 3,
    schoolMessagedFamily: false,
    parentFirstName: "Kenji",
    childFirstName: "Noah",
    leaderName: "Dr. Sarah Chen",
    language: "en",
  },
});
