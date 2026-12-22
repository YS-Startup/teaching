import { DRAFT_NOTE, asNumber, asString, asStringArray, defineCnFeature, int, list, note, record, s, type Infer } from "../shared";

/**
 * 作业讲评稿: what to say in class about one assignment, from what the class
 * did. The rates and the common wrong answers are worked out by rule in the
 * service and sent with the request; no student's name and no student's
 * answer is sent. A cause the draft gives for an error is a guess from the
 * pattern of wrong answers, which is why the check note says to look at the
 * students' work before the class hears it.
 */

const SHAPE = record({
  /** What to spend the time on. */
  focus: list(),
  /** 典型错误: the error, what may lie behind it and how to put it right. */
  errors: list(record({ error: s(), cause: s(), fix: s() })),
  /** Follow-up practice. */
  practice: list(),
  /** A timed plan for the lesson. */
  flow: list(record({ stage: s(), minutes: int() })),
  checkNote: s(),
});

export type HomeworkReviewDraft = Infer<typeof SHAPE>;

export interface HomeworkReviewQuestion {
  prompt: string;
  /** Share of the turned-in answers a rule could mark that were right; null when none could be marked. */
  correctRate: number | null;
  /** The wrong options chosen most often. */
  commonWrong: string[];
}

export interface HomeworkReviewInput {
  title: string;
  subjectZh: string;
  gradeLevel: number;
  questions: HomeworkReviewQuestion[];
  notes: string;
}

const WEAK = 0.7;

function rate(question: HomeworkReviewQuestion | undefined): number | null {
  const value = asNumber(question?.correctRate, Number.NaN);
  return Number.isFinite(value) ? value : null;
}

function demo(p: HomeworkReviewInput): HomeworkReviewDraft {
  const title = asString(p.title, "这次作业").trim() || "这次作业";
  const grade = Math.max(1, Math.round(asNumber(p.gradeLevel, 5)));
  const notes = asString(p.notes).trim();
  const questions = Array.isArray(p.questions) ? p.questions : [];
  const weak = questions.filter((question) => {
    const value = rate(question);
    return value !== null && value < WEAK;
  });
  const unjudged = questions.filter((question) => rate(question) === null).length;
  const withWrong = questions.filter((question) => asStringArray(question?.commonWrong).length > 0);

  const focus: string[] = [];
  for (const question of weak.slice(0, 3)) {
    focus.push(`重点讲评：${asString(question?.prompt)}（正确率 ${Math.round((rate(question) ?? 0) * 100)}%）`);
  }
  if (focus.length === 0) focus.push("这次作业整体掌握较好，讲评重点放在错误的细节和书写的规范上。");
  if (unjudged > 0) focus.push(`有 ${unjudged} 道题需要教师自己判读，讲评前先看这些题的作答情况。`);

  // The wrong options are all the data there is: a cause is a guess, so the
  // offline answer names the possibilities and leaves the teacher to look.
  const errors = withWrong.slice(0, 4).map((question) => {
    const wrong = asStringArray(question?.commonWrong).map((answer) => `“${answer}”`).join("、");
    return {
      error: `“${asString(question?.prompt)}”这道题，最常被选的错误选项是${wrong}。`,
      cause: "可能是这个知识点没有掌握，也可能是审题不清或计算出错；请对照学生的草稿确认。",
      fix: "把这道题重新讲一遍，再请做对的同学说说思路。",
    };
  });
  if (errors.length === 0 && weak.length > 0) {
    errors.push({
      error: `有 ${weak.length} 道题正确率偏低，但没有可以统计的常见错误选项。`,
      cause: "请对照学生的作答判断原因。",
      fix: "把这几道题重新讲一遍，再当堂练习。",
    });
  }

  const practice = ["讲评后当堂做一道同类题，检查是否真的掌握。", "把错题订正后再做一遍，同桌互查。"];

  const total = grade <= 6 ? 40 : 45;
  const warm = 3;
  const main = Math.round(total * 0.4);
  const drill = Math.round(total * 0.35);

  return {
    focus,
    errors,
    practice,
    flow: [
      { stage: "导入：说明这次讲评的重点", minutes: warm },
      { stage: weak.length > 0 ? "重点讲评：逐题讲错误率高的题" : "重点讲评：讲错误的细节和书写", minutes: main },
      { stage: "当堂练习与订正", minutes: drill },
      { stage: "小结，布置订正和后续练习", minutes: total - warm - main - drill },
    ],
    checkNote: note(
      `讲评重点是按正确率挑出来的：正确率低于 ${Math.round(WEAK * 100)}% 的题才重点讲。原因和补救办法是推测，请对照学生的作答确认后再讲。`,
      "题目中的数据和科学、文学表述请对照教材核对。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnHomeworkReview = defineCnFeature("cn_homework_review", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份作业讲评稿。用简体中文。输入中的 correctRate 和 commonWrong 是系统按规则算出的，不要改动，也不要重新计算。focus 写两到三条本次讲评的重点；errors 写典型错误：error 写错在哪里，cause 写可能的原因（要写成“可能是…”，不能写成结论），fix 写怎样纠正；practice 写两到三条后续练习；flow 写一节课的讲评安排：stage 写环节，minutes 写分钟数（整数），合计为一节课的时长。不要出现学生的姓名，不要点名，不要比较学生。不得引用或编造课标、文件原文和条目编号；checkNote 提醒教师对照学生的作答确认，并说明这是 AI 草稿。",
  demo,
  sample: {
    title: "Equivalent fractions",
    subjectZh: "数学",
    gradeLevel: 5,
    questions: [
      { prompt: "Which fraction is equivalent to 2/3?", correctRate: 0.55, commonWrong: ["3/6", "2/6"] },
      { prompt: "Which fraction is equivalent to 3/4?", correctRate: 0.8, commonWrong: ["4/8"] },
      { prompt: "Write 5/10 in simplest form.", correctRate: null, commonWrong: [] },
    ],
    notes: "",
  },
});
