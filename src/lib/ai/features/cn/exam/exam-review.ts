import { DRAFT_NOTE, asString, defineCnFeature, int, list, note, record, s, type Infer } from "../shared";

/**
 * 试卷讲评设计: the plan for the lesson that goes over a piece of work.
 * The questions to focus on are the ones a rule marks as weak; the marks
 * show which questions were answered wrongly, never why, so the offline
 * answer says for each one that the cause is for the teacher to confirm.
 */

const SHAPE = record({
  /** 讲评目标 */
  goals: list(),
  /** 重点讲评: one row per question to go over: the prompt, what the marks show, and how to go over it. */
  focus: list(record({ prompt: s(), cause: s(), method: s() })),
  /** 跟进练习 */
  practice: list(),
  /** 时间安排: the stages of one lesson and the minutes each takes. */
  timing: list(record({ stage: s(), minutes: int() })),
  checkNote: s(),
});

export type ExamReviewDraft = Infer<typeof SHAPE>;

export interface ExamReviewQuestion {
  prompt: string;
  type: string;
  points: number;
  /** Share of the turned-in answers a rule could mark that were right; null when none could be marked. */
  correctRate: number | null;
  /** For multiple choice: the wrong options chosen most often. */
  commonWrong: { answer: string; count: number }[];
  /** How far the top of the class is above the bottom on this question; null when the class is too small. */
  discrimination: number | null;
}

export interface ExamReviewInput {
  title: string;
  /** The subject's name in Chinese, worked out by rule. */
  subjectZh: string;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  gradeLevel: number;
  submitted: number;
  averagePct: number | null;
  questions: ExamReviewQuestion[];
  notes: string;
}

/** A question is weak when fewer than 70% of the answers a rule could mark were right. */
const WEAK_BELOW = 0.7;
/** Below this, a question tells the stronger and weaker parts of the class apart very little. */
const LOW_DISCRIMINATION = 0.2;
/** The most questions one draft lists; when there are more weak ones, the weakest are kept. */
const MAX_FOCUS = 40;

/** The question's correct rate when it is weak, and null when it is not. */
function weakRate(question: ExamReviewQuestion): number | null {
  const rate = question?.correctRate;
  return typeof rate === "number" && Number.isFinite(rate) && rate < WEAK_BELOW ? rate : null;
}

function demo(p: ExamReviewInput): ExamReviewDraft {
  const stage = asString(p.stage, "初中").trim() || "初中";
  const notes = asString(p.notes).trim();
  const given = Array.isArray(p.questions) ? p.questions : [];

  // Weakest first, so that the lesson starts with what the class most needs. Every question is
  // looked at before the list is cut, so a weak question is never missed because it came late.
  const weakest = given
    .map((question) => ({ question, rate: weakRate(question) }))
    .filter((entry): entry is { question: ExamReviewQuestion; rate: number } => entry.rate !== null)
    .sort((a, b) => a.rate - b.rate)
    .map((entry) => entry.question);
  const weak = weakest.slice(0, MAX_FOCUS);
  const leftOut = weakest.length - weak.length;

  const focus = weak.map((question) => {
    const wrong = Array.isArray(question.commonWrong)
      ? question.commonWrong.filter((entry) => typeof entry?.answer === "string" && entry.answer.trim() !== "")
      : [];
    const lowDiscrimination = typeof question.discrimination === "number" && question.discrimination < LOW_DISCRIMINATION;
    return {
      prompt: asString(question.prompt, "题目"),
      cause:
        wrong.length > 0
          ? `选错最多的选项是“${wrong[0].answer}”。这只说明学生选了什么，不能说明为什么错；错因请教师在讲评前确认。`
          : "成绩只显示对错，不能说明学生为什么出错；错因请教师在讲评前确认。",
      method:
        (question.type === "multiple_choice"
          ? "先请选错的学生说一说当时的判断，再逐个选项辨析，最后归纳判断这类题的方法。"
          : "先请学生独立写出完整的解题过程，再对照正确答案逐步核对，找出第一步出错的位置。") +
        (lowDiscrimination ? "这道题对不同水平学生的区分度较低，讲评时请同时检查题目表述是否清楚。" : ""),
    };
  });

  const primary = stage === "小学";
  return {
    goals:
      focus.length > 0
        ? [
            "订正错题：每道题都能说清错在哪里、正确的做法是什么。",
            "归纳方法：把同类题的解题思路整理成可以迁移的步骤。",
            "查漏补缺：通过跟进练习确认是否真正掌握。",
          ]
        : [
            "核对答案，解决个别学生仍有的疑问。",
            "请学生讲解典型题的思路，交流不同的解法。",
            "适度拓展：为学有余力的学生提供变式题。",
          ],
    focus,
    practice: [
      "为每道重点讲评的题目配一道同类题，课内完成并当堂反馈。",
      "把错因相近的题目整理成一份小练习，课后独立完成。",
      "对掌握较好的题目，设计一道稍难的变式题，作为选做。",
    ],
    timing: [
      { stage: "导入", minutes: 3 },
      { stage: "自主订正", minutes: primary ? 7 : 8 },
      { stage: focus.length > 0 ? "重点讲评" : "思路交流", minutes: primary ? 18 : 22 },
      { stage: "巩固练习", minutes: 8 },
      { stage: "小结", minutes: 4 },
    ],
    checkNote: note(
      "重点讲评的题目按正确率低于 70% 由系统选出；成绩只能显示结果，错因需教师在讲评前确认，草稿不对错因作任何判断。",
      "时间安排按一课时设计，请按实际课时调整。",
      focus.length === 0 ? "这次没有正确率低于 70% 的题目，所以没有列出重点讲评题。" : "",
      leftOut > 0 ? `另有 ${leftOut} 道正确率低于 70% 的题目没有列出（一次最多列出 ${MAX_FOCUS} 道），请教师按正确率从低到高补充。` : "",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnExamReview = defineCnFeature("cn_exam_review", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一节“试卷讲评课”的设计。用简体中文。输入中每道题的 correctRate、commonWrong 和 discrimination 是系统按规则算出的。goals 写三条讲评目标；focus 只列出 correctRate 低于 0.7 的题目，按正确率从低到高最多列 40 道，cause 只能写成绩显示的事实（例如最常被选的错误选项）并说明错因需教师确认，不得推测学生为什么答错，method 写讲评这道题的方法；practice 写三条跟进练习；timing 写一课时的讲评安排，分阶段并给出分钟数（整数）。除 timing 的 minutes 外，不要写出人数、百分比、平均分等统计数字。不得排名或比较学生，不得写出学生姓名；checkNote 说明重点题目由系统按正确率选出、错因需教师确认、还有多少道这样的题目没有列出，并说明这是 AI 草稿。",
  demo,
  sample: {
    title: "异分母分数加减法练习",
    subjectZh: "数学",
    stage: "小学",
    gradeLevel: 5,
    submitted: 6,
    averagePct: 0.75,
    questions: [
      { prompt: "1/2 + 1/4 = ?", type: "multiple_choice", points: 1, correctRate: 0.83, commonWrong: [{ answer: "2/6", count: 1 }], discrimination: null },
      { prompt: "1/3 + 1/6 = ?", type: "multiple_choice", points: 1, correctRate: 0.5, commonWrong: [{ answer: "2/9", count: 2 }, { answer: "2/6", count: 1 }], discrimination: null },
      { prompt: "3/4 − 1/4 = ? 写出计算过程。", type: "short_answer", points: 2, correctRate: 0.67, commonWrong: [], discrimination: null },
    ],
    notes: "",
  },
});
