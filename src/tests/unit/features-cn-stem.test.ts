import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { cnCalculationFormat, type CalculationFormatDraft } from "@/lib/ai/features/cn/stem/calculation-format";
import { cnConceptMap, type ConceptMapDraft } from "@/lib/ai/features/cn/stem/concept-map";
import { cnFormulaCards, type FormulaCardsDraft } from "@/lib/ai/features/cn/stem/formula-cards";
import { cnMathModeling, type MathModelingDraft } from "@/lib/ai/features/cn/stem/math-modeling";
import { cnMathSolutions, type MathSolutionsDraft } from "@/lib/ai/features/cn/stem/math-solutions";
import { cnQuestionTypes, type QuestionTypesDraft } from "@/lib/ai/features/cn/stem/question-types";
import { cnSciencePhenomenon, type SciencePhenomenonDraft } from "@/lib/ai/features/cn/stem/science-phenomenon";

/**
 * The offline answers of the maths and science tools: a topic the bank holds,
 * a topic it does not, a malformed payload, and the shapes the validators
 * turn away.
 */

const CLASS = { subject: "Math", subjectZh: "数学", gradeLevel: 5, stage: "小学", competencies: ["运算能力", "几何直观"], notes: "" };

const QUESTION = {
  question: "甲、乙两车同时从相距 240 千米的两地相向开出，甲车每小时行 60 千米，乙车每小时行 40 千米，几小时后两车相遇？",
  wrongAnswers: "240 ÷ (60 − 40) = 6（小时）",
  ...CLASS,
};

describe("offline solutions to one problem", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_math_solutions", payload)).data as MathSolutionsDraft;

  it("gives the usual solutions of the kind of problem, and says to work each one through", async () => {
    const draft = await run(QUESTION);
    expect(draft.problem).toContain("相遇");
    expect(draft.solutions).toHaveLength(3);
    expect(draft.methods).toContain("方程思想");
    expect(draft.methods).toContain("数形结合");
    expect(draft.solutions.every((solution) => solution.steps.length >= 2 && solution.key.length > 0)).toBe(true);
    // The wrong answers the teacher typed are carried into the pitfalls.
    expect(draft.pitfalls.some((entry) => entry.includes("240 ÷ (60 − 40)"))).toBe(true);
    expect(draft.checkNote).toContain("逐步算一遍");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnMathSolutions.validate(draft)).toBe(true);
  });

  it("gives general routes for a kind of problem it does not hold, and says so", async () => {
    const draft = await run({ ...QUESTION, question: "一袋糖果有 40 颗，吃掉 15 颗，还剩多少颗？", wrongAnswers: "" });
    expect(draft.solutions.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("没有收录");
    expect(draft.pitfalls.every((entry) => !entry.includes("错误答案"))).toBe(true);
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await run({ ...QUESTION, notes: "班里有一半学生用了速度差。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("states the key of a catch-up problem: the faster one has walked exactly the gap more", async () => {
    const draft = await run({
      ...QUESTION,
      question: "甲、乙两人同向出发，甲每小时行 60 千米，乙每小时行 40 千米，出发时相距 30 千米，几小时后甲追上乙？",
      wrongAnswers: "",
    });
    const keys = draft.solutions.map((solution) => solution.key);
    expect(keys.some((key) => key.includes("快者比慢者多走的路程，正好是出发时相距的距离"))).toBe(true);
    expect(keys.every((key) => !key.includes("路程相等"))).toBe(true);
  });

  it("works the assumption route of a sum-and-multiple problem through to the smaller quantity", async () => {
    const draft = await run({ ...QUESTION, question: "甲、乙两数的和是 60，甲数是乙数的 2 倍，两个数各是多少？", wrongAnswers: "" });
    const steps = draft.solutions.flatMap((solution) => solution.steps);
    // 和 = 60, 倍数 = 2: 假设都是较小量时和是 2 × 较小量, 差 60 − 2 × 较小量 =（2 − 1）个较小量.
    expect(steps.some((step) => step.includes("较小量 = 差 ÷（倍数 − 1）") && step.includes("较大量 = 较小量 × 倍数"))).toBe(true);
    expect(steps.every((step) => !step.includes("求出另一个量"))).toBe(true);
  });

  it("gives the baseline route of an average as the baseline plus the mean of the differences", async () => {
    const draft = await run({ ...QUESTION, question: "四次测验的成绩是 80 分、85 分、90 分、95 分，平均成绩是多少分？", wrongAnswers: "" });
    const steps = draft.solutions.flatMap((solution) => solution.steps);
    expect(steps.some((step) => step.includes("平均数 = 基准数 + 各数与基准数之差的和 ÷ 个数"))).toBe(true);
    expect(steps.every((step) => !step.includes("每个数据都等于基准数"))).toBe(true);
  });

  it("solves an equation with the properties of equality for a primary class, and with 移项 for a junior one", async () => {
    const question = "解方程 3x + 5 = 20";
    const primary = await run({ ...QUESTION, question, stage: "小学", wrongAnswers: "" });
    expect(primary.solutions.some((solution) => solution.key.includes("等式两边同时做同样的运算"))).toBe(true);
    expect(JSON.stringify(primary)).not.toContain("移项");
    const junior = await run({ ...QUESTION, question, stage: "初中", wrongAnswers: "" });
    expect(junior.solutions.some((solution) => solution.idea.includes("移项"))).toBe(true);
    expect(cnMathSolutions.validate(primary)).toBe(true);
    expect(cnMathSolutions.validate(junior)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnMathSolutions.demo({} as never);
    expect(cnMathSolutions.validate(draft)).toBe(true);
    expect(draft.solutions.length).toBeGreaterThanOrEqual(2);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnMathSolutions.demo(QUESTION);
    expect(cnMathSolutions.validate(undefined)).toBe(false);
    expect(cnMathSolutions.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnMathSolutions.validate({ ...draft, methods: "方程思想" })).toBe(false);
    expect(cnMathSolutions.validate({ ...draft, problem: undefined })).toBe(false);
    expect(cnMathSolutions.validate({ ...draft, solutions: [{ idea: "a", steps: "b", key: "c" }] })).toBe(false);
    expect(cnMathSolutions.validate({ ...draft, solutions: [{ idea: "a", steps: ["b"], key: "c", extra: 1 }] })).toBe(false);
    expect(cnMathSolutions.validate({ ...draft, solutions: [{ idea: "a", steps: [1], key: "c" }] })).toBe(false);
  });
});

describe("offline mathematical modelling project", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_math_modeling", payload)).data as MathModelingDraft;

  it("gives a project for a topic it holds, with steps, product, criteria and materials", async () => {
    const draft = await run({ ...CLASS, topic: "校园菜园规划" });
    expect(draft.title).toContain("种植区");
    expect(draft.steps.map((entry) => entry.step)).toEqual(["提出问题", "收集数据", "建立模型", "求解与验证", "成果展示"]);
    expect(draft.criteria.length).toBeGreaterThanOrEqual(3);
    expect(draft.materials.length).toBeGreaterThanOrEqual(3);
    expect(draft.checkNote).toContain("安全");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnMathModeling.validate(draft)).toBe(true);
  });

  it("builds a general project from a topic it does not hold, and says so", async () => {
    const draft = await run({ ...CLASS, topic: "学校门口的交通疏导" });
    expect(draft.title).toContain("学校门口的交通疏导");
    expect(draft.checkNote).toContain("没有收录");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnMathModeling.demo({} as never);
    expect(cnMathModeling.validate(draft)).toBe(true);
    expect(draft.steps).toHaveLength(5);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnMathModeling.demo({ ...CLASS, topic: "校园菜园规划" });
    expect(cnMathModeling.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnMathModeling.validate({ ...draft, criteria: "一条" })).toBe(false);
    expect(cnMathModeling.validate({ ...draft, steps: [{ step: "提出问题" }] })).toBe(false);
    expect(cnMathModeling.validate({ ...draft, steps: [{ step: "提出问题", content: "写清楚", extra: 1 }] })).toBe(false);
  });
});

describe("offline knowledge structure", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_concept_map", payload)).data as ConceptMapDraft;

  it("gives an indented outline, the relations, examples and confusable pairs", async () => {
    const draft = await run({ ...CLASS, topic: "分数" });
    expect(draft.title).toContain("分数");
    expect(draft.outline[0]).toBe("分数");
    // Every line below the first starts with two spaces for each level it is below the first.
    expect(draft.outline.slice(1).every((line) => line.startsWith("  ") && (line.length - line.trimStart().length) % 2 === 0)).toBe(true);
    expect(draft.relations.length).toBeGreaterThanOrEqual(3);
    expect(draft.relations.every((entry) => entry.concept.length > 0 && entry.note.length > 0)).toBe(true);
    expect(draft.examples.length).toBeGreaterThanOrEqual(2);
    expect(draft.confusions.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("教材");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnConceptMap.validate(draft)).toBe(true);
  });

  it("gives a general framework for a topic it does not hold, and says so", async () => {
    const draft = await run({ ...CLASS, topic: "校运会" });
    expect(draft.title).toContain("校运会");
    expect(draft.outline[0]).toBe("校运会");
    expect(draft.checkNote).toContain("没有收录");
  });

  it("does not answer a topic about another kind of function with the structure of 一次函数", async () => {
    for (const topic of ["二次函数", "函数"]) {
      const draft = await run({ ...CLASS, topic });
      expect(draft.title).toContain(topic);
      expect(draft.title).not.toContain("一次函数");
      expect(draft.checkNote).toContain("没有收录");
    }
    const inverse = await run({ ...CLASS, topic: "反比例函数" });
    expect(inverse.title).toBe("反比例函数的知识结构");
    expect(inverse.checkNote).not.toContain("没有收录");
    expect(inverse.outline.some((line) => line.includes("y = k ÷ x"))).toBe(true);
    expect(cnConceptMap.validate(inverse)).toBe(true);
    expect((await run({ ...CLASS, topic: "一次函数" })).title).toBe("一次函数的知识结构");
  });

  it("works an equation with the properties of equality for a primary class, and with 移项 for a junior one", async () => {
    const primary = await run({ ...CLASS, topic: "方程", stage: "小学" });
    expect(primary.outline.some((line) => line.includes("等式的性质"))).toBe(true);
    expect(JSON.stringify(primary)).not.toContain("移项");
    const junior = await run({ ...CLASS, topic: "方程", stage: "初中" });
    expect(JSON.stringify(junior)).toContain("移项");
    expect(cnConceptMap.validate(primary)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnConceptMap.demo({} as never);
    expect(cnConceptMap.validate(draft)).toBe(true);
    expect(draft.outline[0]).toBe("本主题");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnConceptMap.demo({ ...CLASS, topic: "分数" });
    expect(cnConceptMap.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnConceptMap.validate({ ...draft, outline: "分数" })).toBe(false);
    expect(cnConceptMap.validate({ ...draft, relations: [{ concept: "通分" }] })).toBe(false);
    expect(cnConceptMap.validate({ ...draft, relations: [{ concept: "通分", relation: "x", note: "y", extra: 1 }] })).toBe(false);
  });
});

describe("offline formula cards", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_formula_cards", payload)).data as FormulaCardsDraft;

  it("gives cards with the expression, its conditions, the pitfalls, a memory aid and a worked example", async () => {
    const draft = await run({ ...CLASS, topic: "圆的周长与面积" });
    expect(draft.cards).toHaveLength(2);
    expect(draft.cards.map((card) => card.name)).toEqual(["圆的周长", "圆的面积"]);
    expect(draft.cards.every((card) => card.expression.length > 0 && card.conditions.length > 0 && card.example.length > 0)).toBe(true);
    expect(draft.cards[0].expression).toContain("2πr");
    expect(draft.cards[1].conditions).toContain("直径");
    expect(draft.checkNote).toContain("教材");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnFormulaCards.validate(draft)).toBe(true);
  });

  it("holds the formulas of the other topics too", async () => {
    const names = await Promise.all(
      ["勾股定理", "乘法分配律", "相遇问题", "一元一次方程", "一次函数", "速度", "密度", "欧姆定律", "压强", "浮力", "杠杆", "功和功率", "牛顿第二定律"].map(
        async (topic) => (await run({ ...CLASS, topic })).cards.map((card) => card.name),
      ),
    );
    expect(names.flat().length).toBeGreaterThanOrEqual(15);
    expect(names.flat()).toContain("勾股定理");
    expect(names.flat()).toContain("乘法分配律");
    expect(names.flat()).toContain("牛顿第二定律");
  });

  it("gives a card to be filled in for a topic it does not hold, and says so", async () => {
    const draft = await run({ ...CLASS, topic: "二次根式" });
    expect(draft.cards).toHaveLength(1);
    expect(draft.checkNote).toContain("没有收录");
  });

  it("does not answer a topic about another kind of function with the cards of 一次函数", async () => {
    for (const topic of ["二次函数", "函数"]) {
      const draft = await run({ ...CLASS, topic });
      expect(draft.title).toContain(topic);
      expect(draft.title).not.toContain("一次函数");
      expect(draft.checkNote).toContain("没有收录");
    }
    const inverse = await run({ ...CLASS, topic: "反比例函数" });
    expect(inverse.title).toBe("反比例函数的公式卡片");
    expect(inverse.checkNote).not.toContain("没有收录");
    expect(inverse.cards.map((card) => card.name)).toEqual(["反比例函数", "反比例函数的图像与性质"]);
    expect(cnFormulaCards.validate(inverse)).toBe(true);
    expect((await run({ ...CLASS, topic: "一次函数" })).title).toBe("一次函数的公式卡片");
  });

  it("works an equation with the properties of equality for a primary class, and with 移项 for a junior one", async () => {
    const primary = await run({ ...CLASS, topic: "方程", stage: "小学" });
    expect(primary.cards.some((card) => card.name === "等式的性质")).toBe(true);
    expect(JSON.stringify(primary)).not.toContain("移项");
    const junior = await run({ ...CLASS, topic: "方程", stage: "初中" });
    expect(JSON.stringify(junior)).toContain("移项");
    expect(cnFormulaCards.validate(primary)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnFormulaCards.demo({} as never);
    expect(cnFormulaCards.validate(draft)).toBe(true);
    expect(draft.cards).toHaveLength(1);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnFormulaCards.demo({ ...CLASS, topic: "圆的周长与面积" });
    expect(cnFormulaCards.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnFormulaCards.validate({ ...draft, cards: "一张" })).toBe(false);
    expect(cnFormulaCards.validate({ ...draft, cards: [{ name: "圆的周长" }] })).toBe(false);
    expect(cnFormulaCards.validate({ ...draft, cards: [{ ...draft.cards[0], expression: 2 }] })).toBe(false);
  });
});

describe("offline science in daily life", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_science_phenomenon", payload)).data as SciencePhenomenonDraft;

  it("gives phenomena with the principle, the application and an opener, with questions and misconceptions", async () => {
    const draft = await run({ ...CLASS, subject: "Science", subjectZh: "科学", topic: "光的折射与反射" });
    expect(draft.phenomena).toHaveLength(3);
    expect(draft.phenomena.every((entry) => entry.principle.length > 0 && entry.application.length > 0 && entry.opener.length > 0)).toBe(true);
    expect(draft.questions.length).toBeGreaterThanOrEqual(2);
    expect(draft.misconceptions.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("科学原理");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnSciencePhenomenon.validate(draft)).toBe(true);
  });

  it("holds the other topics of the subject too", async () => {
    const titles = await Promise.all(
      ["声音", "物态变化", "密度与浮力", "压强", "电路", "能量", "天气与气候", "生态系统", "植物与动物", "物质的变化"].map(
        async (topic) => (await run({ ...CLASS, topic })).title,
      ),
    );
    expect(new Set(titles).size).toBe(titles.length);
    expect(titles).toContain("物态变化");
  });

  it("gives a framework for a topic it does not hold, and says so", async () => {
    const draft = await run({ ...CLASS, topic: "岩石与矿物" });
    expect(draft.phenomena.length).toBeGreaterThanOrEqual(1);
    expect(draft.checkNote).toContain("没有收录");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnSciencePhenomenon.demo({} as never);
    expect(cnSciencePhenomenon.validate(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnSciencePhenomenon.demo({ ...CLASS, topic: "声音" });
    expect(cnSciencePhenomenon.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnSciencePhenomenon.validate({ ...draft, questions: "一个" })).toBe(false);
    expect(cnSciencePhenomenon.validate({ ...draft, phenomena: [{ phenomenon: "回声" }] })).toBe(false);
    expect(cnSciencePhenomenon.validate({ ...draft, phenomena: [{ ...draft.phenomena[0], opener: 1 }] })).toBe(false);
  });
});

describe("offline calculation layout", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_calculation_format", payload)).data as CalculationFormatDraft;

  it("writes an arithmetic calculation with the working shown", async () => {
    const draft = await run({ ...QUESTION, question: "计算 25 × 32 × 125", wrongAnswers: "" });
    expect(draft.problem).toBe("计算 25 × 32 × 125");
    expect(draft.standardSteps.some((step) => step.includes("脱式"))).toBe(true);
    expect(draft.example).toContain("100000");
    expect(draft.verification.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("算术");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnCalculationFormat.validate(draft)).toBe(true);
  });

  it("writes an equation with one transformation per line", async () => {
    const draft = await run({ ...QUESTION, question: "解方程 3x + 5 = 20", wrongAnswers: "x = 15" });
    expect(draft.standardSteps.some((step) => step.includes("等式的性质"))).toBe(true);
    expect(draft.example).toContain("解：");
    expect(draft.example).toContain("x = 5");
    expect(draft.checkNote).toContain("方程");
    expect(draft.lostPoints.some((entry) => entry.includes("x = 15"))).toBe(true);
  });

  it("takes a question that asks for the variable's value as an equation, whether or not it is spaced", async () => {
    for (const question of ["3x + 5 = 20，求x的值", "3x + 5 = 20，求 x 的值", "解方程：3x + 5 = 20"]) {
      const draft = await run({ ...QUESTION, question, wrongAnswers: "" });
      expect(draft.checkNote, question).toContain("方程");
      expect(draft.checkNote, question).not.toContain("算术");
      expect(draft.standardSteps.some((step) => step.includes("等式的性质")), question).toBe(true);
      expect(draft.example, question).toContain("解：");
    }
    // A calculation without a variable is still arithmetic.
    const arithmetic = await run({ ...QUESTION, question: "计算 25 × 32 × 125", wrongAnswers: "" });
    expect(arithmetic.checkNote).toContain("算术");
  });

  it("writes an equation with the properties of equality for a primary class, and with 移项 for a junior one", async () => {
    const question = "解方程 3x + 5 = 20";
    const primary = await run({ ...QUESTION, question, stage: "小学", wrongAnswers: "" });
    expect(primary.standardSteps.some((step) => step.includes("等式的性质"))).toBe(true);
    expect(JSON.stringify(primary)).not.toContain("移项");
    const junior = await run({ ...QUESTION, question, stage: "初中", wrongAnswers: "" });
    expect(JSON.stringify(junior)).toContain("移项");
    expect(cnCalculationFormat.validate(primary)).toBe(true);
  });

  it("writes a physics calculation with 已知, 求, 解, 答 and units", async () => {
    const draft = await run({
      ...QUESTION,
      question: "一块金属的质量是 54 g，体积是 20 cm³，求它的密度。",
      subject: "Physics",
      subjectZh: "物理",
      gradeLevel: 8,
      stage: "初中",
    });
    expect(draft.standardSteps.some((step) => step.includes("已知"))).toBe(true);
    expect(draft.example).toContain("已知：");
    expect(draft.example).toContain("答：");
    expect(draft.example).toContain("2.7 × 10³ kg/m³");
    expect(draft.checkNote).toContain("理科计算");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnCalculationFormat.demo({} as never);
    expect(cnCalculationFormat.validate(draft)).toBe(true);
    expect(draft.standardSteps.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnCalculationFormat.demo(QUESTION);
    expect(cnCalculationFormat.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnCalculationFormat.validate({ ...draft, standardSteps: "一步" })).toBe(false);
    expect(cnCalculationFormat.validate({ ...draft, example: 5 })).toBe(false);
    expect(cnCalculationFormat.validate({ ...draft, verification: undefined })).toBe(false);
  });
});

describe("offline types of question", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_question_types", payload)).data as QuestionTypesDraft;

  it("gives types with what each tests, a template, an example and a variation, with what to review", async () => {
    const draft = await run({ ...CLASS, topic: "分数" });
    expect(draft.types).toHaveLength(3);
    expect(draft.types.every((entry) => entry.points.length > 0 && entry.template.length > 0 && entry.example.length > 0 && entry.variation.length > 0)).toBe(true);
    expect(draft.review.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("例题");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnQuestionTypes.validate(draft)).toBe(true);
  });

  it("gives a general framework for a topic it does not hold, and says so", async () => {
    const draft = await run({ ...CLASS, topic: "综合实践" });
    expect(draft.types.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("没有收录");
  });

  it("does not answer a topic about another kind of function with the question types of 一次函数", async () => {
    for (const topic of ["二次函数", "函数"]) {
      const draft = await run({ ...CLASS, topic });
      expect(draft.title).toContain(topic);
      expect(draft.title).not.toContain("一次函数");
      expect(draft.checkNote).toContain("没有收录");
    }
    const inverse = await run({ ...CLASS, topic: "反比例函数" });
    expect(inverse.title).toBe("反比例函数的常见题型");
    expect(inverse.checkNote).not.toContain("没有收录");
    expect(inverse.types.map((entry) => entry.type)).toEqual(["求反比例函数的解析式", "判断图像所在的象限和增减性", "利用 |k| 求面积"]);
    expect(cnQuestionTypes.validate(inverse)).toBe(true);
    expect((await run({ ...CLASS, topic: "一次函数" })).title).toBe("一次函数的常见题型");
  });

  it("asks an equation the way a primary class is asked it, and with 移项 for a junior one", async () => {
    const primary = await run({ ...CLASS, topic: "方程", stage: "小学" });
    expect(primary.types.some((entry) => entry.type === "解简易方程")).toBe(true);
    expect(JSON.stringify(primary)).not.toContain("移项");
    const junior = await run({ ...CLASS, topic: "方程", stage: "初中" });
    expect(JSON.stringify(junior)).toContain("移项");
    expect(cnQuestionTypes.validate(primary)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnQuestionTypes.demo({} as never);
    expect(cnQuestionTypes.validate(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnQuestionTypes.demo({ ...CLASS, topic: "分数" });
    expect(cnQuestionTypes.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnQuestionTypes.validate({ ...draft, review: "复习" })).toBe(false);
    expect(cnQuestionTypes.validate({ ...draft, types: [{ type: "计算" }] })).toBe(false);
    expect(cnQuestionTypes.validate({ ...draft, types: [{ ...draft.types[0], points: null }] })).toBe(false);
  });
});
