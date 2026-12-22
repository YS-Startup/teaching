import type { FeedbackFlag } from "@/lib/domain/feedback-language";
import { findFeedbackFlags, reviseFeedback } from "@/lib/domain/feedback-language";
import type { Locale } from "@/lib/types";
import type {
  AssignmentReport,
  AssignmentReportInput,
  CheckInDraft,
  CheckInFact,
  CheckInInput,
  ChildSummary,
  ChildSummaryInput,
  DifferentiatedText,
  DifferentiateInput,
  FeatureToolName,
  FeedbackCheck,
  FeedbackCheckInput,
  SessionRecap,
  SessionRecapInput,
  SessionSummary,
  SessionSummaryInput,
  SupportPlanDraft,
  SupportPlanInput,
} from "../feature-tools";

/**
 * The offline provider's answers for the feature tools. Deterministic, with no
 * network: each one composes its draft from the facts it is given, so the
 * demo and the tests show the same thing a model would be asked to write.
 * The wording is plain because it is built from templates; a real model
 * writes better prose over the same facts.
 */

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asCount(value: unknown): number {
  return Math.max(0, Math.round(asNumber(value, 0)));
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function times(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/* --------------------------------------------------------- session summary */

function sessionSummary(p: SessionSummaryInput): SessionSummary {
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

/* ------------------------------------------------------- assignment report */

function assignmentReport(p: AssignmentReportInput): AssignmentReport {
  const submitted = asCount(p.submitted);
  const assigned = asCount(p.assigned);
  const questions = Array.isArray(p.questions) ? p.questions : [];
  const scored = questions.filter((q) => typeof q.correctRate === "number");
  const average = typeof p.averagePct === "number" ? p.averagePct : null;
  const weak = scored
    .filter((q) => (q.correctRate as number) < 0.7)
    .sort((a, b) => (a.correctRate as number) - (b.correctRate as number));

  const gaps = weak.slice(0, 3).map((q) => {
    const wrong = Array.isArray(q.commonWrong) ? q.commonWrong : [];
    const top = wrong[0];
    return {
      question: asString(q.prompt),
      misconception: top
        ? `${times(asCount(top.count), "student")} chose “${asString(top.answer)}”.`
        : `Only ${percent(q.correctRate as number)} answered this correctly.`,
      reteach: asString(q.explanation) || "Work one example together, then let students try a second.",
    };
  });

  return {
    overview: `${submitted} of ${assigned} students have turned this in${
      average === null ? "." : `, with an average of ${percent(average)} on the scored items.`
    }`,
    gaps,
    review: weak.length > 0 ? weak.slice(0, 3).map((q) => asString(q.prompt)) : ["Nothing needs whole-class review."],
    smallGroup: weak[0]
      ? `Start a small group on “${asString(weak[0].prompt)}” with the students listed below.`
      : "No item fell below 70% correct. Use the time for extension work.",
  };
}

/* ---------------------------------------------------------- feedback check */

const STOP_WORDS = new Set(["the", "and", "for", "with", "that", "this", "from", "shows", "show", "each", "not", "only"]);

function contentWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length >= 4 && !STOP_WORDS.has(word));
}

function feedbackCheck(p: FeedbackCheckInput): FeedbackCheck {
  const comment = asString(p.comment);
  const flags: FeedbackFlag[] = findFeedbackFlags(comment);
  const rubric = Array.isArray(p.rubric) ? p.rubric : [];
  const results = Array.isArray(p.results) ? p.results : [];
  const lower = comment.toLowerCase();

  const covered = rubric.filter((criterion) =>
    contentWords(asString(criterion.criterion)).some((word) => lower.includes(word)),
  ).length;
  const right = results.filter((item) => item.correct === true).length;
  const wrong = results.filter((item) => item.correct === false).length;
  const review = results.filter((item) => item.correct === null).length;

  const parts = [`The work shows ${right} correct, ${wrong} to revisit and ${review} for the teacher to judge.`];
  if (rubric.length > 0) {
    parts.push(`The comment speaks to ${covered} of ${rubric.length} rubric criteria.`);
  }

  return { flags, alignment: parts.join(" "), revised: flags.length > 0 ? reviseFeedback(comment) : comment };
}

/* ---------------------------------------------------------------- check-in */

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

function checkIn(p: CheckInInput): CheckInDraft {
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

/* ----------------------------------------------------------- child summary */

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

function childSummary(p: ChildSummaryInput): ChildSummary {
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

/* ------------------------------------------------------------ differentiate */

const PLAIN_WORDS: [RegExp, string, string][] = [
  [/\bconsequently\b/gi, "so", "so; as a result"],
  [/\bnevertheless\b/gi, "still", "still; in spite of that"],
  [/\bdemonstrates\b/gi, "shows", "shows; proves"],
  [/\bapproximately\b/gi, "about", "about; close to"],
  [/\butilize\b/gi, "use", "use"],
  [/\butilizes\b/gi, "uses", "uses"],
  [/\bobtain\b/gi, "get", "get"],
  [/\bobtains\b/gi, "gets", "gets"],
  [/\brequire\b/gi, "need", "need"],
  [/\brequires\b/gi, "needs", "needs"],
  [/\btransform\b/gi, "change", "change"],
  [/\btransforms\b/gi, "changes", "changes"],
  [/\bsignificant\b/gi, "important", "important; large"],
  [/\bcomponent\b/gi, "part", "part"],
  [/\badditional\b/gi, "more", "more; extra"],
  [/\bassist\b/gi, "help", "help"],
  [/\bcommence\b/gi, "start", "start"],
  [/\bsubsequent to\b/gi, "after", "after"],
  [/\bprior to\b/gi, "before", "before"],
  [/\bin order to\b/gi, "to", "to"],
  [/\ba large number of\b/gi, "many", "many"],
];

/**
 * A full stop that ends an abbreviation rather than a sentence. Without this,
 * "The U.S. government" is read as two sentences and becomes "The U.S.
 * Government".
 */
const ABBREVIATION = String.raw`(?<!\bU\.S)(?<!\bU\.K)(?<!\bMr)(?<!\bMrs)(?<!\bMs)(?<!\bDr)(?<!\bSt)(?<!\bJr)(?<!\bSr)(?<!\be\.g)(?<!\bi\.e)`;

function splitLongSentence(sentence: string): string {
  const words = sentence.trim().split(/\s+/);
  if (words.length <= 14) return sentence.trim();
  // Break at the first joining word near the middle, so each part stays a sentence.
  // "that" is not a joiner: "wrote that all people are equal" would become
  // "wrote. That all people are equal", which says something else.
  const joiners = /^(and|but|so|because|which|while|although|however)$/i;
  for (let offset = 0; offset < words.length; offset += 1) {
    for (const index of [Math.floor(words.length / 2) + offset, Math.floor(words.length / 2) - offset]) {
      if (index <= 2 || index >= words.length - 2) continue;
      const word = words[index].replace(/^[^a-z]+|[^a-z]+$/gi, "");
      if (!joiners.test(word)) continue;
      const head = words.slice(0, index).join(" ").replace(/[,;]\s*$/, "");
      // "and" only joins; starting a sentence with it reads poorly, so it is dropped.
      const rest = words.slice(index).filter((word, position) => !(position === 0 && /^and$/i.test(word)));
      const tail = rest.join(" ");
      return `${head}. ${tail.charAt(0).toUpperCase()}${tail.slice(1)}`;
    }
  }
  return sentence.trim();
}

function differentiate(p: DifferentiateInput): DifferentiatedText {
  const original = asString(p.text).trim();
  const sentences = original.split(new RegExp(String.raw`(?<=[.!?])${ABBREVIATION}\s+`)).filter(Boolean);

  let support = sentences.map(splitLongSentence).join(" ");
  const glossary: { term: string; meaning: string; position: number }[] = [];
  for (const [pattern, plain, meaning] of PLAIN_WORDS) {
    if (!pattern.test(support)) continue;
    // A fresh expression, so the match is the first one and not wherever the last search stopped.
    const term = new RegExp(pattern.source, "i").exec(support)?.[0] ?? "";
    support = support.replace(pattern, plain);
    if (term && !glossary.some((entry) => entry.term.toLowerCase() === term.toLowerCase())) {
      glossary.push({ term, meaning, position: original.toLowerCase().indexOf(term.toLowerCase()) });
    }
  }
  // In the order the words appear in the passage, which is how a reader meets them.
  glossary.sort((a, b) => a.position - b.position);
  // A swapped word can start a sentence ("Consequently" became "so"): capitalise again.
  support = support.replace(
    new RegExp(String.raw`(^|${ABBREVIATION}[.!?]\s+)([a-z])`, "g"),
    (_match, before: string, letter: string) => before + letter.toUpperCase(),
  );

  return {
    support: { text: support, glossary },
    core: { text: original },
    extension: {
      text: original,
      questions: [
        "What is the main idea of this passage in one sentence?",
        "Which detail in the text best supports that idea?",
        "What is one question this text leaves unanswered?",
      ],
    },
    teacherNote:
      "The offline provider can only split long sentences and swap known formal words; the core and extension texts are unchanged. Read the supported version against the original before using it, and use the Claude provider for a full adaptation.",
  };
}

/* ------------------------------------------------------------- support plan */

const PLAN_STEPS: Record<string, { goal: string; strategy: string }> = {
  attendance: {
    goal: "The student attends school on at least 90% of days over the next six weeks.",
    strategy:
      "Call home to ask what is getting in the way; agree one step the family and the school can each take; review in two weeks.",
  },
  completion: {
    goal: "All assigned work is turned in for three weeks.",
    strategy:
      "Check in at the start and end of each lesson; break missing work into smaller parts; tell the family which work is missing.",
  },
  scores: {
    goal: "The student's average on the next three checks is 70% or higher.",
    strategy:
      "Find the specific skill behind the missed items and reteach it in a small group; give quick feedback on one item each lesson.",
  },
  behavior: {
    goal: "The student has a calm start to each lesson for three weeks.",
    strategy:
      "Notice and name what the student does well; agree two clear expectations; check in privately each week.",
  },
};

function factorGroup(id: string): string {
  if (id.includes("absen") || id.includes("attendance")) return "attendance";
  if (id.includes("completion")) return "completion";
  if (id.includes("score")) return "scores";
  if (id.includes("behavior")) return "behavior";
  return "";
}

function supportPlan(p: SupportPlanInput): SupportPlanDraft {
  const factors = Array.isArray(p.factors) ? p.factors : [];
  const weights = new Map<string, number>();
  for (const factor of factors) {
    const group = factorGroup(asString(factor.id));
    if (!group) continue;
    weights.set(group, (weights.get(group) ?? 0) + asNumber(factor.weight, 1));
  }
  const groups = [...weights.entries()].sort((a, b) => b[1] - a[1]).map(([group]) => group);

  if (groups.length === 0) {
    return {
      goal: "The student keeps making steady progress.",
      strategy: "Continue the regular classroom programme and check in at the end of the month.",
      checkIn: "Review attendance, work turned in and the latest check in four weeks.",
    };
  }
  return {
    goal: PLAN_STEPS[groups[0]].goal,
    strategy: groups
      .slice(0, 3)
      .map((group) => PLAN_STEPS[group].strategy)
      .join(" "),
    checkIn: "Review attendance, work turned in and the latest check in two weeks with the family.",
  };
}

/* ------------------------------------------------------------ session recap */

interface RecapTemplates {
  did: (topic: string, minutes: number) => string;
  solved: (prompt: string) => string;
  tried: (attempts: number) => string;
  stuck: (prompt: string) => string;
  nextStuck: (prompt: string) => string;
  nextOffload: () => string;
  nextDefault: () => string;
}

const RECAP: Record<Locale, RecapTemplates> = {
  en: {
    did: (topic, minutes) => `You worked on ${topic} for ${times(minutes, "minute")}.`,
    solved: (prompt) => ` You worked out “${prompt}” yourself.`,
    tried: (attempts) => ` You tried ${times(attempts, "time")} before asking for help.`,
    stuck: (prompt) => ` You got stuck on “${prompt}”.`,
    nextStuck: (prompt) =>
      `Next time you get stuck on “${prompt}”, write down what you know before you ask for a hint.`,
    nextOffload: () => "Next time, start with your own attempt before asking for the answer.",
    nextDefault: () => "Next time, explain the last step out loud to someone at home.",
  },
  es: {
    did: (topic, minutes) => `Trabajaste en ${topic} durante ${minutes} minutos.`,
    solved: (prompt) => ` Resolviste “${prompt}” por tu cuenta.`,
    tried: (attempts) => ` Lo intentaste ${attempts === 1 ? "una vez" : `${attempts} veces`} antes de pedir ayuda.`,
    stuck: (prompt) => ` Te atascaste en “${prompt}”.`,
    nextStuck: (prompt) =>
      `La próxima vez que te atasques en “${prompt}”, escribe lo que sabes antes de pedir una pista.`,
    nextOffload: () => "La próxima vez, empieza con tu propio intento antes de pedir la respuesta.",
    nextDefault: () => "La próxima vez, explica el último paso en voz alta a alguien en casa.",
  },
  zh: {
    did: (topic, minutes) => `你学习了${topic}，共 ${minutes} 分钟。`,
    solved: (prompt) => `你自己解出了“${prompt}”。`,
    tried: (attempts) => `你尝试了 ${attempts} 次后才求助。`,
    stuck: (prompt) => `你在“${prompt}”上卡住了。`,
    nextStuck: (prompt) => `下次在“${prompt}”上卡住时，先把已知的信息写下来，再请求提示。`,
    nextOffload: () => "下次先自己尝试，再询问答案。",
    nextDefault: () => "下次把最后一步大声讲给家里的人听。",
  },
};

function sessionRecap(p: SessionRecapInput): SessionRecap {
  const templates = RECAP[p.locale] ?? RECAP.en;
  const solved = asStringArray(p.solved);
  const stuck = asStringArray(p.stuck);
  const attempts = asCount(p.attempts);
  const offloads = asCount(p.offloadAttempts);

  let did = templates.did(asString(p.topic, "the topic"), asCount(p.durationMinutes));
  if (solved.length > 0) did += templates.solved(solved[0]);
  if (attempts > 0) did += templates.tried(attempts);
  if (stuck.length > 0) did += templates.stuck(stuck[0]);

  const nextTime =
    stuck.length > 0
      ? templates.nextStuck(stuck[0])
      : offloads > 0
        ? templates.nextOffload()
        : templates.nextDefault();
  return { did, nextTime };
}

/* ---------------------------------------------------------------- provider */

export const DEMO_FEATURE_TOOLS: Record<FeatureToolName, (payload: Record<string, unknown>) => unknown> = {
  session_summary: (payload) => sessionSummary(payload as unknown as SessionSummaryInput),
  assignment_report: (payload) => assignmentReport(payload as unknown as AssignmentReportInput),
  feedback_check: (payload) => feedbackCheck(payload as unknown as FeedbackCheckInput),
  check_in: (payload) => checkIn(payload as unknown as CheckInInput),
  child_summary: (payload) => childSummary(payload as unknown as ChildSummaryInput),
  differentiate: (payload) => differentiate(payload as unknown as DifferentiateInput),
  support_plan: (payload) => supportPlan(payload as unknown as SupportPlanInput),
  session_recap: (payload) => sessionRecap(payload as unknown as SessionRecapInput),
};
