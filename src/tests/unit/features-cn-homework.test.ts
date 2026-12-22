import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { cnHolidayHomework, type HolidayHomeworkDraft } from "@/lib/ai/features/cn/homework/holiday-homework";
import { cnHomeworkQuality, type HomeworkQualityDraft } from "@/lib/ai/features/cn/homework/homework-quality";
import { cnHomeworkReview, type HomeworkReviewDraft } from "@/lib/ai/features/cn/homework/homework-review";
import { cnHomeworkTiered, type HomeworkTieredDraft } from "@/lib/ai/features/cn/homework/homework-tiered";
import { cnHomeworkTime, type HomeworkTimeDraft } from "@/lib/ai/features/cn/homework/homework-time";
import { cnHomeworkWeekly, type HomeworkWeeklyDraft } from "@/lib/ai/features/cn/homework/homework-weekly";
import { cnVariantPractice, type VariantPracticeDraft } from "@/lib/ai/features/cn/homework/variant-practice";
import { cnWrongAnswerAnalysis, type WrongAnswerDraft } from "@/lib/ai/features/cn/homework/wrong-answer-analysis";

const run = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("cn_homework_time", payload)).data as HomeworkTimeDraft;

const BASE = {
  title: "异分母分数加减法练习",
  subjectZh: "数学",
  gradeLevel: 5,
  capMinutes: 60,
  totalMinutes: 7.5,
  questions: [
    { prompt: "1/2 + 1/4 = ?", type: "multiple_choice", points: 1, minutes: 1.5 },
    { prompt: "3/4 − 1/4 = ? 写出计算过程。", type: "short_answer", points: 2, minutes: 2.5 },
  ],
  notes: "",
};

describe("offline homework time estimate", () => {
  it("explains each question and says the total is within the limit", async () => {
    const draft = await run(BASE);
    expect(draft.summary).toContain("7.5");
    expect(draft.summary).toContain("之内");
    expect(draft.items).toHaveLength(2);
    expect(draft.items[0].prompt).toBe("1/2 + 1/4 = ?");
    expect(draft.items[0].basis).toContain("选择题");
    expect(draft.items[1].basis).toContain("填空或简答题");
    expect(draft.advice).toEqual([]);
    expect(draft.checkNote).toContain("估算");
    expect(cnHomeworkTime.validate(draft)).toBe(true);
  });

  it("advises what to change when the total is over the limit", async () => {
    const draft = await run({ ...BASE, totalMinutes: 75 });
    expect(draft.summary).toContain("超过");
    expect(draft.advice.length).toBeGreaterThanOrEqual(2);
  });

  it("says that grades 1 and 2 have no written homework", async () => {
    const draft = await run({ ...BASE, gradeLevel: 2, capMinutes: 0, totalMinutes: 5 });
    expect(draft.summary).toContain("不布置书面家庭作业");
  });

  it("says when no limit is set for the stage", async () => {
    const draft = await run({ ...BASE, gradeLevel: 11, capMinutes: null });
    expect(draft.summary).toContain("没有规定");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnHomeworkTime.demo({ questions: "none" } as never);
    expect(cnHomeworkTime.validate(draft)).toBe(true);
    expect(draft.items).toEqual([]);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnHomeworkTime.demo(BASE);
    expect(cnHomeworkTime.validate(undefined)).toBe(false);
    expect(cnHomeworkTime.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnHomeworkTime.validate({ ...draft, items: [{ prompt: "p" }] })).toBe(false);
  });
});

/* ------------------------------------------------------- tiered homework */

const tiered = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("cn_homework_tiered", payload)).data as HomeworkTieredDraft;

const TOPIC = {
  topic: "异分母分数加减法",
  subject: "Math",
  subjectZh: "数学",
  stage: "小学",
  gradeLevel: 5,
  competencies: ["运算能力"],
  notes: "",
};

describe("offline tiered homework", () => {
  it("gives three sets of tasks for a topic the bank holds", async () => {
    const draft = await tiered(TOPIC);
    expect(draft.title).toContain("异分母分数加减法");
    expect(draft.basic.length).toBeGreaterThanOrEqual(2);
    expect(draft.intermediate.length).toBeGreaterThanOrEqual(2);
    expect(draft.extension.length).toBeGreaterThanOrEqual(1);
    expect(draft.basic.join("")).toContain("通分");
    expect(draft.assessment).toContain("基础");
    expect(draft.checkNote).toContain("不是对学生的分层");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnHomeworkTiered.validate(draft)).toBe(true);
  });

  it("never names a tier as a label for a student", async () => {
    const draft = await tiered(TOPIC);
    const text = JSON.stringify(draft);
    expect(text).not.toContain("基础层");
    expect(text).not.toContain("提高层");
    expect(text).not.toContain("层学生");
  });

  it("composes a general answer for a topic the bank does not hold", async () => {
    const draft = await tiered({ ...TOPIC, topic: "量子纠缠入门" });
    expect(draft.basic.join("")).toContain("量子纠缠入门");
    expect(draft.intermediate.join("")).toContain("量子纠缠入门");
    expect(draft.checkNote).toContain("没有收录这个主题");
  });

  it("says that grades 1 and 2 have no written homework", async () => {
    const draft = await tiered({ ...TOPIC, gradeLevel: 2 });
    expect(draft.checkNote).toContain("不布置书面家庭作业");
  });

  it("says that the notes cannot be used", async () => {
    const draft = await tiered({ ...TOPIC, notes: "班里有一名学生需要更多时间。" });
    expect(draft.checkNote).toContain("无法使用您填写的备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnHomeworkTiered.demo({ topic: 5 } as never);
    expect(cnHomeworkTiered.validate(draft)).toBe(true);
    expect(draft.basic.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnHomeworkTiered.demo(TOPIC);
    expect(cnHomeworkTiered.validate(undefined)).toBe(false);
    expect(cnHomeworkTiered.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnHomeworkTiered.validate({ ...draft, basic: undefined })).toBe(false);
    expect(cnHomeworkTiered.validate({ ...draft, basic: "x" })).toBe(false);
    expect(cnHomeworkTiered.validate({ ...draft, basic: [1] })).toBe(false);
    expect(cnHomeworkTiered.validate({ ...draft, title: 1 })).toBe(false);
  });
});

/* ------------------------------------------------------- weekly homework */

const weekly = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("cn_homework_weekly", payload)).data as HomeworkWeeklyDraft;

const WEEK = { ...TOPIC, capMinutes: 60, otherMinutes: 30, availableMinutes: 30 };
const DAYS = ["星期一", "星期二", "星期三", "星期四", "星期五"];

describe("offline weekly homework plan", () => {
  it("plans Monday to Friday inside what the subject may still set", async () => {
    const draft = await weekly(WEEK);
    expect(draft.days.map((day) => day.day)).toEqual(DAYS);
    for (const day of draft.days) {
      expect(day.minutes).toBeLessThanOrEqual(30);
      expect(day.totalMinutes).toBe(day.minutes + 30);
      expect(day.withinCap).toBe(true);
      expect(day.content.length).toBeGreaterThan(0);
    }
    expect(draft.advice.length).toBeGreaterThan(0);
    expect(draft.checkNote).toContain("估算");
    expect(cnHomeworkWeekly.validate(draft)).toBe(true);
  });

  it("keeps the plan inside the limit when little is left", async () => {
    const draft = await weekly({ ...WEEK, otherMinutes: 55, availableMinutes: 5 });
    expect(draft.days.every((day) => day.minutes <= 5)).toBe(true);
    expect(draft.advice.join("")).toContain("5 分钟");
  });

  it("turns the week into practice done in school when nothing is left", async () => {
    const draft = await weekly({ ...WEEK, gradeLevel: 2, capMinutes: 0, otherMinutes: 0, availableMinutes: 0 });
    expect(draft.days.every((day) => day.minutes === 0)).toBe(true);
    expect(draft.days[0].content).toContain("校内");
    expect(draft.advice.join("")).toContain("不布置书面家庭作业");
  });

  it("says when other subjects have already gone over the limit", async () => {
    const draft = await weekly({ ...WEEK, otherMinutes: 90, availableMinutes: 0 });
    expect(draft.days.every((day) => day.withinCap === false)).toBe(true);
    expect(draft.advice.join("")).toContain("超过了");
  });

  it("marks every day as within the limit when no limit is set", async () => {
    const draft = await weekly({ ...WEEK, gradeLevel: 11, capMinutes: null, availableMinutes: null });
    expect(draft.days.every((day) => day.withinCap)).toBe(true);
    expect(draft.advice.join("")).toContain("没有规定");
  });

  it("composes a general week for a topic the bank does not hold", async () => {
    const draft = await weekly({ ...WEEK, topic: "量子纠缠入门" });
    expect(draft.days[0].content).toContain("量子纠缠入门");
    expect(draft.checkNote).toContain("没有收录这个主题");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnHomeworkWeekly.demo({ days: "none", availableMinutes: 7.5 } as never);
    expect(cnHomeworkWeekly.validate(draft)).toBe(true);
    expect(draft.days).toHaveLength(5);
    expect(Number.isInteger(draft.days[0].minutes)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnHomeworkWeekly.demo(WEEK);
    expect(cnHomeworkWeekly.validate(undefined)).toBe(false);
    expect(cnHomeworkWeekly.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnHomeworkWeekly.validate({ ...draft, advice: "x" })).toBe(false);
    expect(cnHomeworkWeekly.validate({ ...draft, days: [{ day: "星期一" }] })).toBe(false);
    expect(cnHomeworkWeekly.validate({ ...draft, days: [{ ...draft.days[0], minutes: 1.5 }] })).toBe(false);
    expect(cnHomeworkWeekly.validate({ ...draft, days: [{ ...draft.days[0], withinCap: "yes" }] })).toBe(false);
    expect(cnHomeworkWeekly.validate({ ...draft, days: [{ ...draft.days[0], extra: 1 }] })).toBe(false);
  });
});

/* ------------------------------------------------------- quality check */

const quality = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("cn_homework_quality", payload)).data as HomeworkQualityDraft;

const QUALITY = {
  title: "异分母分数加减法练习",
  subjectZh: "数学",
  gradeLevel: 5,
  capMinutes: 60,
  totalMinutes: 7.5,
  questions: [
    { prompt: "1/2 + 1/4 = ?", type: "multiple_choice", points: 1, options: ["3/4", "2/6"], hint: "把 1/2 化成四分之几。", hasExplanation: true },
    { prompt: "3/4 − 1/4 = ? 写出计算过程。", type: "short_answer", points: 2, options: [], hint: "分母相同，分子相减。", hasExplanation: false },
  ],
  ruleIssues: [
    {
      prompt: "3/4 − 1/4 = ? 写出计算过程。",
      kind: "表述" as const,
      note: "这道题没有解析，学生订正时没有依据。",
      suggestion: "补一句解析，说明为什么是这个答案。",
    },
  ],
  notes: "",
};

describe("offline homework quality check", () => {
  it("keeps what the rule check found and says what is already good", async () => {
    const draft = await quality(QUALITY);
    expect(draft.overall).toContain("2 道题");
    expect(draft.overall).toContain("7.5");
    expect(draft.overall).toContain("之内");
    expect(draft.issues).toEqual(QUALITY.ruleIssues);
    expect(draft.strengths.join("")).toContain("没有发现完全重复的题目");
    expect(draft.checkNote).toContain("规则检查只能发现最明显的问题");
    expect(cnHomeworkQuality.validate(draft)).toBe(true);
  });

  it("says when the total is over the limit", async () => {
    const draft = await quality({ ...QUALITY, totalMinutes: 75 });
    expect(draft.overall).toContain("超过了");
  });

  it("says that grades 1 and 2 have no written homework", async () => {
    const draft = await quality({ ...QUALITY, gradeLevel: 2, capMinutes: 0 });
    expect(draft.overall).toContain("不布置书面家庭作业");
  });

  it("drops a rule issue that is not in the shape a draft uses", () => {
    const draft = cnHomeworkQuality.demo({
      ...QUALITY,
      ruleIssues: [{ prompt: "p", kind: "看不懂", note: "n", suggestion: "s" }, "nonsense", null],
    } as never);
    expect(cnHomeworkQuality.validate(draft)).toBe(true);
    expect(draft.issues).toEqual([]);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnHomeworkQuality.demo({ questions: "none", ruleIssues: "none" } as never);
    expect(cnHomeworkQuality.validate(draft)).toBe(true);
    expect(draft.issues).toEqual([]);
    expect(draft.strengths.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnHomeworkQuality.demo(QUALITY);
    expect(cnHomeworkQuality.validate(undefined)).toBe(false);
    expect(cnHomeworkQuality.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnHomeworkQuality.validate({ ...draft, strengths: "x" })).toBe(false);
    expect(cnHomeworkQuality.validate({ ...draft, issues: [{ ...draft.issues[0], kind: "看不懂" }] })).toBe(false);
    expect(cnHomeworkQuality.validate({ ...draft, issues: [{ ...draft.issues[0], extra: 1 }] })).toBe(false);
    expect(cnHomeworkQuality.validate({ ...draft, issues: [{ prompt: "p" }] })).toBe(false);
  });
});

/* ------------------------------------------------------- wrong answers */

const wrongAnswers = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("cn_wrong_answer_analysis", payload)).data as WrongAnswerDraft;

const WRONG = {
  question: "计算 1/2 + 1/4，写出过程。",
  wrongAnswers: "2/6\n2/5",
  subjectZh: "数学",
  gradeLevel: 5,
  stage: "小学",
  notes: "",
};

const KINDS = ["知识性错误", "方法性错误", "审题失误", "计算失误", "习惯性错误"];

describe("offline wrong-answer analysis", () => {
  it("names the error the wrong answers show", async () => {
    const draft = await wrongAnswers(WRONG);
    expect(draft.causes.length).toBeGreaterThanOrEqual(2);
    expect(draft.causes[0].kind).toBe("知识性错误");
    expect(draft.causes[0].evidence).toContain("2/6");
    expect(draft.causes[0].evidence).toContain("分别相加");
    expect(draft.correction.join("")).toContain("订正");
    expect(draft.teaching.join("")).toContain("通分");
    expect(draft.followUp.length).toBeGreaterThan(0);
    expect(draft.checkNote).toContain("不是对这次错答的判定");
    expect(cnWrongAnswerAnalysis.validate(draft)).toBe(true);
  });

  it("uses a known kind of error and a word for how common it is, never a number", async () => {
    const draft = await wrongAnswers(WRONG);
    for (const cause of draft.causes) {
      expect(KINDS).toContain(cause.kind);
      expect(cause.share).toMatch(/^[^\d]+$/);
      expect(cause.sign.length).toBeGreaterThan(0);
      expect(cause.evidence.length).toBeGreaterThan(0);
    }
  });

  it("says so when no wrong answers were given", async () => {
    const draft = await wrongAnswers({ ...WRONG, wrongAnswers: "" });
    expect(draft.causes[0].evidence).toContain("没有提供错答");
  });

  it("gives general advice for a question the bank does not hold", async () => {
    const draft = await wrongAnswers({ ...WRONG, question: "简述光合作用的意义。", wrongAnswers: "不知道" });
    expect(draft.causes[0].evidence).toContain("“不知道”");
    expect(draft.teaching.join("")).toContain("基本概念");
    expect(draft.checkNote).toContain("AI 草稿");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnWrongAnswerAnalysis.demo({ question: 7, wrongAnswers: 9 } as never);
    expect(cnWrongAnswerAnalysis.validate(draft)).toBe(true);
    expect(draft.causes.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnWrongAnswerAnalysis.demo(WRONG);
    expect(cnWrongAnswerAnalysis.validate(undefined)).toBe(false);
    expect(cnWrongAnswerAnalysis.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnWrongAnswerAnalysis.validate({ ...draft, causes: "x" })).toBe(false);
    expect(cnWrongAnswerAnalysis.validate({ ...draft, causes: [{ kind: "知识性错误" }] })).toBe(false);
    expect(cnWrongAnswerAnalysis.validate({ ...draft, causes: [{ ...draft.causes[0], share: 3 }] })).toBe(false);
    expect(cnWrongAnswerAnalysis.validate({ ...draft, correction: [1] })).toBe(false);
  });
});

/* ------------------------------------------------------- variants */

const variants = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("cn_variant_practice", payload)).data as VariantPracticeDraft;

const QUESTION = { question: "计算 1/2 + 1/4，写出过程。", subjectZh: "数学", gradeLevel: 5, stage: "小学", notes: "" };

describe("offline varied practice", () => {
  it("gives variants with answers and steps for a question the bank holds", async () => {
    const draft = await variants(QUESTION);
    expect(draft.title).toContain("分数");
    expect(draft.variants.length).toBeGreaterThanOrEqual(3);
    for (const variant of draft.variants) {
      expect(variant.prompt.length).toBeGreaterThan(0);
      expect(variant.change.length).toBeGreaterThan(0);
      expect(variant.answer.length).toBeGreaterThan(0);
      expect(variant.steps.length).toBeGreaterThan(0);
      expect(["基础", "提高", "拓展"]).toContain(variant.level);
    }
    expect(draft.checkNote).toContain("先做一遍");
    expect(cnVariantPractice.validate(draft)).toBe(true);
  });

  it("names the directions a variant can take when the bank does not hold the question", async () => {
    const draft = await variants({ ...QUESTION, question: "简述光合作用的意义。" });
    expect(draft.variants).toHaveLength(3);
    expect(draft.variants[0].prompt).toContain("换数据");
    expect(draft.variants[0].answer).toContain("无法计算");
    expect(draft.checkNote).toContain("无法给出变式的具体题目和答案");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnVariantPractice.demo({ question: 7 } as never);
    expect(cnVariantPractice.validate(draft)).toBe(true);
    expect(draft.variants).toHaveLength(3);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnVariantPractice.demo(QUESTION);
    expect(cnVariantPractice.validate(undefined)).toBe(false);
    expect(cnVariantPractice.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnVariantPractice.validate({ ...draft, variants: [{ prompt: "p" }] })).toBe(false);
    expect(cnVariantPractice.validate({ ...draft, variants: [{ ...draft.variants[0], steps: "x" }] })).toBe(false);
    expect(cnVariantPractice.validate({ ...draft, variants: [{ ...draft.variants[0], steps: [1] }] })).toBe(false);
  });
});

/* ------------------------------------------------------- holiday homework */

const holiday = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("cn_holiday_homework", payload)).data as HolidayHomeworkDraft;

describe("offline holiday practice homework", () => {
  it("gives tasks with a product, criteria and minutes for a holiday the bank holds", async () => {
    const draft = await holiday({ ...TOPIC, topic: "暑假" });
    expect(draft.title).toContain("暑假");
    expect(draft.tasks.length).toBeGreaterThanOrEqual(2);
    for (const task of draft.tasks) {
      expect(task.product.length).toBeGreaterThan(0);
      expect(task.criteria.length).toBeGreaterThan(0);
      expect(Number.isInteger(task.minutes)).toBe(true);
    }
    expect(draft.safety.join("")).toContain("游泳");
    expect(draft.familyNote.length).toBeGreaterThan(0);
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnHolidayHomework.validate(draft)).toBe(true);
  });

  it("sets no written task for grades 1 and 2, and says so", async () => {
    const draft = await holiday({ ...TOPIC, topic: "暑假", gradeLevel: 2 });
    expect(draft.tasks.every((task) => task.product.includes("口头") || task.product.includes("照片"))).toBe(true);
    const texts = draft.tasks.map((task) => task.task).join("");
    expect(texts).not.toContain("写成一段话");
    expect(texts).not.toContain("写下");
    expect(draft.checkNote).toContain("没有书面练习");
    expect(draft.familyNote).toContain("不需要写下来");
  });

  it("builds practice tasks from the bank when the topic is a school topic", async () => {
    const draft = await holiday({ ...TOPIC, topic: "异分母分数加减法" });
    expect(draft.tasks[0].task).toContain("分数");
    expect(draft.tasks.length).toBe(3);
  });

  it("composes a general answer for a theme the bank does not hold", async () => {
    const draft = await holiday({ ...TOPIC, topic: "社区调查" });
    expect(draft.tasks[0].task).toContain("社区调查");
    expect(draft.checkNote).toContain("没有收录这个主题");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnHolidayHomework.demo({ topic: 5, gradeLevel: "two" } as never);
    expect(cnHolidayHomework.validate(draft)).toBe(true);
    expect(draft.tasks.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnHolidayHomework.demo({ ...TOPIC, topic: "暑假" });
    expect(cnHolidayHomework.validate(undefined)).toBe(false);
    expect(cnHolidayHomework.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnHolidayHomework.validate({ ...draft, safety: "x" })).toBe(false);
    expect(cnHolidayHomework.validate({ ...draft, tasks: [{ task: "t" }] })).toBe(false);
    expect(cnHolidayHomework.validate({ ...draft, tasks: [{ ...draft.tasks[0], minutes: 1.5 }] })).toBe(false);
    expect(cnHolidayHomework.validate({ ...draft, tasks: [{ ...draft.tasks[0], criteria: "x" }] })).toBe(false);
  });
});

/* ------------------------------------------------------- review script */

const review = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("cn_homework_review", payload)).data as HomeworkReviewDraft;

const REVIEW = {
  title: "Equivalent fractions",
  subjectZh: "数学",
  gradeLevel: 5,
  questions: [
    { prompt: "Which fraction is equivalent to 2/3?", correctRate: 0.55, commonWrong: ["3/6", "2/6"] },
    { prompt: "Which fraction is equivalent to 3/4?", correctRate: 0.8, commonWrong: ["4/8"] },
    { prompt: "Write 5/10 in simplest form.", correctRate: null, commonWrong: [] },
  ],
  notes: "",
};

describe("offline homework review script", () => {
  it("focuses on the weak questions and names the common wrong answers", async () => {
    const draft = await review(REVIEW);
    expect(draft.focus.join("")).toContain("2/3");
    expect(draft.focus.join("")).toContain("55%");
    expect(draft.focus.join("")).toContain("需要教师自己判读");
    expect(draft.errors).toHaveLength(2);
    expect(draft.errors[0].error).toContain("3/6");
    expect(draft.errors[0].cause).toContain("可能是");
    expect(draft.errors[0].fix.length).toBeGreaterThan(0);
    expect(draft.practice.length).toBeGreaterThan(0);
    expect(draft.checkNote).toContain("70%");
    expect(cnHomeworkReview.validate(draft)).toBe(true);
  });

  it("times the lesson as one class period", async () => {
    const draft = await review(REVIEW);
    expect(draft.flow.map((step) => step.stage).length).toBe(4);
    expect(draft.flow.reduce((sum, step) => sum + step.minutes, 0)).toBe(40);
    for (const step of draft.flow) expect(Number.isInteger(step.minutes)).toBe(true);
  });

  it("says the class has done well when no question is weak", async () => {
    const draft = await review({ ...REVIEW, questions: [{ prompt: "p", correctRate: 0.9, commonWrong: [] }] });
    expect(draft.focus.join("")).toContain("整体掌握较好");
    expect(draft.errors).toEqual([]);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnHomeworkReview.demo({ questions: "none" } as never);
    expect(cnHomeworkReview.validate(draft)).toBe(true);
    expect(draft.focus.length).toBeGreaterThan(0);
    expect(draft.flow.length).toBe(4);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnHomeworkReview.demo(REVIEW);
    expect(cnHomeworkReview.validate(undefined)).toBe(false);
    expect(cnHomeworkReview.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnHomeworkReview.validate({ ...draft, focus: "x" })).toBe(false);
    expect(cnHomeworkReview.validate({ ...draft, errors: [{ error: "e" }] })).toBe(false);
    expect(cnHomeworkReview.validate({ ...draft, flow: [{ ...draft.flow[0], minutes: 1.5 }] })).toBe(false);
  });
});
