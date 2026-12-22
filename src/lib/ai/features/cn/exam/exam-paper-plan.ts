import { DRAFT_NOTE, asCount, asNumber, asString, defineCnFeature, int, list, note, record, s, type Infer } from "../shared";
import { gradeName, share } from "./helpers";

/**
 * 试卷结构设计: the plan of a paper before it is written: its parts with
 * question type, number of questions, marks each and the minutes suggested
 * for each. The length of the exam is worked out by rule in the service from
 * the stage and sent as `examMinutes`; the offline answer shares exactly that
 * many minutes out over the parts.
 */

const SHAPE = record({
  title: s(),
  /** 试卷结构: one row per part of the paper. */
  sections: list(record({ section: s(), type: s(), count: int(), pointsEach: int(), minutes: int() })),
  /** 难度结构 */
  difficulty: s(),
  /** 答题节奏 */
  timing: list(),
  checkNote: s(),
});

export type ExamPaperPlanDraft = Infer<typeof SHAPE>;

export interface ExamPaperPlanInput {
  /** The scope the exam covers, in the teacher's words. */
  topic: string;
  /** The class's subject as the school stores it. */
  subject: string;
  /** The subject's name in Chinese, worked out by rule. */
  subjectZh: string;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  gradeLevel: number;
  /** The subject's core competencies, worked out by rule. */
  competencies: string[];
  /** How long the exam lasts in minutes, worked out by rule from the stage. */
  examMinutes: number;
  notes: string;
}

interface Part {
  section: string;
  type: string;
  count: number;
  each: number;
}

const part = (section: string, type: string, count: number, each: number): Part => ({ section, type, count, each });

const HUMANITIES: Part[] = [
  part("一、选择题", "选择题", 15, 2),
  part("二、填空题", "填空题", 5, 4),
  part("三、材料分析题", "材料分析题", 2, 15),
  part("四、简答题", "简答题", 2, 10),
];

/** The parts of an ordinary 100-mark paper, by subject and stage. */
const PAPERS: Record<string, Record<string, Part[]>> = {
  语文: {
    小学: [part("一、字词积累", "填空题", 10, 2), part("二、句子练习", "选择题", 5, 2), part("三、课内阅读", "简答题", 5, 4), part("四、课外阅读", "简答题", 5, 4), part("五、习作", "作文", 1, 30)],
    初中: [part("一、积累与运用", "填空题", 10, 2), part("二、古诗文阅读", "简答题", 5, 4), part("三、现代文阅读", "简答题", 5, 6), part("四、作文", "作文", 1, 30)],
    高中: [part("一、语言文字运用", "选择题", 8, 2), part("二、阅读理解", "简答题", 9, 6), part("三、作文", "作文", 1, 30)],
  },
  数学: {
    小学: [part("一、选择题", "选择题", 10, 2), part("二、填空题", "填空题", 10, 2), part("三、判断题", "判断题", 5, 2), part("四、计算题", "计算题", 4, 5), part("五、解答题", "解答题", 5, 6)],
    初中: [part("一、选择题", "选择题", 10, 3), part("二、填空题", "填空题", 6, 3), part("三、解答题", "解答题", 6, 6), part("四、综合题", "综合题", 2, 8)],
    高中: [part("一、单选题", "单选题", 8, 4), part("二、多选题", "多选题", 4, 4), part("三、填空题", "填空题", 4, 4), part("四、解答题", "解答题", 6, 6)],
  },
  英语: {
    小学: [part("一、听力", "选择题", 10, 2), part("二、词汇与句型", "填空题", 10, 2), part("三、阅读理解", "选择题", 5, 4), part("四、情景交际", "选择题", 5, 4), part("五、写话", "写话", 1, 20)],
    初中: [part("一、听力", "选择题", 15, 2), part("二、单项选择", "选择题", 10, 1), part("三、完形填空", "选择题", 10, 1), part("四、阅读理解", "选择题", 10, 2), part("五、词汇运用", "填空题", 5, 2), part("六、书面表达", "书面表达", 1, 20)],
    高中: [part("一、听力", "选择题", 15, 2), part("二、阅读理解", "选择题", 15, 2), part("三、完形填空", "选择题", 15, 1), part("四、语法填空", "填空题", 10, 1), part("五、书面表达", "书面表达", 1, 15)],
  },
  科学: {
    小学: [part("一、选择题", "选择题", 10, 2), part("二、判断题", "判断题", 5, 2), part("三、填空题", "填空题", 5, 4), part("四、实验探究题", "实验探究题", 2, 10), part("五、简答题", "简答题", 3, 10)],
    初中: [part("一、选择题", "选择题", 10, 3), part("二、填空题", "填空题", 6, 3), part("三、实验探究题", "实验探究题", 2, 10), part("四、简答题", "简答题", 4, 4), part("五、综合题", "综合题", 2, 8)],
  },
  物理: {
    初中: [part("一、选择题", "选择题", 10, 3), part("二、填空题", "填空题", 6, 3), part("三、作图题", "作图题", 2, 4), part("四、实验探究题", "实验探究题", 2, 10), part("五、计算题", "计算题", 3, 8)],
    高中: [part("一、选择题", "选择题", 8, 4), part("二、实验题", "实验题", 2, 10), part("三、计算题", "计算题", 4, 12)],
  },
  化学: {
    初中: [part("一、选择题", "选择题", 10, 2), part("二、填空与简答题", "填空题", 8, 5), part("三、实验与探究题", "实验探究题", 2, 10), part("四、计算题", "计算题", 2, 10)],
    高中: [part("一、选择题", "选择题", 10, 3), part("二、填空题", "填空题", 6, 5), part("三、实验探究题", "实验探究题", 2, 10), part("四、综合题", "综合题", 2, 10)],
  },
  生物学: {
    初中: [part("一、选择题", "选择题", 15, 2), part("二、填空题", "填空题", 5, 4), part("三、识图作答题", "识图作答题", 2, 10), part("四、实验探究题", "实验探究题", 2, 10), part("五、简答题", "简答题", 2, 5)],
    高中: [part("一、选择题", "选择题", 10, 3), part("二、填空题", "填空题", 6, 5), part("三、实验探究题", "实验探究题", 2, 10), part("四、综合题", "综合题", 2, 10)],
  },
  历史: { 初中: HUMANITIES, 高中: HUMANITIES },
  地理: { 初中: HUMANITIES, 高中: HUMANITIES },
  道德与法治: { 初中: HUMANITIES, 高中: HUMANITIES },
};

/** The paper of a subject the table does not hold, or of a stage it has no paper for. */
const GENERAL: Part[] = [
  part("一、选择题", "选择题", 10, 2),
  part("二、填空题", "填空题", 10, 2),
  part("三、简答题", "简答题", 5, 6),
  part("四、综合实践题", "综合实践题", 2, 15),
];

const DIFFICULTY: Record<string, string> = {
  小学: "易：中：难 ≈ 8：1：1，以基础题为主，保证多数学生能完成大部分题目。",
  初中: "易：中：难 ≈ 7：2：1，基础题面向全体学生，中档题考查基本方法的迁移，较难题控制在一成左右。",
  高中: "易：中：难 ≈ 6：3：1，基础题覆盖主要考点，中档题强调综合运用，较难题用于区分。",
};

function demo(p: ExamPaperPlanInput): ExamPaperPlanDraft {
  const topic = asString(p.topic, "本次考试范围").trim() || "本次考试范围";
  const subjectZh = asString(p.subjectZh, "本学科").trim() || "本学科";
  const stage = asString(p.stage, "初中").trim() || "初中";
  const grade = gradeName(Math.round(asNumber(p.gradeLevel, 0)), stage);
  const examMinutes = asCount(p.examMinutes) || 90;
  const notes = asString(p.notes).trim();

  const own = PAPERS[subjectZh]?.[stage];
  const parts = own ?? GENERAL;
  // The last part carries the minutes left for checking, so that the parts add up to the exam.
  const check = stage === "高中" ? 10 : 5;
  const minutes = share(examMinutes - check, parts.map((entry) => entry.count * entry.each));
  const last = parts.length - 1;
  const sections = parts.map((entry, index) => ({
    section: entry.section,
    type: entry.type,
    count: entry.count,
    pointsEach: entry.each,
    minutes: minutes[index] + (index === last ? check : 0),
  }));

  return {
    title: `${grade}${subjectZh}“${topic}”试卷结构设计`,
    sections,
    difficulty: DIFFICULTY[stage] ?? DIFFICULTY.初中,
    timing: sections.map((entry, index) => {
      const marks = entry.count === 1 ? `${entry.pointsEach} 分` : `每题 ${entry.pointsEach} 分`;
      return index === last
        ? `${entry.section}共 ${entry.count} 题，${marks}，建议用时 ${entry.minutes} 分钟，其中最后 ${check} 分钟用于检查漏题和答题卡。`
        : `${entry.section}共 ${entry.count} 题，${marks}，建议用时 ${entry.minutes} 分钟。`;
    }),
    checkNote: note(
      "考试时长按学段由系统给出（小学 60 分钟、初中 90 分钟、高中 120 分钟），各部分建议用时之和应等于考试时长。",
      "离线草案按满分 100 分设计，请按学校实际的满分、题量和考试时长调整。",
      own ? "" : "离线提供方没有这个学科该学段的试卷模板，使用了通用结构。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnExamPaperPlan = defineCnFeature("cn_exam_paper_plan", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份“试卷结构设计”，考试范围由输入的 topic 给出。用简体中文。输入中的 examMinutes 是系统按学段算出的考试时长，不要改动。sections 的每一部分写名称（section）、题型（type）、题量（count，整数）、每题分值（pointsEach，整数）和建议用时（minutes，整数）；各部分 minutes 之和应等于 examMinutes，满分按 100 分设计，各部分 count 乘以 pointsEach 的合计应为 100 分。difficulty 用一句话说明难度结构；timing 逐部分说明建议用时和答题节奏。不得引用课标或教材的条目编号，不得写出学生姓名；checkNote 提醒教师按学校实际的满分、题量和考试时长调整，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "一元一次方程",
    subject: "Math",
    subjectZh: "数学",
    stage: "初中",
    gradeLevel: 7,
    competencies: ["抽象能力", "运算能力", "几何直观", "空间观念", "推理能力", "数据观念", "模型观念", "应用意识", "创新意识"],
    examMinutes: 90,
    notes: "计算题要占一定比例。",
  },
});
