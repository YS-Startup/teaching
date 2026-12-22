import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str, times } from "./shared";

export type CheckInFact =
  | { kind: "absent_days"; days: number }
  | { kind: "late_days"; days: number }
  | { kind: "missing_work"; titles: string[] }
  | { kind: "due_soon"; count: number }
  | { kind: "tutor_minutes"; minutes: number }
  | { kind: "on_track" };

export interface CheckInInput {
  parentName: string;
  childFirstName: string;
  teacherName: string;
  locale: Locale;
  /** Everything the message may say. No risk level, behaviour or score is ever a fact. */
  facts: CheckInFact[];
}

export interface CheckInDraft {
  subject: string;
  body: string;
}

export function isCheckInDraft(value: unknown): value is CheckInDraft {
  return isObject(value) && hasKeys(value, ["subject", "body"]) && str(value.subject) && str(value.body);
}

interface CheckInTemplates {
  subject: (child: string) => string;
  greeting: (parent: string) => string;
  intro: (child: string) => string;
  fact: (fact: CheckInFact, child: string) => string;
  closing: (teacher: string) => string;
}

const CHECK_IN: Record<Locale, CheckInTemplates> = {
  en: {
    subject: (child) => `Checking in about ${child}`,
    greeting: (parent) => `Hello ${parent},`,
    intro: (child) => `I wanted to check in about ${child}.`,
    fact: (fact, child) => {
      switch (fact.kind) {
        case "absent_days":
          return `${child} has been absent ${times(fact.days, "day")} recently.`;
        case "late_days":
          return `${child} has been late ${times(fact.days, "time")} recently.`;
        case "missing_work":
          return `This work has not been turned in yet: ${fact.titles.join(", ")}.`;
        case "due_soon":
          return `There ${fact.count === 1 ? "is" : "are"} ${times(fact.count, "piece")} of work due in the next week.`;
        case "tutor_minutes":
          return `${child} has used the study partner for ${times(fact.minutes, "minute")} this week.`;
        default:
          return `${child} has been coming to school and turning in work. I wanted to let you know.`;
      }
    },
    closing: (teacher) =>
      `Is there anything we should know, or anything you would like to talk through? Please reply to this message.\n\n${teacher}`,
  },
  es: {
    subject: (child) => `Seguimiento sobre ${child}`,
    greeting: (parent) => `Hola ${parent}:`,
    intro: (child) => `Quería escribirle sobre ${child}.`,
    fact: (fact, child) => {
      switch (fact.kind) {
        case "absent_days":
          return `${child} ha faltado ${fact.days === 1 ? "un día" : `${fact.days} días`} recientemente.`;
        case "late_days":
          return `${child} ha llegado tarde ${fact.days === 1 ? "una vez" : `${fact.days} veces`} recientemente.`;
        case "missing_work":
          return `Todavía no se ha entregado este trabajo: ${fact.titles.join(", ")}.`;
        case "due_soon":
          return `Hay ${fact.count === 1 ? "una tarea pendiente" : `${fact.count} tareas pendientes`} para la próxima semana.`;
        case "tutor_minutes":
          return `${child} ha usado el compañero de estudio ${fact.minutes} minutos esta semana.`;
        default:
          return `${child} ha estado asistiendo y entregando su trabajo. Quería hacérselo saber.`;
      }
    },
    closing: (teacher) =>
      `¿Hay algo que debamos saber o algo de lo que le gustaría hablar? Por favor responda a este mensaje.\n\n${teacher}`,
  },
  zh: {
    subject: (child) => `关于${child}的情况反馈`,
    greeting: (parent) => `${parent} 您好：`,
    intro: (child) => `我想和您聊一聊${child}的情况。`,
    fact: (fact, child) => {
      switch (fact.kind) {
        case "absent_days":
          return `${child}最近缺勤 ${fact.days} 天。`;
        case "late_days":
          return `${child}最近迟到 ${fact.days} 次。`;
        case "missing_work":
          return `以下作业还没有提交：${fact.titles.join("、")}。`;
        case "due_soon":
          return `未来一周有 ${fact.count} 项作业需要完成。`;
        case "tutor_minutes":
          return `${child}本周使用学习伙伴 ${fact.minutes} 分钟。`;
        default:
          return `${child}一直正常出勤并提交作业，想把这个情况告诉您。`;
      }
    },
    closing: (teacher) => `有什么我们需要了解的情况，或者您想聊的问题吗？请回复此消息。\n\n${teacher}`,
  },
};

function demo(p: CheckInInput): CheckInDraft {
  const templates = CHECK_IN[p.locale] ?? CHECK_IN.en;
  const child = asString(p.childFirstName, "your child");
  const facts = Array.isArray(p.facts) && p.facts.length > 0 ? p.facts : [{ kind: "on_track" as const }];
  const sentences = facts.map((fact) => templates.fact(fact, child));
  const body = [
    templates.greeting(asString(p.parentName)),
    "",
    templates.intro(child),
    ...sentences,
    "",
    templates.closing(asString(p.teacherName)),
  ].join("\n");
  return { subject: templates.subject(child), body };
}

export const checkIn = defineFeature("check_in", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["subject", "body"],
    properties: { subject: { type: "string" }, body: { type: "string" } },
  },
  instruction:
    "Draft a short, warm message from a teacher to a parent or guardian, in the given language. Use only the facts provided and add nothing. Do not mention risk levels, behaviour or scores. Keep it under 120 words and end with one question that invites a reply.",
  validate: isCheckInDraft,
  demo,
  sample: {
    parentName: "Jordan",
    childFirstName: "Maya",
    teacherName: "Elena Rivera",
    locale: "en",
    facts: [
      { kind: "absent_days", days: 2 },
      { kind: "missing_work", titles: ["Equivalent fractions"] },
      { kind: "due_soon", count: 1 },
    ],
  },
});
