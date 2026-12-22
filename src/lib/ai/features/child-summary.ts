import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asCount, asString, asStringArray, hasKeys, isObject, str, strArray, strings, times } from "./shared";

export interface ChildSummaryInput {
  childFirstName: string;
  gradeLevel: number | null;
  locale: Locale;
  attendance: { days: number; absent: number; late: number; excused: number };
  work: { missing: string[]; dueSoon: string[] };
  /** Feedback the teacher has approved, so the family can already read it. */
  feedback: { title: string; comment: string }[];
  tutor: { sessions: number; minutes: number; offloadAttempts: number; solutionsShown: number };
}

export interface ChildSummary {
  headline: string;
  goingWell: string[];
  needsAttention: string[];
  atHome: string[];
  questionsToAsk: string[];
}

export function isChildSummary(value: unknown): value is ChildSummary {
  return (
    isObject(value) &&
    hasKeys(value, ["headline", "goingWell", "needsAttention", "atHome", "questionsToAsk"]) &&
    str(value.headline) &&
    strArray(value.goingWell) &&
    strArray(value.needsAttention) &&
    strArray(value.atHome) &&
    strArray(value.questionsToAsk)
  );
}

interface ChildSummaryTemplates {
  headline: (child: string, steady: boolean) => string;
  attended: (attended: number, days: number) => string;
  feedback: (title: string, comment: string | null) => string;
  tutor: (minutes: number) => string;
  missing: (titles: string[]) => string;
  absent: (absent: number, excused: number) => string;
  late: (late: number) => string;
  dueSoon: (titles: string[]) => string;
  offloads: (count: number) => string;
  atHomeMissing: (child: string, title: string) => string;
  atHomeDue: (title: string) => string;
  atHomeFeedback: (child: string) => string;
  atHomeDefault: (child: string) => string;
  askNext: (child: string) => string;
  askMissing: () => string;
  askHelp: () => string;
}

const CHILD_SUMMARY: Record<Locale, ChildSummaryTemplates> = {
  en: {
    headline: (child, steady) =>
      steady ? `${child}: a steady week.` : `${child}: a few things to look at this week.`,
    attended: (attended, days) => `At school on ${attended} of ${days} days.`,
    feedback: (title, comment) =>
      comment ? `Teacher feedback on “${title}”: ${comment}` : `There is new teacher feedback on “${title}”.`,
    tutor: (minutes) => `Used the study partner for ${times(minutes, "minute")} and tried before asking for hints.`,
    missing: (titles) => `Not turned in yet: ${titles.join(", ")}.`,
    absent: (absent, excused) =>
      `Absent ${times(absent, "day")}${excused > 0 ? `, ${excused} of them excused` : ""}.`,
    late: (late) => `Late ${times(late, "time")}.`,
    dueSoon: (titles) => `Due in the next week: ${titles.join(", ")}.`,
    offloads: (count) =>
      `Asked the study partner for the answer ${times(count, "time")}; it asked for an attempt instead.`,
    atHomeMissing: (child, title) => `Ask ${child} about “${title}” and plan when to do it.`,
    atHomeDue: (title) => `Look at “${title}” together.`,
    atHomeFeedback: (child) => `Ask ${child} to explain one thing from the teacher's feedback.`,
    atHomeDefault: (child) => `Ask ${child} to tell you one thing they learned this week.`,
    askNext: (child) => `What is ${child} working on next?`,
    askMissing: () => "What can we do about the work that has not been turned in?",
    askHelp: () => "How can we help at home?",
  },
  es: {
    headline: (child, steady) =>
      steady ? `${child}: una semana estable.` : `${child}: algunas cosas para revisar esta semana.`,
    attended: (attended, days) => `Asistió a clases ${attended} de ${days} días.`,
    feedback: (title, comment) =>
      comment
        ? `Comentarios del maestro sobre “${title}”: ${comment}`
        : `Hay comentarios nuevos del maestro sobre “${title}”.`,
    tutor: (minutes) =>
      `Usó el compañero de estudio ${minutes} minutos y lo intentó antes de pedir pistas.`,
    missing: (titles) => `Todavía sin entregar: ${titles.join(", ")}.`,
    absent: (absent, excused) =>
      `Faltó ${absent === 1 ? "un día" : `${absent} días`}${excused > 0 ? `, ${excused} justificados` : ""}.`,
    late: (late) => `Llegó tarde ${late === 1 ? "una vez" : `${late} veces`}.`,
    dueSoon: (titles) => `Para la próxima semana: ${titles.join(", ")}.`,
    offloads: (count) =>
      `Pidió la respuesta al compañero de estudio ${count === 1 ? "una vez" : `${count} veces`}; le pidió que lo intentara primero.`,
    atHomeMissing: (child, title) => `Pregúntele a ${child} por “${title}” y planifique cuándo hacerlo.`,
    atHomeDue: (title) => `Revisen juntos “${title}”.`,
    atHomeFeedback: (child) => `Pídale a ${child} que le explique algo de los comentarios del maestro.`,
    atHomeDefault: (child) => `Pídale a ${child} que le cuente algo que aprendió esta semana.`,
    askNext: (child) => `¿Qué va a trabajar ${child} después?`,
    askMissing: () => "¿Qué podemos hacer con el trabajo que no se ha entregado?",
    askHelp: () => "¿Cómo podemos ayudar en casa?",
  },
  zh: {
    headline: (child, steady) =>
      steady ? `${child}：本周情况平稳。` : `${child}：本周有几件事需要关注。`,
    attended: (attended, days) => `${days} 个上学日中出勤 ${attended} 天。`,
    feedback: (title, comment) => (comment ? `老师对《${title}》的反馈：${comment}` : `老师对《${title}》有新的反馈。`),
    tutor: (minutes) => `使用学习伙伴 ${minutes} 分钟，并且先自己尝试再求助。`,
    missing: (titles) => `尚未提交：${titles.join("、")}。`,
    absent: (absent, excused) => `缺勤 ${absent} 天${excused > 0 ? `，其中 ${excused} 天已请假` : ""}。`,
    late: (late) => `迟到 ${late} 次。`,
    dueSoon: (titles) => `下周到期：${titles.join("、")}。`,
    offloads: (count) => `向学习伙伴索要答案 ${count} 次，它请孩子先自己尝试。`,
    atHomeMissing: (child, title) => `和孩子${child}聊一聊《${title}》，一起定下完成的时间。`,
    atHomeDue: (title) => `一起看看《${title}》。`,
    atHomeFeedback: (child) => `请${child}讲一讲老师反馈中的一点。`,
    atHomeDefault: (child) => `请${child}说一说这周学到的一样东西。`,
    askNext: (child) => `${child}接下来要学什么？`,
    askMissing: () => "对于还没提交的作业，我们可以怎么做？",
    askHelp: () => "我们在家可以怎样帮助孩子？",
  },
};

function demo(p: ChildSummaryInput): ChildSummary {
  const templates = CHILD_SUMMARY[p.locale] ?? CHILD_SUMMARY.en;
  const child = asString(p.childFirstName, "your child");
  const attendance = p.attendance ?? { days: 0, absent: 0, late: 0, excused: 0 };
  const days = asCount(attendance.days);
  const absent = asCount(attendance.absent);
  const late = asCount(attendance.late);
  const excused = asCount(attendance.excused);
  const missing = asStringArray(p.work?.missing);
  const dueSoon = asStringArray(p.work?.dueSoon);
  const feedback = Array.isArray(p.feedback) ? p.feedback : [];
  const tutor = p.tutor ?? { sessions: 0, minutes: 0, offloadAttempts: 0, solutionsShown: 0 };
  const minutes = asCount(tutor.minutes);
  const offloads = asCount(tutor.offloadAttempts);
  // Quotes of the school's own words stay in the language they were written in,
  // except in English, where the comment itself is already the family's language.
  const quote = p.locale === "en";

  const goingWell: string[] = [];
  if (days > 0) goingWell.push(templates.attended(days - absent, days));
  for (const item of feedback.slice(0, 2)) {
    goingWell.push(templates.feedback(asString(item.title), quote ? asString(item.comment) : null));
  }
  if (minutes > 0 && offloads === 0) goingWell.push(templates.tutor(minutes));

  const needsAttention: string[] = [];
  if (missing.length > 0) needsAttention.push(templates.missing(missing));
  if (absent > 0) needsAttention.push(templates.absent(absent, excused));
  if (late > 0) needsAttention.push(templates.late(late));
  if (dueSoon.length > 0) needsAttention.push(templates.dueSoon(dueSoon));
  if (offloads > 0) needsAttention.push(templates.offloads(offloads));
  // Work due next week is ordinary, not something that needs attention.
  const steady = missing.length === 0 && absent === 0 && late === 0 && offloads === 0;

  const atHome: string[] = [];
  if (missing.length > 0) atHome.push(templates.atHomeMissing(child, missing[0]));
  if (dueSoon.length > 0) atHome.push(templates.atHomeDue(dueSoon[0]));
  if (feedback.length > 0) atHome.push(templates.atHomeFeedback(child));
  if (atHome.length === 0) atHome.push(templates.atHomeDefault(child));

  const questionsToAsk = [templates.askNext(child)];
  if (missing.length > 0) questionsToAsk.push(templates.askMissing());
  questionsToAsk.push(templates.askHelp());

  return {
    headline: templates.headline(child, steady),
    goingWell,
    needsAttention,
    atHome,
    questionsToAsk,
  };
}

export const childSummary = defineFeature("child_summary", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["headline", "goingWell", "needsAttention", "atHome", "questionsToAsk"],
    properties: {
      headline: { type: "string" },
      goingWell: strings,
      needsAttention: strings,
      atHome: strings,
      questionsToAsk: strings,
    },
  },
  instruction:
    "Write a plain-language summary for a parent or guardian about their child, in the given language. Use only the facts provided. Avoid education jargon and judgements, and do not compare the child with anyone else. Give concrete things to do at home and questions to ask the teacher.",
  validate: isChildSummary,
  demo,
  sample: {
    childFirstName: "Maya",
    gradeLevel: 5,
    locale: "en",
    attendance: { days: 5, absent: 1, late: 0, excused: 1 },
    work: { missing: ["Equivalent fractions"], dueSoon: ["Food chains"] },
    feedback: [{ title: "Adding fractions", comment: "Maya showed each step." }],
    tutor: { sessions: 2, minutes: 25, offloadAttempts: 0, solutionsShown: 0 },
  },
});
