import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asCount, asNumber, asString, asStringArray, hasKeys, isObject, percent, str, strArray, strings, times } from "./shared";

/**
 * Progress over the term. The term so far in plain language, for the family:
 * attendance, work, what the feedback has been about, study-partner use and
 * what to ask the teacher. It restates what the family can already see. It
 * carries no mark for a single piece of work and compares the child with
 * nobody.
 */

export interface TermProgressInput {
  childFirstName: string;
  gradeLevel: number | null;
  /** The language the family reads. */
  locale: Locale;
  /** The term's attendance counts, from the record the family already sees. */
  attendance: { days: number; present: number; absent: number; late: number; excused: number };
  work: { assigned: number; turnedIn: number; missing: string[] };
  /** The average share of the marks available, by subject. Never a single piece of work. */
  subjects: { subject: string; averageShare: number }[];
  /** Approved feedback the family can already read, up to four. */
  feedback: { title: string; comment: string }[];
  tutor: { sessions: number; minutes: number; offloadAttempts: number; solutionsShown: number };
}

export interface TermProgress {
  headline: string;
  attendance: string;
  work: string;
  feedback: string;
  tutor: string;
  whatToAsk: string[];
  reminder: string;
}

export function isTermProgress(value: unknown): value is TermProgress {
  return (
    isObject(value) &&
    hasKeys(value, ["headline", "attendance", "work", "feedback", "tutor", "whatToAsk", "reminder"]) &&
    str(value.headline) &&
    str(value.attendance) &&
    str(value.work) &&
    str(value.feedback) &&
    str(value.tutor) &&
    strArray(value.whatToAsk) &&
    str(value.reminder)
  );
}

interface TermTemplates {
  headline: (child: string, turnedIn: number, assigned: number) => string;
  noWork: (child: string) => string;
  attendance: (present: number, days: number, absent: number, excused: number, late: number) => string;
  noAttendance: () => string;
  work: (turnedIn: number, assigned: number, missing: string[], subjects: string) => string;
  feedback: (titles: string[], steps: string[]) => string;
  noFeedback: () => string;
  tutor: (sessions: number, minutes: number, offloads: number, solutions: number) => string;
  noTutor: () => string;
  askNext: (child: string) => string;
  askMissing: () => string;
  askSubject: () => string;
  askHelp: () => string;
  reminder: (child: string) => string;
}

const TERM: Record<Locale, TermTemplates> = {
  en: {
    headline: (child, turnedIn, assigned) =>
      turnedIn >= assigned
        ? `${child} has turned in all ${times(assigned, "piece")} of work set this term.`
        : `${child} has turned in ${turnedIn} of ${times(assigned, "piece")} of work set this term.`,
    noWork: (child) => `No work has been set for ${child} this term yet.`,
    attendance: (present, days, absent, excused, late) =>
      `At school on ${present} of ${times(days, "day")}. Absent ${times(absent, "day")}${
        excused > 0 ? `, ${excused} of them excused` : ""
      }; late ${times(late, "time")}.`,
    noAttendance: () => "There is no attendance record for this term yet.",
    work: (turnedIn, assigned, missing, subjects) =>
      [
        `Turned in ${turnedIn} of ${assigned}.`,
        missing.length > 0 ? `Not turned in yet: ${missing.join(", ")}.` : "Nothing is waiting to be turned in.",
        subjects ? `In marked work, the average share of the marks available has been ${subjects}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    feedback: (titles, steps) =>
      steps.length > 0
        ? `The teacher's recent comments on ${titles.join(", ")} ask for: ${steps.join(" ")}`
        : `The teacher has approved comments on ${titles.join(", ")}.`,
    noFeedback: () => "There is no approved feedback for this term yet.",
    tutor: (sessions, minutes, offloads, solutions) =>
      [
        `Used the study partner for ${times(minutes, "minute")} in ${times(sessions, "session")}.`,
        offloads > 0 ? `Asked for the answer ${times(offloads, "time")}; it asked for an attempt first.` : "",
        solutions > 0 ? `A full solution was shown ${times(solutions, "time")}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    noTutor: () => "Has not used the study partner this term.",
    askNext: (child) => `What is ${child} working on next?`,
    askMissing: () => "What can we do about the work that has not been turned in?",
    askSubject: () => "Which subject would you like us to support at home?",
    askHelp: () => "How can we help at home?",
    reminder: (child) =>
      `Written by AI from the school's records for ${child} this term. It is not a teacher's report, it says nothing about any other child, and it decides nothing.`,
  },
  es: {
    headline: (child, turnedIn, assigned) =>
      turnedIn >= assigned
        ? `${child} ha entregado todo el trabajo asignado este trimestre (${assigned}).`
        : `${child} ha entregado ${turnedIn} de ${assigned} trabajos asignados este trimestre.`,
    noWork: (child) => `Todavía no se ha asignado trabajo a ${child} este trimestre.`,
    attendance: (present, days, absent, excused, late) =>
      `Asistió a clases ${present} de ${days} días. Faltó ${absent === 1 ? "un día" : `${absent} días`}${
        excused > 0 ? `, ${excused} justificados` : ""
      }; llegó tarde ${late === 1 ? "una vez" : `${late} veces`}.`,
    noAttendance: () => "Todavía no hay registro de asistencia para este trimestre.",
    work: (turnedIn, assigned, missing, subjects) =>
      [
        `Entregó ${turnedIn} de ${assigned}.`,
        missing.length > 0 ? `Todavía sin entregar: ${missing.join(", ")}.` : "No hay trabajo pendiente de entregar.",
        subjects ? `En el trabajo calificado, el promedio de los puntos obtenidos ha sido ${subjects}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    feedback: (titles, steps) =>
      steps.length > 0
        ? `Los comentarios recientes del maestro sobre ${titles.join(", ")} piden: ${steps.join(" ")}`
        : `El maestro ha aprobado comentarios sobre ${titles.join(", ")}.`,
    noFeedback: () => "Todavía no hay comentarios aprobados este trimestre.",
    tutor: (sessions, minutes, offloads, solutions) =>
      [
        `Usó el compañero de estudio ${minutes} minutos en ${sessions === 1 ? "una sesión" : `${sessions} sesiones`}.`,
        offloads > 0 ? `Pidió la respuesta ${offloads === 1 ? "una vez" : `${offloads} veces`}; le pidió que lo intentara primero.` : "",
        solutions > 0 ? `Se mostró una solución completa ${solutions === 1 ? "una vez" : `${solutions} veces`}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    noTutor: () => "No ha usado el compañero de estudio este trimestre.",
    askNext: (child) => `¿Qué va a trabajar ${child} después?`,
    askMissing: () => "¿Qué podemos hacer con el trabajo que no se ha entregado?",
    askSubject: () => "¿En qué materia les gustaría que apoyáramos en casa?",
    askHelp: () => "¿Cómo podemos ayudar en casa?",
    reminder: (child) =>
      `Escrito por IA a partir de los registros escolares de ${child} en este trimestre. No es un informe del maestro, no dice nada sobre ningún otro niño y no decide nada.`,
  },
  zh: {
    headline: (child, turnedIn, assigned) =>
      turnedIn >= assigned
        ? `${child}本学期布置的 ${assigned} 份作业已全部提交。`
        : `${child}本学期布置的 ${assigned} 份作业中已提交 ${turnedIn} 份。`,
    noWork: (child) => `本学期还没有给${child}布置作业。`,
    attendance: (present, days, absent, excused, late) =>
      `${days} 个上学日中出勤 ${present} 天。缺勤 ${absent} 天${excused > 0 ? `，其中 ${excused} 天已请假` : ""}；迟到 ${late} 次。`,
    noAttendance: () => "本学期还没有出勤记录。",
    work: (turnedIn, assigned, missing, subjects) =>
      [
        `已提交 ${turnedIn} 份，共 ${assigned} 份。`,
        missing.length > 0 ? `尚未提交：${missing.join("、")}。` : "没有待提交的作业。",
        subjects ? `在已批改的作业中，平均得分占满分的比例为：${subjects}。` : "",
      ]
        .filter(Boolean)
        .join(" "),
    feedback: (titles, steps) =>
      steps.length > 0
        ? `老师最近对${titles.join("、")}的反馈要求：${steps.join(" ")}`
        : `老师已批准对${titles.join("、")}的反馈。`,
    noFeedback: () => "本学期还没有已批准的反馈。",
    tutor: (sessions, minutes, offloads, solutions) =>
      [
        `使用学习伙伴 ${minutes} 分钟，共 ${sessions} 次。`,
        offloads > 0 ? `索要答案 ${offloads} 次，它请孩子先自己尝试。` : "",
        solutions > 0 ? `完整解答被展示 ${solutions} 次。` : "",
      ]
        .filter(Boolean)
        .join(" "),
    noTutor: () => "本学期没有使用学习伙伴。",
    askNext: (child) => `${child}接下来要学什么？`,
    askMissing: () => "对于还没提交的作业，我们可以怎么做？",
    askSubject: () => "您希望我们在家里支持哪一门学科？",
    askHelp: () => "我们在家可以怎样帮助孩子？",
    reminder: (child) =>
      `由 AI 根据学校记录的${child}本学期情况写成。它不是教师的报告，不涉及任何其他孩子，也不做任何决定。`,
  },
};

/** The teacher's own next steps, taken from the comments the family can already read. */
function nextSteps(comments: string[]): string[] {
  const steps: string[] = [];
  for (const comment of comments) {
    const match = /next step:\s*(.+)$/i.exec(comment.trim());
    if (!match) continue;
    const step = match[1].trim();
    if (step && !steps.includes(step)) steps.push(step);
  }
  return steps.slice(0, 4);
}

function demo(p: TermProgressInput): TermProgress {
  const templates = TERM[p.locale] ?? TERM.en;
  const child = asString(p.childFirstName, "your child").trim() || "your child";
  const attendance = p.attendance ?? { days: 0, present: 0, absent: 0, late: 0, excused: 0 };
  const days = asCount(attendance.days);
  const present = asCount(attendance.present);
  const absent = asCount(attendance.absent);
  const late = asCount(attendance.late);
  const excused = asCount(attendance.excused);

  const work = p.work ?? { assigned: 0, turnedIn: 0, missing: [] };
  const assigned = asCount(work.assigned);
  const turnedIn = asCount(work.turnedIn);
  const missing = asStringArray(work.missing).map((title) => title.trim()).filter(Boolean);

  const subjects = (Array.isArray(p.subjects) ? p.subjects : [])
    .filter(isObject)
    .map((entry) => ({ subject: asString(entry.subject).trim(), averageShare: asNumber(entry.averageShare, 0) }))
    .filter((entry) => entry.subject !== "")
    .map((entry) => `${entry.subject} ${percent(Math.min(1, Math.max(0, entry.averageShare)))}`);

  const feedback = (Array.isArray(p.feedback) ? p.feedback : [])
    .filter(isObject)
    .map((item) => ({ title: asString(item.title).trim(), comment: asString(item.comment).trim() }))
    .filter((item) => item.title !== "");
  const titles = feedback.map((item) => `“${item.title}”`);
  // The teacher's own next steps are in the language the school wrote them in, so they are quoted
  // only for a family reading that language.
  const steps = p.locale === "en" ? nextSteps(feedback.map((item) => item.comment)) : [];

  const tutor = p.tutor ?? { sessions: 0, minutes: 0, offloadAttempts: 0, solutionsShown: 0 };
  const sessions = asCount(tutor.sessions);
  const minutes = asCount(tutor.minutes);
  const offloads = asCount(tutor.offloadAttempts);
  const solutions = asCount(tutor.solutionsShown);

  const whatToAsk = [templates.askNext(child)];
  if (missing.length > 0) whatToAsk.push(templates.askMissing());
  if (subjects.length > 0) whatToAsk.push(templates.askSubject());
  whatToAsk.push(templates.askHelp());

  return {
    headline: assigned > 0 ? templates.headline(child, turnedIn, assigned) : templates.noWork(child),
    attendance:
      days > 0 ? templates.attendance(present, days, absent, excused, late) : templates.noAttendance(),
    work: templates.work(turnedIn, assigned, missing, subjects.join(", ")),
    feedback:
      feedback.length > 0 ? templates.feedback(titles, steps) : templates.noFeedback(),
    tutor: sessions > 0 ? templates.tutor(sessions, minutes, offloads, solutions) : templates.noTutor(),
    whatToAsk,
    reminder: templates.reminder(child),
  };
}

export const termProgress = defineFeature("term_progress", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["headline", "attendance", "work", "feedback", "tutor", "whatToAsk", "reminder"],
    properties: {
      headline: { type: "string" },
      attendance: { type: "string" },
      work: { type: "string" },
      feedback: { type: "string" },
      tutor: { type: "string" },
      whatToAsk: strings,
      reminder: { type: "string" },
    },
  },
  instruction:
    "Explain the term so far to a parent or guardian in plain language, in the given language, using only the facts provided. Cover attendance, work turned in and missing, what the teacher's approved feedback has been about, and study-partner use, then give the questions worth asking the teacher. Report each subject's average share of the marks as a rounded percentage. Never give a mark for a single piece of work, never compare the child with any other child or with a group, do not label the child, do not state a cause the record does not show, and do not say how anyone feels. In reminder, say that this was written by AI from the school's records, is not a teacher's report and decides nothing.",
  validate: isTermProgress,
  demo,
  sample: {
    childFirstName: "Maya",
    gradeLevel: 5,
    locale: "en",
    attendance: { days: 60, present: 58, absent: 2, late: 1, excused: 1 },
    work: { assigned: 6, turnedIn: 3, missing: ["Adding fractions with unlike denominators"] },
    subjects: [
      { subject: "Math", averageShare: 0.85 },
      { subject: "Science", averageShare: 0.8 },
    ],
    feedback: [
      {
        title: "Equivalent fractions",
        comment: "Maya showed a good understanding of equivalent fractions. Next step: draw a quick picture or number line for the next problem.",
      },
    ],
    tutor: { sessions: 3, minutes: 42, offloadAttempts: 1, solutionsShown: 0 },
  },
});
