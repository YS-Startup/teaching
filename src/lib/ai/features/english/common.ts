import type { Stage } from "@/lib/domain/systems";
import { DRAFT_NOTE, asNumber, asString, note } from "../tool";

/**
 * What the six English features share: which bank entry fits the class's
 * stage, how a topic the teacher typed is matched to the bank, the counts
 * and lengths worked out by rule, and the parts every check note ends with.
 * The stage is the one every school system is divided into, and whether the
 * class is an English class is decided by the service: nothing here reads a
 * name to find out. Everything here is pure: no database, no model.
 */

export type EnglishLevel = "primary" | "junior";

/** What every English feature is given: the facts a topic tool gathers, and nothing about a student. */
export interface EnglishInput {
  topic: string;
  /** The class's subject as the school stores it. */
  subject: string;
  /** The subject's name in the system's language, worked out by rule. */
  subjectZh: string;
  gradeLevel: number;
  /** The stage's name in the system's language, worked out by rule. */
  stage: string;
  /** The stage the class is in, worked out by rule. */
  stageId: Stage;
  /** True when the class's subject is English, worked out by rule from how the school stores it. */
  isEnglish: boolean;
  /** The subject's core competencies, worked out by rule. */
  competencies: string[];
  notes: string;
}

/** The primary stage gets the primary material; the other two the junior material. */
export function levelOf(stage: Stage): EnglishLevel {
  return stage === "primary" ? "primary" : "junior";
}

/** True for a class in the senior stage, for which the banks hold no material of its own. */
export function isSenior(stage: Stage): boolean {
  return stage === "senior";
}

/**
 * True when the class's subject is English, however the school stores it:
 * under an English name, or under the name the school's system gives English.
 * A class stored as "ELA" is read as the language arts by the shared subject
 * table, so the stored name is checked as well as the system's name.
 */
export function isEnglishSubject(subject: string, englishName: string): boolean {
  return /^(english|ela)$/i.test(subject.trim()) || subject.trim() === englishName.trim();
}

/** How long a text is, in English words. */
export function countWords(text: string): number {
  return (text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) ?? []).length;
}

/** How fast a script is read aloud for a clear recording, in words a minute. */
export function recordingSpeed(level: EnglishLevel): number {
  return level === "primary" ? 100 : 120;
}

/** How long the recording of a script of this many words takes, in whole seconds. */
export function recordingSeconds(words: number, level: EnglishLevel): number {
  return Math.round((words / recordingSpeed(level)) * 60);
}

/** How long a reading passage is for the stage, in words. */
export function readingRange(level: EnglishLevel): { min: number; max: number } {
  return level === "primary" ? { min: 80, max: 150 } : { min: 150, max: 250 };
}

/** The length this tool suggests for a guided composition at the stage, in words. It is not an official requirement. */
export function writingRange(level: EnglishLevel): { min: number; max: number } {
  return level === "primary" ? { min: 60, max: 90 } : { min: 80, max: 120 };
}

/** The facts an offline answer reads, with every field guarded. */
export interface EnglishFacts {
  topic: string;
  subject: string;
  subjectZh: string;
  stage: string;
  stageId: Stage;
  gradeLevel: number;
  level: EnglishLevel;
  senior: boolean;
  isEnglish: boolean;
  notes: string;
}

const STAGES: readonly Stage[] = ["primary", "junior", "senior"];

export function readEnglishInput(p: EnglishInput): EnglishFacts {
  const stage = asString(p.stage, "小学").trim() || "小学";
  const stageId = STAGES.includes(p.stageId) ? p.stageId : "primary";
  return {
    topic: asString(p.topic).trim(),
    subject: asString(p.subject).trim(),
    subjectZh: asString(p.subjectZh).trim(),
    stage,
    stageId,
    gradeLevel: Math.max(1, Math.round(asNumber(p.gradeLevel, 5))),
    level: levelOf(stageId),
    senior: isSenior(stageId),
    isEnglish: p.isEnglish === true,
    notes: asString(p.notes).trim(),
  };
}

/** A bank entry: the topic as the bank names it, and the words a teacher might type for it. */
export interface TopicEntry {
  /** The topic in Chinese. */
  name: string;
  /** English and Chinese words that mean this topic. */
  keys: string[];
  /**
   * True when the entry is a kind of text (a letter, a speech, a notice)
   * rather than a subject matter. A teacher who types both, such as
   * "给朋友的一封信" or "a speech about the environment", is asking for the
   * kind of text, so a genre entry that matches decides before any topic
   * entry does. A bank with no genre entry, such as the ten topics, is
   * matched by topic as before.
   */
  genre?: boolean;
}

function keyMatches(topic: string, key: string): boolean {
  // An English key matches a whole word only, so "art" does not match "part".
  if (/^[\x20-\x7e]+$/.test(key)) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(topic);
  }
  return topic.includes(key);
}

/** The entry whose keys the text matches most; undefined when none matches. The first entry wins a tie. */
function mostMatches<T extends TopicEntry>(text: string, bank: readonly T[]): T | undefined {
  let best: T | undefined;
  let bestScore = 0;
  for (const entry of bank) {
    const score = entry.keys.filter((key) => keyMatches(text, key.toLowerCase())).length;
    if (score > bestScore) {
      best = entry;
      bestScore = score;
    }
  }
  return best;
}

/**
 * The bank entry the topic asks for: a kind of text first, then a topic.
 * Undefined when nothing matches, and the draft is a general one that says
 * the offline provider does not hold the topic.
 */
export function matchTopic<T extends TopicEntry>(topic: string, bank: readonly T[]): T | undefined {
  const text = topic.trim().toLowerCase().replace(/\s+/g, " ");
  if (!text) return undefined;
  return mostMatches(text, bank.filter((entry) => entry.genre)) ?? mostMatches(text, bank);
}

/**
 * The questions, counted from one, whose answer is not one of their options.
 * The instruction says an answer must be one of the options, but no shape can
 * check it, so a draft that holds such a question is flagged rather than
 * handed over in silence.
 */
export function answersOutsideOptions(questions: readonly { options: readonly string[]; answer: string }[]): number[] {
  return questions.flatMap((question, index) => (question.options.includes(question.answer) ? [] : [index + 1]));
}

/**
 * The ten topics the banks of the topic tools share, in the order the banks
 * list them. A compound key makes a phrase such as "school trip" belong to
 * travel rather than to school.
 */
export const TOPICS = {
  school: {
    // A key that names no topic of its own is left out: "class" goes with
    // any lesson (a class meeting, a class photo) as often as with school life.
    name: "校园生活",
    keys: ["school", "campus", "classroom", "school life", "school day", "学校", "校园", "班级", "课堂"],
  },
  family: {
    name: "家庭与朋友",
    keys: [
      "family",
      "families",
      "parent",
      "parents",
      "home",
      "father",
      "mother",
      "sister",
      "brother",
      "grandma",
      "grandpa",
      "grandparent",
      "grandparents",
      "friend",
      "friends",
      "家庭",
      "家人",
      "父母",
      "爸爸",
      "妈妈",
      "朋友",
      "亲人",
    ],
  },
  shopping: {
    name: "购物",
    keys: ["shopping", "shop", "market", "supermarket", "buy", "price", "clothes", "购物", "商店", "超市", "买东西", "商场", "价格"],
  },
  weather: {
    name: "天气",
    keys: [
      "weather",
      "season",
      "seasons",
      "rain",
      "snow",
      "sunny",
      "cloudy",
      "windy",
      "forecast",
      "temperature",
      "天气",
      "气候",
      "季节",
      "下雨",
      "下雪",
      "气温",
      "预报",
    ],
  },
  travel: {
    name: "旅行",
    keys: [
      "travel",
      "trip",
      "journey",
      "tour",
      "vacation",
      "holiday",
      "sightseeing",
      "school trip",
      "field trip",
      "summer holiday",
      "winter holiday",
      "旅行",
      "旅游",
      "假期",
      "出游",
      "参观",
      "景点",
    ],
  },
  hobbies: {
    name: "兴趣爱好",
    keys: [
      "hobby",
      "hobbies",
      "interest",
      "interests",
      "music",
      "painting",
      "drawing",
      "chess",
      "basketball",
      "football",
      "swimming",
      "爱好",
      "兴趣",
      "音乐",
      "绘画",
      "画画",
      "运动",
      "体育",
      "球类",
      "棋",
    ],
  },
  health: {
    name: "健康",
    keys: ["health", "healthy", "exercise", "doctor", "illness", "sleep", "健康", "锻炼", "医生", "生病", "睡眠", "健康饮食"],
  },
  environment: {
    name: "环境",
    // "green" and "protect" go with any topic (green eyes, protect our eyes), so they say nothing about the environment.
    keys: ["environment", "pollution", "recycle", "rubbish", "plastic", "earth", "环境", "环保", "污染", "垃圾", "回收", "保护", "地球", "绿化"],
  },
  technology: {
    name: "科技",
    keys: [
      "technology",
      "internet",
      "computer",
      "robot",
      "phone",
      "ai",
      "digital",
      "online",
      "科技",
      "技术",
      "电脑",
      "计算机",
      "互联网",
      "网络",
      "机器人",
      "手机",
      "人工智能",
    ],
  },
  culture: {
    name: "文化",
    keys: [
      "culture",
      "festival",
      "festivals",
      "tradition",
      "customs",
      "chinese culture",
      "spring festival",
      "mid-autumn",
      "lantern",
      "文化",
      "节日",
      "传统",
      "习俗",
      "春节",
      "中秋",
      "元宵",
      "端午",
    ],
  },
} satisfies Record<string, TopicEntry>;

/**
 * The parts every English draft's check note carries besides what it asks
 * the teacher to check: a class that is not an English class, a topic the
 * bank does not hold, a class in the senior stage, notes the offline provider
 * cannot read, and the sentence that says this is a draft.
 */
export function englishNote(parts: {
  check: string;
  topic: string;
  subject: string;
  subjectZh: string;
  isEnglish: boolean;
  senior: boolean;
  notes: string;
  matched: boolean;
}): string {
  const other = parts.subjectZh || parts.subject;
  return note(
    parts.check,
    parts.isEnglish
      ? ""
      : `所选班级的学科是“${other || "其他学科"}”，不是英语；本工具只起草英语教学内容，请确认是否选错了班级。`,
    parts.matched ? "" : `离线提供方没有收录${parts.topic ? `“${parts.topic}”这个主题` : "这个主题"}，草案是一份通用示例，请按您的主题改写。`,
    parts.senior ? "本工具没有高中专用的材料，草案按初中水平起草，请按高中的要求调整。" : "",
    parts.notes ? "离线提供方无法使用您填写的备注。" : "",
    DRAFT_NOTE,
  );
}
