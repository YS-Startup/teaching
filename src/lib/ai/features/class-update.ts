import type { Locale } from "@/lib/types";
import { formatDate } from "@/lib/domain/dates";
import { defineFeature } from "./define";
import { asNumber, asString, hasKeys, isObject, str } from "./shared";

/**
 * A short update for the families of a class: what the class is learning and
 * what is due, in the school's three languages, with the same content in
 * each. Nothing about a student is sent or written.
 */
export interface ClassUpdateInput {
  className: string;
  subject: string;
  gradeLevel: number;
  /** Work set in the last few days. */
  workSet: { title: string; dueDate: string }[];
  /** Work due in the coming days. */
  workDue: { title: string; dueDate: string }[];
  /** The topics of the study-partner spaces open to the class. */
  spaceTopics: string[];
  /** A note from the teacher, in the teacher's own words. May be empty. */
  notes: string;
}

export interface ClassUpdateDraft {
  subject: string;
  body: { en: string; es: string; zh: string };
  teacherNote: string;
}

export function isClassUpdateDraft(value: unknown): value is ClassUpdateDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["subject", "body", "teacherNote"]) &&
    str(value.subject) &&
    isObject(value.body) &&
    hasKeys(value.body, ["en", "es", "zh"]) &&
    str(value.body.en) &&
    str(value.body.es) &&
    str(value.body.zh) &&
    str(value.teacherNote)
  );
}

interface Work {
  title: string;
  dueDate: string;
}

function readWork(value: unknown): Work[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isObject)
    .map((row) => ({ title: asString(row.title).trim().slice(0, 160), dueDate: asString(row.dueDate).trim().slice(0, 40) }))
    .filter((item) => item.title);
}

function readTopics(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, 200))
    .filter(Boolean);
}

interface Templates {
  subject: (className: string) => string;
  greeting: string;
  learning: (subject: string, topics: string) => string;
  continuing: (subject: string) => string;
  workSet: (titles: string) => string;
  workDue: (items: string) => string;
  /** One piece of work with its due date. */
  due: (title: string, date: string) => string;
  note: (notes: string) => string;
  closing: string;
  join: string;
}

/** The same message in each language. The joiners carry the lists. */
const TEMPLATES: Record<Locale, Templates> = {
  en: {
    subject: (className) => `${className}: what we are learning and what is due`,
    greeting: "Hello families,",
    learning: (subject, topics) => `In ${subject} we are working on ${topics}.`,
    continuing: (subject) => `We are continuing our ${subject} work this week.`,
    workSet: (titles) => `New this week: ${titles}.`,
    workDue: (items) => `Due soon: ${items}.`,
    due: (title, date) => `${title} (${date})`,
    note: (notes) => `A note from the teacher: ${notes}`,
    closing: "Please reply to this message if you have any questions.",
    join: ", ",
  },
  es: {
    subject: (className) => `${className}: lo que estamos aprendiendo y lo que hay que entregar`,
    greeting: "Estimadas familias:",
    learning: (subject, topics) => `En ${subject} estamos trabajando en ${topics}.`,
    continuing: (subject) => `Esta semana seguimos con nuestro trabajo de ${subject}.`,
    workSet: (titles) => `Nuevo esta semana: ${titles}.`,
    workDue: (items) => `Próximas entregas: ${items}.`,
    due: (title, date) => `${title} (${date})`,
    note: (notes) => `Nota del maestro: ${notes}`,
    closing: "Por favor responda a este mensaje si tiene alguna pregunta.",
    join: ", ",
  },
  zh: {
    subject: (className) => `${className}：本周学习内容与作业安排`,
    greeting: "各位家长：",
    learning: (subject, topics) => `在${subject}课上，我们正在学习${topics}。`,
    continuing: (subject) => `本周我们继续学习${subject}的内容。`,
    workSet: (titles) => `本周新布置：${titles}。`,
    workDue: (items) => `即将截止：${items}。`,
    due: (title, date) => `${title}（${date}）`,
    note: (notes) => `老师留言：${notes}`,
    closing: "如有任何问题，请回复此消息。",
    join: "、",
  },
};

function dueLabel(iso: string, locale: Locale): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? formatDate(iso, locale) : iso;
}

function writeBody(
  locale: Locale,
  input: { subject: string; topics: string[]; workSet: Work[]; workDue: Work[]; notes: string },
): string {
  const t = TEMPLATES[locale];
  const lines = [t.greeting, ""];
  lines.push(input.topics.length > 0 ? t.learning(input.subject, input.topics.join(t.join)) : t.continuing(input.subject));
  if (input.workSet.length > 0) lines.push(t.workSet(input.workSet.map((item) => item.title).join(t.join)));
  if (input.workDue.length > 0) {
    lines.push(
      t.workDue(
        input.workDue
          .map((item) => (item.dueDate ? t.due(item.title, dueLabel(item.dueDate, locale)) : item.title))
          .join(t.join),
      ),
    );
  }
  if (input.notes) {
    lines.push("");
    lines.push(t.note(input.notes));
  }
  lines.push("", t.closing);
  return lines.join("\n");
}

function demo(p: ClassUpdateInput): ClassUpdateDraft {
  const className = asString(p.className, "our class").trim() || "our class";
  const subject = asString(p.subject, "class").trim() || "class";
  const grade = asNumber(p.gradeLevel, 5);
  const topics = readTopics(p.spaceTopics).slice(0, 5);
  const workSet = readWork(p.workSet).slice(0, 4);
  const workDue = readWork(p.workDue).slice(0, 4);
  const notes = asString(p.notes).trim().slice(0, 500);
  const facts = { subject, topics, workSet, workDue, notes };

  const teacherNote = [
    "Read all three versions before you send: every family gets the English text with a translation beside it.",
    notes
      ? "The offline provider cannot translate your note, so it appears in each version as you typed it. Translate it or take it out."
      : "",
    `It was written for grade ${grade} ${subject}, from the work set and due and the space topics.`,
    "The offline provider does not translate the subject, the topics or the work titles; they stay as the school wrote them.",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    subject: TEMPLATES.en.subject(className),
    body: {
      en: writeBody("en", facts),
      es: writeBody("es", facts),
      zh: writeBody("zh", facts),
    },
    teacherNote,
  };
}

export const classUpdate = defineFeature("class_update", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["subject", "body", "teacherNote"],
    properties: {
      subject: { type: "string" },
      body: {
        type: "object",
        additionalProperties: false,
        required: ["en", "es", "zh"],
        properties: { en: { type: "string" }, es: { type: "string" }, zh: { type: "string" } },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Draft a short update for the families of this class, in English, Spanish and Simplified Chinese, with the same content in each language. Say what the class is learning and what is due, in plain words a family can read at a glance, in under 150 words per language. Use only the facts given; add nothing about any student, and no score, risk level or behaviour. Translate the teacher's note into each language. In teacherNote, say what the teacher should check before sending.",
  validate: isClassUpdateDraft,
  demo,
  sample: {
    className: "Grade 5 Math",
    subject: "Math",
    gradeLevel: 5,
    workSet: [{ title: "Fraction word problems", dueDate: "2026-12-27" }],
    workDue: [
      { title: "Adding fractions with unlike denominators", dueDate: "2026-12-23" },
      { title: "Fraction word problems", dueDate: "2026-12-27" },
    ],
    spaceTopics: ["adding fractions with unlike denominators"],
    notes: "Please send a pencil case on Monday.",
  },
});
