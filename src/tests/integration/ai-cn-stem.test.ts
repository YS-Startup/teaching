import { beforeEach, describe, expect, it } from "vitest";
import { POST as calculationFormat } from "@/app/api/teacher/ai/cn/calculation-format/route";
import { POST as conceptMap } from "@/app/api/teacher/ai/cn/concept-map/route";
import { POST as formulaCards } from "@/app/api/teacher/ai/cn/formula-cards/route";
import { POST as mathModeling } from "@/app/api/teacher/ai/cn/math-modeling/route";
import { POST as mathSolutions } from "@/app/api/teacher/ai/cn/math-solutions/route";
import { POST as questionTypes } from "@/app/api/teacher/ai/cn/question-types/route";
import { POST as sciencePhenomenon } from "@/app/api/teacher/ai/cn/science-phenomenon/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { getDb } from "@/lib/db/connection";
import type { CalculationFormatDraft } from "@/lib/ai/features/cn/stem/calculation-format";
import type { ConceptMapDraft } from "@/lib/ai/features/cn/stem/concept-map";
import type { FormulaCardsDraft } from "@/lib/ai/features/cn/stem/formula-cards";
import type { MathModelingDraft } from "@/lib/ai/features/cn/stem/math-modeling";
import type { MathSolutionsDraft } from "@/lib/ai/features/cn/stem/math-solutions";
import type { QuestionTypesDraft } from "@/lib/ai/features/cn/stem/question-types";
import type { SciencePhenomenonDraft } from "@/lib/ai/features/cn/stem/science-phenomenon";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../china-helpers";
import type { Role } from "@/lib/types";

/**
 * The maths and science routes: who may ask, what reaches the provider, what
 * the draft says, the audit row, and that nothing is saved.
 */

useTestDb();
beforeEach(() => resetAiRateLimit());

type Account = { id: string; role: Role } | null;

/** A caller for one route: the body, and who is signed in (nobody by default is `null`). */
const caller = (handler: (request: Request) => Promise<Response>, url: string) =>
  (body: unknown, account: Account = ACCOUNTS.teacher) =>
    handler(apiRequest(url, { method: "POST", body, user: account ?? undefined }));

const QUESTION = "甲、乙两车同时从相距 240 千米的两地相向开出，甲车每小时行 60 千米，乙车每小时行 40 千米，几小时后两车相遇？";
const TOPIC_BODY = { classId: "cls_g5math", topic: "分数", notes: "学生在通分时容易直接把分子相加。" };
const QUESTION_BODY = { classId: "cls_g5math", question: QUESTION, wrongAnswers: "240 ÷ (60 − 40) = 6（小时）", notes: "" };
const AUDIT_ROW = [{ actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" }];

/** Every role that is not a teacher is turned away, and so is another teacher asking for this class. */
async function expectTeacherOnly(call: (body: unknown, account?: Account) => Promise<Response>, body: unknown): Promise<void> {
  expect((await call(body, null)).status).toBe(401);
  expect((await call(body, ACCOUNTS.student)).status).toBe(403);
  expect((await call(body, ACCOUNTS.parent)).status).toBe(403);
  expect((await call(body, ACCOUNTS.leader)).status).toBe(403);
  expect((await call(body, ACCOUNTS.otherTeacher)).status).toBe(404);
  expect((await call(body)).status).toBe(200);
}

/** The class of another teacher is reported as missing, and so is one that does not exist. */
async function expectOwnClassOnly(call: (body: unknown, account?: Account) => Promise<Response>, body: Record<string, unknown>): Promise<void> {
  expect((await call({ ...body, classId: "cls_g7math" })).status).toBe(404);
  expect((await call({ ...body, classId: "cls_missing" })).status).toBe(404);
}

/** Nothing but the audit row is written. */
async function expectNothingSaved(feature: string, call: (body: unknown, account?: Account) => Promise<Response>, body: unknown): Promise<void> {
  const before = { assignments: rowCount("assignments"), submissions: rowCount("submissions"), classes: rowCount("classes") };
  await call(body);
  expect(auditRows(feature)).toEqual(AUDIT_ROW);
  expect({ assignments: rowCount("assignments"), submissions: rowCount("submissions"), classes: rowCount("classes") }).toEqual(before);
}

/* ------------------------------------------------------- math solutions */

const solutions = caller(mathSolutions, "/api/teacher/ai/cn/math-solutions");

describe("several solutions to one problem", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(solutions, QUESTION_BODY);
    await expectOwnClassOnly(solutions, QUESTION_BODY);
  });

  it("sends the question, the wrong answers and the class's subject and stage, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => solutions(QUESTION_BODY));
    const body = await readJson<{ data: MathSolutionsDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.problem).toContain("相遇");
    expect(body.data.solutions.length).toBeGreaterThanOrEqual(2);
    expect(body.data.checkNote).toContain("AI 草稿");

    expect(payload.question).toBe(QUESTION);
    expect(payload.wrongAnswers).toBe(QUESTION_BODY.wrongAnswers);
    expect(payload.subjectZh).toBe("数学");
    expect(payload.stage).toBe("小学");
    expect(payload.gradeLevel).toBe(5);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("records the action and saves nothing", async () => {
    await expectNothingSaved("cn_math_solutions", solutions, QUESTION_BODY);
  });

  it("needs a class and a question", async () => {
    expect((await solutions({ question: QUESTION })).status).toBe(400);
    expect((await solutions({ classId: "cls_g5math" })).status).toBe(400);
    expect((await solutions({ ...QUESTION_BODY, question: "相遇" })).status).toBe(400);
  });
});

/* -------------------------------------------------------- math modelling */

const modeling = caller(mathModeling, "/api/teacher/ai/cn/math-modeling");

describe("mathematical modelling project", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(modeling, { ...TOPIC_BODY, topic: "校园菜园规划" });
    await expectOwnClassOnly(modeling, TOPIC_BODY);
  });

  it("sends the topic and the class's subject and stage, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => modeling({ ...TOPIC_BODY, topic: "校园菜园规划" }));
    const body = await readJson<{ data: MathModelingDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.steps).toHaveLength(5);
    expect(body.data.checkNote).toContain("AI 草稿");

    expect(payload.topic).toBe("校园菜园规划");
    expect(payload.notes).toBe(TOPIC_BODY.notes);
    expect(payload.subjectZh).toBe("数学");
    expect(payload.stage).toBe("小学");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("records the action and saves nothing", async () => {
    await expectNothingSaved("cn_math_modeling", modeling, TOPIC_BODY);
  });

  it("needs a class and a topic", async () => {
    expect((await modeling({ topic: "分数" })).status).toBe(400);
    expect((await modeling({ classId: "cls_g5math" })).status).toBe(400);
    expect((await modeling({ ...TOPIC_BODY, topic: "分" })).status).toBe(400);
  });
});

/* ------------------------------------------------------------ concept map */

const concept = caller(conceptMap, "/api/teacher/ai/cn/concept-map");

describe("knowledge structure", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(concept, TOPIC_BODY);
    await expectOwnClassOnly(concept, TOPIC_BODY);
  });

  it("sends the topic and the class's subject and stage, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => concept(TOPIC_BODY));
    const body = await readJson<{ data: ConceptMapDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.outline[0]).toBe("分数");
    expect(body.data.relations.length).toBeGreaterThan(0);
    expect(body.data.checkNote).toContain("AI 草稿");

    expect(payload.topic).toBe("分数");
    expect(payload.subjectZh).toBe("数学");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("records the action and saves nothing", async () => {
    await expectNothingSaved("cn_concept_map", concept, TOPIC_BODY);
  });

  it("needs a class and a topic", async () => {
    expect((await concept({ topic: "分数" })).status).toBe(400);
    expect((await concept({ classId: "cls_g5math" })).status).toBe(400);
  });
});

/* ---------------------------------------------------------- formula cards */

const cards = caller(formulaCards, "/api/teacher/ai/cn/formula-cards");

describe("formula and theorem cards", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(cards, { ...TOPIC_BODY, topic: "圆的周长与面积" });
    await expectOwnClassOnly(cards, TOPIC_BODY);
  });

  it("sends the topic and the class's subject and stage, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => cards({ ...TOPIC_BODY, topic: "圆的周长与面积" }));
    const body = await readJson<{ data: FormulaCardsDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.cards.length).toBeGreaterThan(0);
    expect(body.data.cards.every((card) => card.conditions.length > 0)).toBe(true);
    expect(body.data.checkNote).toContain("教材");
    expect(body.data.checkNote).toContain("AI 草稿");

    expect(payload.topic).toBe("圆的周长与面积");
    expect(payload.subjectZh).toBe("数学");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("records the action and saves nothing", async () => {
    await expectNothingSaved("cn_formula_cards", cards, TOPIC_BODY);
  });

  it("needs a class and a topic", async () => {
    expect((await cards({ topic: "圆" })).status).toBe(400);
    expect((await cards({ classId: "cls_g5math" })).status).toBe(400);
  });
});

/* ----------------------------------------------------- science phenomena */

const phenomena = caller(sciencePhenomenon, "/api/teacher/ai/cn/science-phenomenon");
const SCIENCE_BODY = { classId: "cls_g5sci", topic: "光的折射与反射", notes: "" };

describe("science in daily life", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(phenomena, SCIENCE_BODY);
    await expectOwnClassOnly(phenomena, SCIENCE_BODY);
  });

  it("sends the topic and the class's subject and stage, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => phenomena(SCIENCE_BODY));
    const body = await readJson<{ data: SciencePhenomenonDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.phenomena.length).toBeGreaterThan(0);
    expect(body.data.checkNote).toContain("AI 草稿");

    // The class's own subject is sent, in Chinese, as the school stores it in English.
    expect(payload.subject).toBe("Science");
    expect(payload.subjectZh).toBe("科学");
    expect(payload.stage).toBe("小学");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("records the action and saves nothing", async () => {
    await expectNothingSaved("cn_science_phenomenon", phenomena, SCIENCE_BODY);
  });

  it("needs a class and a topic", async () => {
    expect((await phenomena({ topic: "声音" })).status).toBe(400);
    expect((await phenomena({ classId: "cls_g5sci" })).status).toBe(400);
  });
});

/* ---------------------------------------------------- calculation format */

const format = caller(calculationFormat, "/api/teacher/ai/cn/calculation-format");

describe("calculation layout and checking", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(format, QUESTION_BODY);
    await expectOwnClassOnly(format, QUESTION_BODY);
  });

  it("sends the question, the wrong answers and the class's subject and stage, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => format(QUESTION_BODY));
    const body = await readJson<{ data: CalculationFormatDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.standardSteps.length).toBeGreaterThan(0);
    expect(body.data.verification.length).toBeGreaterThan(0);
    expect(body.data.checkNote).toContain("AI 草稿");

    expect(payload.question).toBe(QUESTION);
    expect(payload.wrongAnswers).toBe(QUESTION_BODY.wrongAnswers);
    expect(payload.subjectZh).toBe("数学");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("writes an equation the way the class's stage works it", async () => {
    const { response, payload } = await sentToProvider(() => format({ ...QUESTION_BODY, question: "解方程 3x + 5 = 20" }));
    const body = await readJson<{ data: CalculationFormatDraft }>(response);
    expect(payload.stage).toBe("小学");
    expect(body.data.checkNote).toContain("方程");
    expect(body.data.standardSteps.some((step) => step.includes("等式的性质"))).toBe(true);
    // 移项 is a junior-secondary method; a grade 5 class works with the properties of equality.
    expect(JSON.stringify(body.data)).not.toContain("移项");
  });

  it("records the action and saves nothing", async () => {
    await expectNothingSaved("cn_calculation_format", format, QUESTION_BODY);
  });

  it("needs a class and a question", async () => {
    expect((await format({ question: QUESTION })).status).toBe(400);
    expect((await format({ classId: "cls_g5math" })).status).toBe(400);
    expect((await format({ ...QUESTION_BODY, question: "相遇" })).status).toBe(400);
  });
});

/* --------------------------------------------------------- question types */

const types = caller(questionTypes, "/api/teacher/ai/cn/question-types");

describe("types of question", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(types, TOPIC_BODY);
    await expectOwnClassOnly(types, TOPIC_BODY);
  });

  it("sends the topic and the class's subject and stage, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => types(TOPIC_BODY));
    const body = await readJson<{ data: QuestionTypesDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.types.length).toBeGreaterThan(0);
    expect(body.data.review.length).toBeGreaterThan(0);
    expect(body.data.checkNote).toContain("AI 草稿");

    expect(payload.topic).toBe("分数");
    expect(payload.subjectZh).toBe("数学");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("records the action and saves nothing", async () => {
    await expectNothingSaved("cn_question_types", types, TOPIC_BODY);
  });

  it("needs a class and a topic", async () => {
    expect((await types({ topic: "分数" })).status).toBe(400);
    expect((await types({ classId: "cls_g5math" })).status).toBe(400);
  });
});

/* ------------------------------------- a name written without a space */

/**
 * The seeded students all have a name with a space, so a check for "Maya Lin"
 * would pass even if a name were cut wrongly. A student whose name is written
 * without a space (the family name first, as a Chinese roster writes it) shows
 * that nothing of the name reaches a provider: these tools are given a topic,
 * a question and the class, and never a student.
 */
describe("a student whose name is written without a space", () => {
  const calls: [string, () => Promise<Response>][] = [
    ["cn_math_solutions", () => solutions({ ...QUESTION_BODY, notes: "张小明用了速度差。" })],
    ["cn_math_modeling", () => modeling({ ...TOPIC_BODY, topic: "校园菜园规划", notes: "张小明负责测量。" })],
    ["cn_concept_map", () => concept({ ...TOPIC_BODY, notes: "张小明在通分时出错。" })],
    ["cn_formula_cards", () => cards({ ...TOPIC_BODY, topic: "圆的周长与面积", notes: "张小明常把直径当成半径。" })],
    ["cn_science_phenomenon", () => phenomena({ ...SCIENCE_BODY, notes: "张小明提过这个问题。" })],
    ["cn_calculation_format", () => format({ ...QUESTION_BODY, notes: "张小明漏写了单位。" })],
    ["cn_question_types", () => types({ ...TOPIC_BODY, notes: "张小明在通分时出错。" })],
  ];

  it.each(calls)("%s sends no part of the name, and takes it out of what the teacher typed", async (_feature, call) => {
    getDb().prepare("UPDATE users SET name = ? WHERE id = ?").run("张小明", "stu_maya");
    const { response, payload } = await sentToProvider(call);
    expect(response.status).toBe(200);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("张小明");
    expect(sent).not.toContain("张");
    expect(sent).not.toContain("小明");
    expect(payload.notes).toMatch(/^\[name\]/);
  });
});
