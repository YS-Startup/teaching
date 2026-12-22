import type { QuestionLoad, SchoolSystem, Stage } from "./types";

export type { Stage } from "./types";

/**
 * The Chinese K-12 school system (中国中小学): the facts the tools state by
 * rule. The sources are the ones listed in docs/07-tools-landscape.md §7.1,
 * read on 20 December 2026: the 2022 compulsory-education curriculum
 * standards (义务教育课程标准, 核心素养), the Double Reduction policy (双减, 2021)
 * for the homework limits, the Ministry's sleep-management notice (2021), and
 * the 2025 生成式人工智能使用指南 for what a student at each stage may do with a
 * generative tool. They are written from the published texts as read then; a
 * school should check them against the current official text before relying
 * on a draft that quotes them.
 */

const STAGE_NAMES: Record<Stage, string> = {
  primary: "小学",
  junior: "初中",
  senior: "高中",
};

export function stageOf(gradeLevel: number): Stage {
  if (gradeLevel <= 6) return "primary";
  if (gradeLevel <= 9) return "junior";
  return "senior";
}

/** The stage's name in Chinese. */
export function stageName(stage: Stage): string {
  return STAGE_NAMES[stage];
}

/** How long one class period (课时) is, in minutes. */
export function periodMinutes(stage: Stage): number {
  return stage === "primary" ? 40 : 45;
}

/**
 * The Double Reduction limit on written homework, in minutes a day, for all
 * subjects together: none in grades 1 and 2, 60 in grades 3 to 6, 90 in
 * junior secondary. `null` means no figure is set for the stage.
 */
export function homeworkCapMinutes(gradeLevel: number): number | null {
  if (gradeLevel <= 2) return 0;
  if (gradeLevel <= 6) return 60;
  if (gradeLevel <= 9) return 90;
  return null;
}

/** The rule in words, for a note beside a draft. */
export function homeworkCapRule(gradeLevel: number): string {
  const cap = homeworkCapMinutes(gradeLevel);
  if (cap === 0) return "双减规定：一、二年级不布置书面家庭作业，可在校内安排巩固练习。";
  if (cap === 60) return "双减规定：小学三至六年级书面作业平均完成时间不超过 60 分钟（各科合计）。";
  if (cap === 90) return "双减规定：初中书面作业平均完成时间不超过 90 分钟（各科合计）。";
  return "双减对高中没有规定具体分钟数；作业总量应合理，并保证学生休息时间。";
}

/**
 * Hours of sleep a night the Ministry of Education's sleep-management notice
 * (2021) asks schools to help students reach: 10 in primary, 9 in junior
 * secondary, 8 in senior secondary.
 */
export function sleepHours(stage: Stage): number {
  if (stage === "primary") return 10;
  if (stage === "junior") return 9;
  return 8;
}

const SUBJECT_NAMES: Record<string, string> = {
  math: "数学",
  mathematics: "数学",
  science: "科学",
  ela: "语文",
  "reading & writing": "语文",
  chinese: "语文",
  english: "英语",
  "social studies": "道德与法治",
  history: "历史",
  geography: "地理",
  politics: "道德与法治",
  physics: "物理",
  chemistry: "化学",
  biology: "生物学",
  "information technology": "信息科技",
  art: "艺术",
  music: "艺术",
  pe: "体育与健康",
  "physical education": "体育与健康",
  labor: "劳动",
  "general technology": "通用技术",
};

/**
 * The subject's name in Chinese. A name the table does not hold is returned
 * as it is, so a class already named in Chinese stays as the teacher wrote it.
 */
export function subjectName(subject: string): string {
  const key = subject.trim().toLowerCase();
  return SUBJECT_NAMES[key] ?? subject.trim();
}

/**
 * The core competencies (核心素养) the 2022 curriculum standards name for a
 * subject and stage. An empty list means the subject is not in the table; a
 * feature then says so rather than inventing competencies.
 */
export function competencies(subject: string, stage: Stage): string[] {
  const name = subjectName(subject);
  if (name === "语文") return ["文化自信", "语言运用", "思维能力", "审美创造"];
  if (name === "数学") {
    return stage === "primary"
      ? [
          "数感",
          "量感",
          "符号意识",
          "运算能力",
          "几何直观",
          "空间观念",
          "推理意识",
          "数据意识",
          "模型意识",
          "应用意识",
          "创新意识",
        ]
      : ["抽象能力", "运算能力", "几何直观", "空间观念", "推理能力", "数据观念", "模型观念", "应用意识", "创新意识"];
  }
  if (name === "英语") return ["语言能力", "文化意识", "思维品质", "学习能力"];
  if (name === "物理") return ["物理观念", "科学思维", "科学探究", "科学态度与责任"];
  if (name === "化学") return ["化学观念", "科学思维", "科学探究", "科学态度与责任"];
  if (name === "生物学") return ["生命观念", "科学思维", "科学探究", "社会责任"];
  if (name === "科学") return ["科学观念", "科学思维", "科学探究", "科学态度与责任"];
  if (name === "历史") return ["唯物史观", "时空观念", "史料实证", "历史解释", "家国情怀"];
  if (name === "地理") return ["人地协调观", "综合思维", "区域认知", "地理实践力"];
  if (name === "道德与法治") return ["政治认同", "道德修养", "法治观念", "健全人格", "责任意识"];
  if (name === "信息科技") return ["信息意识", "计算思维", "数字化学习与创新", "信息社会责任"];
  if (name === "艺术") return ["审美感知", "艺术表现", "创意实践", "文化理解"];
  if (name === "体育与健康") return ["运动能力", "健康行为", "体育品德"];
  if (name === "劳动") return ["劳动观念", "劳动能力", "劳动习惯和品质", "劳动精神"];
  if (name === "通用技术") return ["技术意识", "工程思维", "创新设计", "图样表达", "物化能力"];
  return [];
}

/**
 * What the 2025 guideline for students' use of generative AI says a stage may
 * do, in one sentence. It is the frame every student-facing tool works
 * inside.
 */
export function aiUseStageRule(stage: Stage): string {
  if (stage === "primary") {
    return "《中小学生成式人工智能使用指南（2025年版）》：小学阶段学生不应独立使用开放式内容生成功能，应在教师指导下使用。";
  }
  if (stage === "junior") {
    return "《中小学生成式人工智能使用指南（2025年版）》：初中阶段学生可适度探索生成式工具，重点分析生成内容的合理性与准确性。";
  }
  return "《中小学生成式人工智能使用指南（2025年版）》：高中阶段学生可在探究式、项目式学习中较广泛使用生成式工具。";
}

/** Reading speed in words a minute, by grade, for estimating how long a question takes. */
function readingWordsPerMinute(gradeLevel: number): number {
  if (gradeLevel <= 2) return 60;
  if (gradeLevel <= 4) return 90;
  if (gradeLevel <= 6) return 120;
  if (gradeLevel <= 9) return 150;
  return 180;
}

/**
 * How much text a string holds, in "words": Latin words count as one each and
 * each Chinese character counts as half a word, which is about the reading
 * load of one character next to one word.
 */
export function textLoad(text: string): number {
  const cjk = (text.match(/[一-鿿]/g) ?? []).length;
  const latin = (text.replace(/[一-鿿]/g, " ").match(/[A-Za-z0-9]+(?:[-/][A-Za-z0-9]+)*/g) ?? []).length;
  return latin + cjk / 2;
}

function roundToHalf(minutes: number): number {
  return Math.max(0.5, Math.round(minutes * 2) / 2);
}

/**
 * How long one question should take a student in the grade, in minutes,
 * worked out by rule from what is printed: the words to read, the kind of
 * answer, and the points. It is an estimate for planning, not a measurement.
 */
export function estimateQuestionMinutes(question: QuestionLoad, gradeLevel: number): number {
  const words = textLoad(question.prompt) + (question.options ?? []).reduce((sum, option) => sum + textLoad(option), 0);
  const reading = words / readingWordsPerMinute(Math.max(1, gradeLevel));
  const thinking =
    question.type === "multiple_choice"
      ? 0.5 + 0.1 * (question.options?.length ?? 0)
      : 1 + 0.5 * Math.max(1, question.points);
  return roundToHalf(reading + thinking);
}

/** The share of a class period a set of minutes takes, as a whole number of percent. */
export function percentOfPeriod(minutes: number, stage: Stage): number {
  return Math.round((minutes / periodMinutes(stage)) * 100);
}


/** The Chinese K-12 system, as the tools see it. */
export const cnK12: SchoolSystem = {
  id: "cn-k12",
  name: { en: "Chinese K-12", es: "Educación básica china", zh: "中国中小学" },
  language: "zh",
  stageOf,
  stageName,
  periodMinutes,
  subjectName,
  competencies,
  homeworkCapMinutes,
  homeworkCapRule,
  sleepHours,
  aiUseStageRule,
  estimateQuestionMinutes,
  areas: {
    teacher: ["prep", "homework", "chinese", "stem", "english", "exam", "research", "homeroom", "home-school"],
    parent: ["family-education"],
    leader: ["compliance", "wellbeing", "region"],
  },
};
