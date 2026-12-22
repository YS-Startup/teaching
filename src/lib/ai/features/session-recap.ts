import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asCount, asString, asStringArray, hasKeys, isObject, str, times } from "./shared";

export interface SessionRecapInput {
  studentFirstName: string;
  topic: string;
  gradeLevel: number;
  locale: Locale;
  durationMinutes: number;
  studentMessages: number;
  /** Student messages that offered an answer or working. */
  attempts: number;
  offloadAttempts: number;
  /** Prompts of the problems the student answered correctly. */
  solved: string[];
  /** Prompts of the problems the student said they were stuck on. */
  stuck: string[];
}

export interface SessionRecap {
  did: string;
  nextTime: string;
}

export function isSessionRecap(value: unknown): value is SessionRecap {
  return isObject(value) && hasKeys(value, ["did", "nextTime"]) && str(value.did) && str(value.nextTime);
}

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

function demo(p: SessionRecapInput): SessionRecap {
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

export const sessionRecap = defineFeature("session_recap", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["did", "nextTime"],
    properties: { did: { type: "string" }, nextTime: { type: "string" } },
  },
  instruction:
    "Write a short recap for the student at the end of a study session, in the given language. Name what the student did without stating any final answer. Give one specific thing to try next time. Do not claim feelings or a relationship.",
  validate: isSessionRecap,
  demo,
  sample: {
    studentFirstName: "Maya",
    topic: "adding fractions with unlike denominators",
    gradeLevel: 5,
    locale: "en",
    durationMinutes: 14,
    studentMessages: 4,
    attempts: 3,
    offloadAttempts: 0,
    solved: ["What is 1/2 + 1/4?"],
    stuck: [],
  },
});
