import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { findFeedbackFlagsZh } from "@/lib/domain/feedback-language-zh";
import { cnExamBlueprint, type ExamBlueprintDraft } from "@/lib/ai/features/cn/exam/exam-blueprint";
import { cnExamPaperPlan, type ExamPaperPlanDraft } from "@/lib/ai/features/cn/exam/exam-paper-plan";
import { cnScoreAnalysis, type ScoreAnalysisDraft } from "@/lib/ai/features/cn/exam/score-analysis";
import { cnExamReview, type ExamReviewDraft } from "@/lib/ai/features/cn/exam/exam-review";
import { cnZzpjComment, type ZzpjCommentDraft } from "@/lib/ai/features/cn/exam/zzpj-comment";
import { cnExamPrepPlan, type ExamPrepPlanDraft } from "@/lib/ai/features/cn/exam/exam-prep-plan";
import { cnExamStress, type ExamStressDraft } from "@/lib/ai/features/cn/exam/exam-stress";

const run = async <T>(tool: string, payload: Record<string, unknown>): Promise<T> => (await demoProvider.runTool(tool as never, payload)).data as T;

const sum = (values: number[]): number => values.reduce((carry, value) => carry + value, 0);

/** A payload whose every field is of the wrong kind, to show that the offline answer cannot be made to throw. */
const WRONG = { topic: 5, subject: null, subjectZh: [], stage: {}, gradeLevel: "五", competencies: "数感", examMinutes: "九十", notes: 7, questions: "x", covered: 3 } as never;

describe("offline exam blueprint", () => {
  const BASE = {
    topic: "异分母分数加减法",
    subject: "Math",
    subjectZh: "数学",
    stage: "小学",
    gradeLevel: 5,
    competencies: ["数感", "运算能力"],
    notes: "",
  };
  const blueprint = (payload: Record<string, unknown>) => run<ExamBlueprintDraft>("cn_exam_blueprint", payload);

  it("sets out the scope by knowledge point, level, type, marks and difficulty, and the marks add up to 100", async () => {
    const draft = await blueprint(BASE);
    expect(draft.title).toBe("五年级数学“异分母分数加减法”双向细目表");
    expect(draft.rows).toHaveLength(7);
    expect(draft.rows.map((row) => row.knowledge)).toContain("异分母分数加减法");
    expect(draft.rows.map((row) => row.knowledge)).toContain("通分和约分");
    expect(draft.rows.every((row) => ["了解", "理解", "掌握", "运用"].includes(row.level))).toBe(true);
    expect(draft.rows.every((row) => ["易", "中", "难"].includes(row.difficulty))).toBe(true);
    expect(sum(draft.rows.map((row) => row.points))).toBe(100);
    expect(draft.summary).toContain("总分 100 分");
    expect(draft.checkNote).toContain("100 分");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnExamBlueprint.validate(draft)).toBe(true);
  });

  it("keeps the knowledge points of the stage the class is in", async () => {
    const primary = await blueprint({ ...BASE, topic: "圆的面积" });
    expect(primary.rows.map((row) => row.knowledge)).toContain("圆的面积");
    const junior = await blueprint({ ...BASE, topic: "圆", stage: "初中", gradeLevel: 9 });
    expect(junior.rows.map((row) => row.knowledge)).toContain("垂径定理");
    expect(junior.title).toBe("九年级数学“圆”双向细目表");
  });

  it("answers a scope and a subject it does not hold with general rows, and says so", async () => {
    const draft = await blueprint({ ...BASE, topic: "书法欣赏", subjectZh: "书法" });
    expect(draft.rows[0].knowledge).toBe("书法欣赏的基础知识");
    expect(sum(draft.rows.map((row) => row.points))).toBe(100);
    expect(draft.checkNote).toContain("没有收录");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await blueprint({ ...BASE, notes: "计算题要占一定比例。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", async () => {
    for (const draft of [cnExamBlueprint.demo({} as never), cnExamBlueprint.demo(WRONG), (await blueprint({ topic: 5, rows: "x" }))]) {
      expect(cnExamBlueprint.validate(draft)).toBe(true);
      expect(sum(draft.rows.map((row) => row.points))).toBe(100);
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnExamBlueprint.demo(BASE);
    const row = draft.rows[0];
    expect(cnExamBlueprint.validate(undefined)).toBe(false);
    expect(cnExamBlueprint.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnExamBlueprint.validate({ ...draft, summary: undefined })).toBe(false);
    expect(cnExamBlueprint.validate({ ...draft, summary: 1 })).toBe(false);
    expect(cnExamBlueprint.validate({ ...draft, rows: "one" })).toBe(false);
    expect(cnExamBlueprint.validate({ ...draft, rows: [{ ...row, points: "7" }] })).toBe(false);
    expect(cnExamBlueprint.validate({ ...draft, rows: [{ ...row, points: 7.5 }] })).toBe(false);
    expect(cnExamBlueprint.validate({ ...draft, rows: [{ ...row, level: 1 }] })).toBe(false);
    expect(cnExamBlueprint.validate({ ...draft, rows: [{ knowledge: "通分" }] })).toBe(false);
    expect(cnExamBlueprint.validate({ ...draft, rows: [{ ...row, extra: 1 }] })).toBe(false);
  });
});

describe("offline exam paper structure", () => {
  const BASE = {
    topic: "一元一次方程",
    subject: "Math",
    subjectZh: "数学",
    stage: "初中",
    gradeLevel: 7,
    competencies: ["运算能力"],
    examMinutes: 90,
    notes: "",
  };
  const plan = (payload: Record<string, unknown>) => run<ExamPaperPlanDraft>("cn_exam_paper_plan", payload);

  it("shares the exam's minutes out over the parts, and the marks add up to 100", async () => {
    const draft = await plan(BASE);
    expect(draft.title).toBe("七年级数学“一元一次方程”试卷结构设计");
    expect(draft.sections.map((entry) => entry.section)).toEqual(["一、选择题", "二、填空题", "三、解答题", "四、综合题"]);
    expect(sum(draft.sections.map((entry) => entry.minutes))).toBe(90);
    expect(sum(draft.sections.map((entry) => entry.count * entry.pointsEach))).toBe(100);
    expect(draft.timing).toHaveLength(draft.sections.length);
    expect(draft.difficulty).toContain("7：2：1");
    expect(draft.checkNote).toContain("考试时长");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnExamPaperPlan.validate(draft)).toBe(true);
  });

  it("gives a subject the paper of its own stage", async () => {
    const chinese = await plan({ ...BASE, subjectZh: "语文", stage: "小学", gradeLevel: 5, examMinutes: 60 });
    expect(chinese.sections.map((entry) => entry.section)).toContain("五、习作");
    expect(sum(chinese.sections.map((entry) => entry.minutes))).toBe(60);
    const senior = await plan({ ...BASE, stage: "高中", gradeLevel: 11, examMinutes: 120 });
    expect(senior.title).toBe("高二数学“一元一次方程”试卷结构设计");
    expect(sum(senior.sections.map((entry) => entry.minutes))).toBe(120);
    expect(senior.difficulty).toContain("6：3：1");
  });

  it("answers a subject or a stage it has no paper for with a general structure, and says so", async () => {
    const draft = await plan({ ...BASE, subjectZh: "书法" });
    expect(draft.sections.map((entry) => entry.section)).toEqual(["一、选择题", "二、填空题", "三、简答题", "四、综合实践题"]);
    expect(sum(draft.sections.map((entry) => entry.minutes))).toBe(90);
    expect(draft.checkNote).toContain("通用结构");
    const physics = await plan({ ...BASE, subjectZh: "物理", stage: "小学", gradeLevel: 5, examMinutes: 60 });
    expect(physics.checkNote).toContain("通用结构");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await plan({ ...BASE, notes: "计算题要占一定比例。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", async () => {
    for (const draft of [cnExamPaperPlan.demo({} as never), cnExamPaperPlan.demo(WRONG), (await plan({ examMinutes: -5 }))]) {
      expect(cnExamPaperPlan.validate(draft)).toBe(true);
      expect(sum(draft.sections.map((entry) => entry.minutes))).toBe(90);
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnExamPaperPlan.demo(BASE);
    const entry = draft.sections[0];
    expect(cnExamPaperPlan.validate(null)).toBe(false);
    expect(cnExamPaperPlan.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnExamPaperPlan.validate({ ...draft, timing: undefined })).toBe(false);
    expect(cnExamPaperPlan.validate({ ...draft, timing: [1] })).toBe(false);
    expect(cnExamPaperPlan.validate({ ...draft, difficulty: 1 })).toBe(false);
    expect(cnExamPaperPlan.validate({ ...draft, sections: {} })).toBe(false);
    expect(cnExamPaperPlan.validate({ ...draft, sections: [{ ...entry, count: "10" }] })).toBe(false);
    expect(cnExamPaperPlan.validate({ ...draft, sections: [{ ...entry, minutes: 12.5 }] })).toBe(false);
    expect(cnExamPaperPlan.validate({ ...draft, sections: [{ section: "一、选择题" }] })).toBe(false);
    expect(cnExamPaperPlan.validate({ ...draft, sections: [{ ...entry, extra: 1 }] })).toBe(false);
  });
});

describe("offline score analysis", () => {
  const BASE = {
    title: "异分母分数加减法练习",
    subjectZh: "数学",
    stage: "小学",
    gradeLevel: 5,
    assigned: 6,
    submitted: 6,
    averagePct: 0.75,
    medianPct: 0.75,
    passRate: 0.83,
    excellenceRate: 0.33,
    questions: [
      { prompt: "1/2 + 1/4 = ?", points: 1, correctRate: 0.9 },
      { prompt: "1/3 + 1/6 = ?", points: 1, correctRate: 0.85 },
      { prompt: "3/4 − 1/4 = ?", points: 2, correctRate: 0.7 },
      { prompt: "2/3 + 2/3 = ?", points: 2, correctRate: 0.69 },
      { prompt: "写出过程。", points: 2, correctRate: null },
    ],
    notes: "",
  };
  const analysis = (payload: Record<string, unknown>) => run<ScoreAnalysisDraft>("cn_score_analysis", payload);

  it("turns each question's correct rate into one of three words by rule", async () => {
    const draft = await analysis(BASE);
    expect(draft.items.map((item) => item.judgement)).toEqual(["掌握较好", "掌握较好", "基本掌握", "需要重点讲评", "待教师判阅"]);
    expect(draft.items.map((item) => item.prompt)).toEqual(BASE.questions.map((question) => question.prompt));
    expect(draft.overview).toContain("有题目需要重点讲评");
    expect(draft.teaching).toHaveLength(3);
    expect(cnScoreAnalysis.validate(draft)).toBe(true);
  });

  it("states no figure of its own: the figures are shown beside it", async () => {
    const draft = await analysis(BASE);
    // The questions themselves are quoted as they stand; everything the draft says about them carries no figure.
    const said = { overview: draft.overview, teaching: draft.teaching, items: draft.items.map((item) => ({ judgement: item.judgement, advice: item.advice })) };
    expect(JSON.stringify(said)).not.toMatch(/[0-9０-９%％]/);
    // The lines the figures are worked out with are named in the check note, as the platform's defaults.
    expect(draft.checkNote).toContain("60%");
    expect(draft.checkNote).toContain("85%");
    expect(draft.checkNote).toContain("平台默认值");
    expect(draft.checkNote).toContain("AI 草稿");
  });

  it("says when no question needs a close look", async () => {
    const draft = await analysis({ ...BASE, questions: BASE.questions.slice(0, 3) });
    expect(draft.overview).toContain("没有题目需要重点讲评");
    expect(draft.teaching[0]).toContain("互讲");
  });

  it("says what the marks show of the questions a rule could mark only", async () => {
    // One question a rule could mark, and one still waiting for the teacher.
    const mixed = await analysis({
      ...BASE,
      questions: [
        { prompt: "1/2 + 1/4 = ?", points: 1, correctRate: 0.9 },
        { prompt: "写出过程。", points: 2, correctRate: null },
      ],
    });
    expect(mixed.overview).toContain("在系统已判分的题目中");
    expect(mixed.overview).toContain("另有题目无法由系统判分");
    // Nothing a rule could mark: no judgement about how well the class knows the questions.
    const unmarkable = await analysis({ ...BASE, questions: [{ prompt: "写出过程。", points: 2, correctRate: null }] });
    expect(unmarkable.overview).not.toContain("掌握较好");
    expect(unmarkable.overview).not.toContain("掌握情况不一");
    expect(unmarkable.overview).toContain("需教师判阅后判断");
    expect(unmarkable.teaching[0]).not.toContain("掌握情况较好");
    expect(unmarkable.teaching[0]).toContain("先完成批改");
  });

  it("says how many questions it did not go through", async () => {
    const questions = Array.from({ length: 45 }, (_, at) => ({ prompt: `第 ${at + 1} 题`, points: 1, correctRate: 0.9 }));
    const draft = await analysis({ ...BASE, questions });
    expect(draft.items).toHaveLength(40);
    expect(draft.items[39].prompt).toBe("第 40 题");
    expect(draft.checkNote).toContain("共有 45 道题");
    expect(draft.checkNote).toContain("其余 5 道");
    // Nothing is said of questions the draft did not see.
    const short = await analysis({ ...BASE, questions: questions.slice(0, 40) });
    expect(short.checkNote).not.toContain("共有");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await analysis({ ...BASE, notes: "第三题全班都错在通分。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", async () => {
    const empty = cnScoreAnalysis.demo({} as never);
    expect(cnScoreAnalysis.validate(empty)).toBe(true);
    expect(empty.items).toEqual([]);
    const odd = cnScoreAnalysis.demo({ ...BASE, questions: [null, { prompt: 5, correctRate: "x" }] } as never);
    expect(cnScoreAnalysis.validate(odd)).toBe(true);
    expect(odd.items.map((item) => item.judgement)).toEqual(["待教师判阅", "待教师判阅"]);
    expect(cnScoreAnalysis.validate(await analysis({ questions: "none" }))).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnScoreAnalysis.demo(BASE);
    const item = draft.items[0];
    expect(cnScoreAnalysis.validate("a string")).toBe(false);
    expect(cnScoreAnalysis.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnScoreAnalysis.validate({ ...draft, overview: undefined })).toBe(false);
    expect(cnScoreAnalysis.validate({ ...draft, teaching: "one" })).toBe(false);
    expect(cnScoreAnalysis.validate({ ...draft, items: [item, null] })).toBe(false);
    expect(cnScoreAnalysis.validate({ ...draft, items: [{ ...item, judgement: 1 }] })).toBe(false);
    expect(cnScoreAnalysis.validate({ ...draft, items: [{ prompt: "1/2 + 1/4 = ?" }] })).toBe(false);
    expect(cnScoreAnalysis.validate({ ...draft, items: [{ ...item, extra: 1 }] })).toBe(false);
  });
});

describe("offline exam review lesson", () => {
  const BASE = {
    title: "异分母分数加减法练习",
    subjectZh: "数学",
    stage: "初中",
    gradeLevel: 7,
    submitted: 6,
    averagePct: 0.75,
    questions: [
      { prompt: "1/2 + 1/4 = ?", type: "multiple_choice", points: 1, correctRate: 0.83, commonWrong: [{ answer: "2/6", count: 1 }], discrimination: null },
      { prompt: "1/3 + 1/6 = ?", type: "multiple_choice", points: 1, correctRate: 0.5, commonWrong: [{ answer: "2/9", count: 2 }, { answer: "2/6", count: 1 }], discrimination: null },
      { prompt: "3/4 − 1/4 = ? 写出计算过程。", type: "short_answer", points: 2, correctRate: 0.67, commonWrong: [], discrimination: null },
    ],
    notes: "",
  };
  const review = (payload: Record<string, unknown>) => run<ExamReviewDraft>("cn_exam_review", payload);

  it("puts the weak questions first, and says for each that the cause is for the teacher to confirm", async () => {
    const draft = await review(BASE);
    expect(draft.focus.map((entry) => entry.prompt)).toEqual(["1/3 + 1/6 = ?", "3/4 − 1/4 = ? 写出计算过程。"]);
    expect(draft.focus.every((entry) => entry.cause.includes("确认"))).toBe(true);
    expect(draft.focus[0].cause).toContain("2/9");
    expect(draft.focus[0].method).toContain("选项");
    expect(draft.focus[1].method).toContain("解题过程");
    expect(draft.goals).toHaveLength(3);
    expect(draft.practice).toHaveLength(3);
    expect(sum(draft.timing.map((entry) => entry.minutes))).toBe(45);
    expect(draft.checkNote).toContain("低于 70%");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnExamReview.validate(draft)).toBe(true);
  });

  it("says to look at the wording of a question that tells the class apart very little", async () => {
    const draft = await review({ ...BASE, questions: [{ ...BASE.questions[1], discrimination: 0.1 }] });
    expect(draft.focus[0].method).toContain("区分度");
  });

  it("says when no question needs a close look", async () => {
    const draft = await review({ ...BASE, questions: BASE.questions.slice(0, 1) });
    expect(draft.focus).toEqual([]);
    expect(draft.checkNote).toContain("没有正确率低于 70% 的题目");
    expect(draft.timing.map((entry) => entry.stage)).toContain("思路交流");
    expect(sum(draft.timing.map((entry) => entry.minutes))).toBe(45);
  });

  it("looks at every question before it cuts the list, and says how many it left out", async () => {
    const question = (at: number, correctRate: number) => ({
      prompt: `第 ${at} 题`,
      type: "multiple_choice",
      points: 1,
      correctRate,
      commonWrong: [],
      discrimination: null,
    });
    // Only the last ten of fifty questions are weak.
    const late = await review({ ...BASE, questions: [...Array.from({ length: 40 }, (_, at) => question(at + 1, 0.9)), ...Array.from({ length: 10 }, (_, at) => question(at + 41, 0.4))] });
    expect(late.focus.map((entry) => entry.prompt)).toEqual(Array.from({ length: 10 }, (_, at) => `第 ${at + 41} 题`));
    expect(late.checkNote).not.toContain("这次没有正确率低于 70% 的题目");
    expect(late.checkNote).not.toContain("没有列出");
    expect(late.goals[0]).toContain("订正错题");

    // Fifty weak questions: the forty weakest are listed, and the rest are counted in the note.
    const many = await review({ ...BASE, questions: Array.from({ length: 50 }, (_, at) => question(at + 1, 0.5 - at / 1000)) });
    expect(many.focus).toHaveLength(40);
    expect(many.focus[0].prompt).toBe("第 50 题");
    expect(many.checkNote).toContain("另有 10 道正确率低于 70% 的题目没有列出");
  });

  it("times the lesson to one class period of the stage", async () => {
    const draft = await review({ ...BASE, stage: "小学", gradeLevel: 5 });
    expect(sum(draft.timing.map((entry) => entry.minutes))).toBe(40);
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await review({ ...BASE, notes: "第二题学生把两个分数的分子直接相加了。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", async () => {
    const empty = cnExamReview.demo({} as never);
    expect(cnExamReview.validate(empty)).toBe(true);
    expect(empty.focus).toEqual([]);
    const odd = cnExamReview.demo({ ...BASE, questions: [null, { prompt: 5, correctRate: 0.2, commonWrong: "x", discrimination: "low" }] } as never);
    expect(cnExamReview.validate(odd)).toBe(true);
    expect(odd.focus).toHaveLength(1);
    expect(odd.focus[0].cause).toContain("确认");
    expect(cnExamReview.validate(await review({ questions: 3 }))).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnExamReview.demo(BASE);
    const entry = draft.focus[0];
    expect(cnExamReview.validate([])).toBe(false);
    expect(cnExamReview.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnExamReview.validate({ ...draft, goals: undefined })).toBe(false);
    expect(cnExamReview.validate({ ...draft, practice: [1] })).toBe(false);
    expect(cnExamReview.validate({ ...draft, focus: "one" })).toBe(false);
    expect(cnExamReview.validate({ ...draft, timing: [{ stage: "导入" }] })).toBe(false);
    expect(cnExamReview.validate({ ...draft, timing: [{ stage: "导入", minutes: "3" }] })).toBe(false);
    expect(cnExamReview.validate({ ...draft, focus: [{ ...entry, method: 1 }] })).toBe(false);
    expect(cnExamReview.validate({ ...draft, focus: [{ prompt: "1/3 + 1/6 = ?" }] })).toBe(false);
  });
});

describe("offline comprehensive quality comment", () => {
  const BASE = {
    studentFirstName: "Maya",
    stage: "小学",
    gradeLevel: 5,
    attendance: { days: 20, present: 18, absent: 0, late: 1, excused: 1 },
    work: { turnedIn: 12, missing: 1 },
    feedback: ["能按要求写出每一步计算过程。", "读题时可以把关键信息圈出来。"],
    covered: ["学业水平", "身心健康"],
    notes: "",
  };
  const comment = (payload: Record<string, unknown>) => run<ZzpjCommentDraft>("cn_zzpj_comment", payload);
  const evidenceOf = (draft: ZzpjCommentDraft, dimension: string): string =>
    draft.dimensions.find((entry) => entry.dimension === dimension)?.evidence ?? "";

  it("lists the five dimensions and writes evidence only where the record has it", async () => {
    const draft = await comment(BASE);
    expect(draft.dimensions.map((entry) => entry.dimension)).toEqual(["思想品德", "学业水平", "身心健康", "艺术素养", "劳动与社会实践"]);
    expect(evidenceOf(draft, "思想品德")).toBe("暂无记录");
    expect(evidenceOf(draft, "艺术素养")).toBe("暂无记录");
    expect(evidenceOf(draft, "劳动与社会实践")).toBe("暂无记录");
    expect(evidenceOf(draft, "学业水平")).toContain("近 30 天到期并已提交 12 项");
    expect(evidenceOf(draft, "学业水平")).toContain("逾期未交 1 项");
    // The approved feedback is quoted, not rewritten.
    expect(evidenceOf(draft, "学业水平")).toContain("能按要求写出每一步计算过程。");
    expect(evidenceOf(draft, "身心健康")).toContain("出勤 18 天");
    expect(evidenceOf(draft, "身心健康")).toContain("迟到 1 次");
    expect(draft.comment).toContain("Maya");
    expect(draft.comment).toContain("近 30 天到期并已提交 12 项");
    expect(draft.suggestion).toContain("Maya");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnZzpjComment.validate(draft)).toBe(true);
  });

  it("claims nothing the record does not show about handing work in", async () => {
    // The count is of work due in the last 30 days and in the next 30, so it is not called work
    // handed in over the last 30 days; and the platform holds no on-time flag to praise.
    const draft = await comment(BASE);
    const claimed = JSON.stringify({ comment: draft.comment, suggestion: draft.suggestion, dimensions: draft.dimensions });
    expect(claimed).not.toContain("近 30 天提交作业");
    expect(claimed).not.toContain("按时");
    const allIn = await comment({ ...BASE, work: { turnedIn: 12, missing: 0 } });
    expect(allIn.suggestion).toContain("继续保持完成并提交作业");
    expect(allIn.suggestion).not.toContain("按时");
    // The check note says what the count is, and that the platform holds no on-time flag.
    expect(allIn.checkNote).toContain("到期日在近 30 天内和未来 30 天内");
    expect(allIn.checkNote).toContain("平台没有记录是否按时提交");
  });

  it("mentions the approved feedback only when it is shown", async () => {
    // Feedback is quoted inside the 学业水平 evidence; with no work beside it, nothing is shown.
    const noWork = await comment({ ...BASE, work: { turnedIn: 0, missing: 0 } });
    expect(evidenceOf(noWork, "学业水平")).toBe("暂无记录");
    expect(noWork.comment).not.toContain("老师已批准的反馈见下方");
    expect(noWork.checkNote).not.toContain("引用的是老师已批准的反馈原文");
    // Nor when the record is said to cover no dimension at all.
    const notCovered = await comment({ ...BASE, covered: [] });
    expect(evidenceOf(notCovered, "学业水平")).toBe("暂无记录");
    expect(notCovered.comment).not.toContain("老师已批准的反馈见下方");
    expect(notCovered.checkNote).not.toContain("引用的是老师已批准的反馈原文");
    // With work in the record, the feedback is quoted and the comment points to it.
    const shown = await comment(BASE);
    expect(shown.comment).toContain("老师已批准的反馈见下方各维度的记录");
    expect(shown.checkNote).toContain("引用的是老师已批准的反馈原文");
  });

  it("records nothing for a dimension the facts do not cover", async () => {
    const draft = await comment({ ...BASE, covered: [], work: { turnedIn: 0, missing: 0 }, feedback: [], attendance: { days: 0, present: 0, absent: 0, late: 0, excused: 0 } });
    expect(draft.dimensions.every((entry) => entry.evidence === "暂无记录")).toBe(true);
    expect(draft.comment).toContain("还没有提交作业的记录");
    expect(draft.suggestion).toContain("按老师的要求完成并提交作业");
  });

  it("describes the record and never grades, compares or labels the student", async () => {
    const draft = await comment(BASE);
    expect(findFeedbackFlagsZh(draft.comment)).toEqual([]);
    expect(findFeedbackFlagsZh(draft.suggestion)).toEqual([]);
    expect(draft.comment).not.toMatch(/成绩|分数|排名|等级|第\s*\d+\s*名/);
    expect(draft.suggestion).not.toMatch(/成绩|分数|排名|等级/);
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await comment({ ...BASE, notes: "这学期参加了校合唱队。" });
    expect(draft.checkNote).toContain("备注");
    // A note is not evidence: a dimension the record does not cover stays empty.
    expect(evidenceOf(draft, "艺术素养")).toBe("暂无记录");
  });

  it("answers a malformed payload without throwing", async () => {
    for (const draft of [cnZzpjComment.demo({} as never), cnZzpjComment.demo(WRONG), (await comment({ attendance: null, work: "x" }))]) {
      expect(cnZzpjComment.validate(draft)).toBe(true);
      expect(draft.dimensions).toHaveLength(5);
      expect(draft.dimensions.every((entry) => entry.evidence === "暂无记录")).toBe(true);
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnZzpjComment.demo(BASE);
    const entry = draft.dimensions[0];
    expect(cnZzpjComment.validate(undefined)).toBe(false);
    expect(cnZzpjComment.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnZzpjComment.validate({ ...draft, comment: undefined })).toBe(false);
    expect(cnZzpjComment.validate({ ...draft, suggestion: 1 })).toBe(false);
    expect(cnZzpjComment.validate({ ...draft, dimensions: "five" })).toBe(false);
    expect(cnZzpjComment.validate({ ...draft, dimensions: [{ ...entry, evidence: null }] })).toBe(false);
    expect(cnZzpjComment.validate({ ...draft, dimensions: [{ dimension: "思想品德" }] })).toBe(false);
    expect(cnZzpjComment.validate({ ...draft, dimensions: [{ ...entry, extra: 1 }] })).toBe(false);
  });
});

describe("offline exam preparation plan", () => {
  const BASE = {
    topic: "数学中考",
    subject: "Math",
    subjectZh: "数学",
    stage: "初中",
    gradeLevel: 9,
    competencies: ["运算能力"],
    notes: "",
  };
  const plan = (payload: Record<string, unknown>) => run<ExamPrepPlanDraft>("cn_exam_prep_plan", payload);

  it("plans four rounds for the exam the topic names, with the subject's points", async () => {
    const draft = await plan(BASE);
    expect(draft.title).toBe("数学中考备考计划");
    expect(draft.stages).toHaveLength(4);
    expect(draft.stages[0].period).toBe("九年级上学期期末至寒假");
    expect(draft.stages[0].tasks).toHaveLength(3);
    expect(draft.stages[0].check.length).toBeGreaterThan(0);
    expect(draft.points).toContain("函数");
    expect(draft.strategies.length).toBeGreaterThanOrEqual(3);
    expect(draft.wellbeing.length).toBeGreaterThan(0);
    expect(draft.checkNote).toContain("考试说明");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnExamPrepPlan.validate(draft)).toBe(true);
  });

  it("answers a subject or an exam it does not hold in general terms, and says so", async () => {
    const draft = await plan({ ...BASE, topic: "期末考试", subjectZh: "书法", stage: "小学", gradeLevel: 5 });
    expect(draft.title).toBe("书法“期末考试”备考计划");
    expect(draft.stages).toHaveLength(4);
    expect(draft.stages[0].period).toBe("复习初期");
    expect(draft.points).toContain("教材各章节的基础知识");
    expect(draft.wellbeing.length).toBeGreaterThan(0);
    expect(draft.checkNote).toContain("没有收录");
  });

  it("answers a topic naming a subject the bank does not hold in general terms, and says so", async () => {
    // A topic that names a subject is never turned into the class's own subject without a word.
    const draft = await plan({ ...BASE, topic: "音乐中考" });
    expect(draft.title).toBe("音乐中考备考计划");
    expect(draft.points).toContain("教材各章节的基础知识");
    expect(draft.points).not.toContain("函数");
    expect(draft.checkNote).toContain("没有收录");
    expect(draft.checkNote).toContain("音乐");
    expect(draft.checkNote).toContain("数学");
    // A topic that names no subject at all still falls back to the class's subject.
    const fallback = await plan({ ...BASE, topic: "期末考试" });
    expect(fallback.title).toBe("数学中考备考计划");
    expect(fallback.points).toContain("函数");
    expect(fallback.checkNote).not.toContain("没有收录");
  });

  it("follows the subject and the exam the topic names, and says when they differ from the class", async () => {
    const draft = await plan({ ...BASE, topic: "英语高考" });
    expect(draft.title).toBe("英语高考备考计划");
    expect(draft.points).toContain("语法填空");
    expect(draft.stages[0].period).toBe("高三上学期至寒假");
    expect(draft.checkNote).toContain("不同");
    expect(draft.checkNote).toContain("高考");
    // The class's own stage is the fallback when the topic names no exam.
    const senior = await plan({ ...BASE, topic: "数学", stage: "高中", gradeLevel: 12 });
    expect(senior.title).toBe("数学高考备考计划");
    expect(senior.checkNote).not.toContain("请确认");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await plan({ ...BASE, notes: "本班计算题失分较多。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", async () => {
    for (const draft of [cnExamPrepPlan.demo({} as never), cnExamPrepPlan.demo(WRONG), (await plan({ topic: [] }))]) {
      expect(cnExamPrepPlan.validate(draft)).toBe(true);
      expect(draft.stages).toHaveLength(4);
      expect(draft.wellbeing.length).toBeGreaterThan(0);
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnExamPrepPlan.demo(BASE);
    const stage = draft.stages[0];
    expect(cnExamPrepPlan.validate({})).toBe(false);
    expect(cnExamPrepPlan.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnExamPrepPlan.validate({ ...draft, wellbeing: undefined })).toBe(false);
    expect(cnExamPrepPlan.validate({ ...draft, points: "函数" })).toBe(false);
    expect(cnExamPrepPlan.validate({ ...draft, stages: [{ ...stage, tasks: "one" }] })).toBe(false);
    expect(cnExamPrepPlan.validate({ ...draft, stages: [{ ...stage, tasks: [1] }] })).toBe(false);
    expect(cnExamPrepPlan.validate({ ...draft, stages: [{ ...stage, check: 1 }] })).toBe(false);
    expect(cnExamPrepPlan.validate({ ...draft, stages: [{ stage: "第一轮：基础梳理" }] })).toBe(false);
    expect(cnExamPrepPlan.validate({ ...draft, stages: [{ ...stage, extra: 1 }] })).toBe(false);
  });
});

describe("offline exam stress session", () => {
  const stress = (payload: Record<string, unknown>) => run<ExamStressDraft>("cn_exam_stress", payload);

  it("designs a session on the topic the teacher named, and says where to turn", async () => {
    const draft = await stress({ topic: "考前焦虑", notes: "" });
    expect(draft.title).toBe("考前焦虑心理辅导活动设计");
    expect(draft.goals).toHaveLength(3);
    expect(draft.activities.map((entry) => entry.stage)).toContain("呼吸与肌肉放松");
    expect(sum(draft.activities.map((entry) => entry.minutes))).toBe(45);
    expect(draft.techniques.length).toBeGreaterThanOrEqual(3);
    expect(draft.signs.length).toBeGreaterThanOrEqual(3);
    expect(draft.referral).toContain("心理辅导室");
    expect(draft.referral).toContain("专业人员");
    expect(draft.checkNote).toContain("不是诊断");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnExamStress.validate(draft)).toBe(true);
  });

  it("has a session for each of the topics teachers most often name", async () => {
    const topics = ["考前失眠", "考后情绪", "复习疲劳"];
    const seen = new Set<string>();
    for (const topic of topics) {
      const draft = await stress({ topic, notes: "" });
      expect(sum(draft.activities.map((entry) => entry.minutes))).toBe(45);
      expect(draft.referral).toContain("心理辅导室");
      seen.add(JSON.stringify(draft.activities));
    }
    expect(seen.size).toBe(topics.length);
  });

  it("answers a topic it does not hold with a general session, and says so", async () => {
    const draft = await stress({ topic: "社团活动", notes: "" });
    expect(draft.title).toBe("社团活动心理辅导活动设计");
    expect(draft.checkNote).toContain("没有收录");
    expect(draft.referral).toContain("心理辅导室");
  });

  it("diagnoses nothing and names no student", async () => {
    const draft = await stress({ topic: "考前焦虑", notes: "有几位同学说一考试就睡不着。" });
    expect(JSON.stringify(draft)).not.toMatch(/抑郁症|焦虑症|强迫症|恐惧症|诊断为|确诊/);
    expect(JSON.stringify(draft)).not.toContain("有几位同学说一考试就睡不着");
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", async () => {
    for (const draft of [cnExamStress.demo({} as never), cnExamStress.demo(WRONG), (await stress({ topic: 5 }))]) {
      expect(cnExamStress.validate(draft)).toBe(true);
      expect(draft.referral).toContain("心理辅导室");
      expect(sum(draft.activities.map((entry) => entry.minutes))).toBe(45);
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnExamStress.demo({ topic: "考前焦虑", notes: "" });
    const activity = draft.activities[0];
    expect(cnExamStress.validate(undefined)).toBe(false);
    expect(cnExamStress.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnExamStress.validate({ ...draft, referral: undefined })).toBe(false);
    expect(cnExamStress.validate({ ...draft, signs: [1] })).toBe(false);
    expect(cnExamStress.validate({ ...draft, activities: "one" })).toBe(false);
    expect(cnExamStress.validate({ ...draft, activities: [{ ...activity, minutes: "5" }] })).toBe(false);
    expect(cnExamStress.validate({ ...draft, activities: [{ ...activity, minutes: 5.5 }] })).toBe(false);
    expect(cnExamStress.validate({ ...draft, activities: [{ stage: "导入" }] })).toBe(false);
    expect(cnExamStress.validate({ ...draft, activities: [{ ...activity, extra: 1 }] })).toBe(false);
  });
});
