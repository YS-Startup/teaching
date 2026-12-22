import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asCount, asString, asStringArray, hasKeys, isObject, str, times } from "./shared";

/**
 * Good news message. A short positive message to a family, written from
 * specific facts in the record and from nothing else. No risk level, no
 * behaviour incident and no score is ever a fact here, and a fact that is
 * zero is left out rather than turned into praise.
 */

export type GoodNewsFact =
  | { kind: "feedback"; comments: string[] }
  | { kind: "on_time_work"; count: number }
  | { kind: "study_partner_minutes"; minutes: number }
  | { kind: "days_present"; days: number };

export interface GoodNewsInput {
  parentName: string;
  childFirstName: string;
  teacherName: string;
  locale: Locale;
  /** Everything the message may say. */
  facts: GoodNewsFact[];
}

export interface GoodNewsDraft {
  subject: string;
  body: string;
}

export function isGoodNewsDraft(value: unknown): value is GoodNewsDraft {
  return isObject(value) && hasKeys(value, ["subject", "body"]) && str(value.subject) && str(value.body);
}

interface GoodNewsTemplates {
  subject: (child: string) => string;
  greeting: (parent: string) => string;
  intro: (child: string) => string;
  feedback: (child: string, comments: string[]) => string;
  onTime: (child: string, count: number) => string;
  studyPartner: (child: string, minutes: number) => string;
  present: (child: string, days: number) => string;
  closing: (teacher: string) => string;
  nothing: (child: string) => string;
}

const TEMPLATES: Record<Locale, GoodNewsTemplates> = {
  en: {
    subject: (child) => `Good news about ${child}`,
    greeting: (parent) => `Hello ${parent},`,
    intro: (child) => `I wanted to share some good news about ${child}.`,
    feedback: (child, comments) =>
      `Here is what I wrote about ${child}'s work recently: ${comments.map((comment) => `"${comment}"`).join(" and ")}`,
    onTime: (child, count) => `${child} turned in ${times(count, "piece")} of work on time in the last 30 days.`,
    studyPartner: (child, minutes) =>
      `${child} spent ${times(minutes, "minute")} with the study partner this week, with no request for an answer.`,
    present: (child, days) => `${child} was present ${times(days, "day")} in the last 30 days.`,
    closing: (teacher) => `Please reply to this message if you would like to talk about any of this.\n\n${teacher}`,
    nothing: (child) => `There is nothing in ${child}'s record to write about yet.`,
  },
  es: {
    subject: (child) => `Buenas noticias sobre ${child}`,
    greeting: (parent) => `Hola ${parent}:`,
    intro: (child) => `Quería compartir una buena noticia sobre ${child}.`,
    feedback: (child, comments) =>
      `Esto es lo que escribí recientemente sobre el trabajo de ${child}: ${comments.map((comment) => `"${comment}"`).join(" y ")}`,
    onTime: (child, count) =>
      `${child} entregó ${count === 1 ? "una tarea" : `${count} tareas`} a tiempo en los últimos 30 días.`,
    studyPartner: (child, minutes) =>
      `${child} estuvo ${minutes === 1 ? "un minuto" : `${minutes} minutos`} con el compañero de estudio esta semana, sin pedir respuestas.`,
    present: (child, days) => `${child} asistió ${days === 1 ? "un día" : `${days} días`} en los últimos 30 días.`,
    closing: (teacher) => `Por favor responda a este mensaje si desea hablar de algo de esto.\n\n${teacher}`,
    nothing: (child) => `Todavía no hay nada en el registro de ${child} sobre lo que escribir.`,
  },
  zh: {
    subject: (child) => `关于${child}的好消息`,
    greeting: (parent) => `${parent} 您好：`,
    intro: (child) => `我想和您分享一个关于${child}的好消息。`,
    feedback: (child, comments) =>
      `以下是我最近对${child}作业的评语：${comments.map((comment) => `“${comment}”`).join("和")}`,
    onTime: (child, count) => `${child}在最近 30 天内按时提交了 ${count} 项作业。`,
    studyPartner: (child, minutes) => `${child}本周使用学习伙伴 ${minutes} 分钟，期间没有索要答案。`,
    present: (child, days) => `${child}在最近 30 天内出勤 ${days} 天。`,
    closing: (teacher) => `如果您想就其中任何一项进一步交流，请回复此消息。\n\n${teacher}`,
    nothing: (child) => `${child}的记录中暂时没有可以写的内容。`,
  },
};

/** One sentence for each fact that holds. A fact of zero is not news. */
function factSentences(facts: unknown, child: string, templates: GoodNewsTemplates): string[] {
  const list = Array.isArray(facts) ? facts : [];
  const sentences: string[] = [];
  for (const fact of list) {
    if (!isObject(fact)) continue;
    if (fact.kind === "feedback") {
      const comments = asStringArray(fact.comments)
        .map((comment) => comment.trim())
        .filter(Boolean);
      if (comments.length > 0) sentences.push(templates.feedback(child, comments));
    } else if (fact.kind === "on_time_work") {
      const count = asCount(fact.count);
      if (count > 0) sentences.push(templates.onTime(child, count));
    } else if (fact.kind === "study_partner_minutes") {
      const minutes = asCount(fact.minutes);
      if (minutes > 0) sentences.push(templates.studyPartner(child, minutes));
    } else if (fact.kind === "days_present") {
      const days = asCount(fact.days);
      if (days > 0) sentences.push(templates.present(child, days));
    }
  }
  return sentences;
}

function demo(payload: GoodNewsInput): GoodNewsDraft {
  // The provider is handed an untyped payload: nothing here may throw.
  const p = payload ?? ({} as GoodNewsInput);
  const templates = TEMPLATES[p.locale] ?? TEMPLATES.en;
  const child = asString(p.childFirstName, "your child").trim() || "your child";
  const parent = asString(p.parentName).trim();
  const teacher = asString(p.teacherName).trim();
  const sentences = factSentences(p.facts, child, templates);

  const body = [
    templates.greeting(parent),
    "",
    ...(sentences.length > 0 ? [templates.intro(child), ...sentences] : [templates.nothing(child)]),
    "",
    templates.closing(teacher),
  ].join("\n");
  return { subject: templates.subject(child), body };
}

export const goodNews = defineFeature("good_news", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["subject", "body"],
    properties: { subject: { type: "string" }, body: { type: "string" } },
  },
  instruction:
    "Draft a short, warm message from a teacher to a parent or guardian, in the given language, that shares good news about the child. Use only the facts provided and add nothing: no praise the facts do not carry, no comparison with another child, no label for the child, no claim about how the child or the family feels, and no risk level, behaviour incident or score. Quote an approved comment as it was written. Keep it under 120 words and end with one line that invites a reply.",
  validate: isGoodNewsDraft,
  demo,
  sample: {
    parentName: "Jordan",
    childFirstName: "Maya",
    teacherName: "Elena Rivera",
    locale: "en",
    facts: [
      { kind: "feedback", comments: ["Maya showed a good understanding of equivalent fractions."] },
      { kind: "on_time_work", count: 2 },
      { kind: "study_partner_minutes", minutes: 9 },
      { kind: "days_present", days: 20 },
    ],
  },
});
