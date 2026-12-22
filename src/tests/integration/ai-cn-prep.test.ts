import { beforeEach, describe, expect, it } from "vitest";
import { POST as standardAlignment } from "@/app/api/teacher/ai/cn/standard-alignment/route";
import { POST as unitDesign } from "@/app/api/teacher/ai/cn/unit-design/route";
import { POST as lessonDesign } from "@/app/api/teacher/ai/cn/lesson-design/route";
import { POST as learningObjectives } from "@/app/api/teacher/ai/cn/learning-objectives/route";
import { POST as keyPoints } from "@/app/api/teacher/ai/cn/key-points/route";
import { POST as situationalTask } from "@/app/api/teacher/ai/cn/situational-task/route";
import { POST as interdisciplinary } from "@/app/api/teacher/ai/cn/interdisciplinary/route";
import { POST as inquiryLab } from "@/app/api/teacher/ai/cn/inquiry-lab/route";
import { POST as lessonReflection } from "@/app/api/teacher/ai/cn/lesson-reflection/route";

import { resetAiRateLimit } from "@/lib/ai-route";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../china-helpers";
import type { Role } from "@/lib/types";

useTestDb();
beforeEach(() => resetAiRateLimit());

const URL = "/api/teacher/ai/cn/standard-alignment";
const BODY = { classId: "cls_g5math", topic: "异分母分数加减法", notes: "学生在通分时容易直接把分子相加。" };

const draft = (body: unknown, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
  standardAlignment(apiRequest(URL, { method: "POST", body, user: user ?? undefined }));

describe("curriculum standard alignment", () => {
  it("is for the teacher of the class only", async () => {
    expect((await draft(BODY, null)).status).toBe(401);
    expect((await draft(BODY, ACCOUNTS.student)).status).toBe(403);
    expect((await draft(BODY, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft(BODY, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's class: reported as missing, so nothing about it leaks.
    expect((await draft(BODY, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await draft(BODY)).status).toBe(200);
  });

  it("sends the class's subject, stage and competencies, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => draft(BODY));
    const body = await readJson<{ data: { topic: string; competencies: { name: string }[] }; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.topic).toBe("异分母分数加减法");
    expect(body.data.competencies.map((entry) => entry.name)).toContain("数感");

    expect(payload.subjectZh).toBe("数学");
    expect(payload.stage).toBe("小学");
    expect(payload.gradeLevel).toBe(5);
    expect(payload.competencies).toContain("运算能力");
    expect(payload.notes).toBe(BODY.notes);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("assignments");
    await draft(BODY);
    expect(auditRows("cn_standard_alignment")).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("assignments")).toBe(before);
  });

  it("needs a class and a topic", async () => {
    expect((await draft({ topic: "分数" })).status).toBe(400);
    expect((await draft({ classId: "cls_g5math" })).status).toBe(400);
    expect((await draft({ classId: "cls_g5math", topic: "分" })).status).toBe(400);
  });
});

/* ------------------------------------------------------------------ the eight tools of this area */

type Draft = Record<string, unknown>;
type Figures = Record<string, unknown>;

interface Tool {
  /** The address the tool is reached at. */
  url: string;
  /** The feature name in the audit log. */
  feature: string;
  post: (request: Request) => Promise<Response>;
  body: { classId: string; topic: string; notes: string };
  /** What the draft for this topic must hold. */
  check: (data: Draft) => void;
  /** What the figures worked out by rule must hold, when the tool returns any. */
  figures?: (figures: Figures, data: Draft) => void;
}

const rows = (value: unknown) => (Array.isArray(value) ? (value as Draft[]) : []);
const texts = (value: unknown) => (Array.isArray(value) ? (value as string[]) : []);
const sumMinutes = (data: Draft) => rows(data.steps).reduce((sum, step) => sum + Number(step.minutes), 0);

const NOTES = "学生在通分时容易直接把分子相加。";

const TOOLS: Tool[] = [
  {
    url: "/api/teacher/ai/cn/unit-design",
    feature: "cn_unit_design",
    post: unitDesign,
    body: { classId: "cls_g5math", topic: "分数的初步认识", notes: NOTES },
    check: (data) => {
      expect(data.title).toContain("分数的初步认识");
      expect(rows(data.lessons)).toHaveLength(4);
      expect(texts(data.goals).length).toBeGreaterThanOrEqual(3);
    },
  },
  {
    url: "/api/teacher/ai/cn/lesson-design",
    feature: "cn_lesson_design",
    post: lessonDesign,
    body: { classId: "cls_g5math", topic: "异分母分数加减法", notes: NOTES },
    check: (data) => {
      expect(data.title).toBe("异分母分数加减法");
      expect(sumMinutes(data)).toBe(40);
      expect(rows(data.steps).map((step) => step.stage)).toEqual(["导入", "新授", "练习", "巩固", "小结"]);
    },
    figures: (figures, data) => {
      expect(figures.periodMinutes).toBe(40);
      expect(sumMinutes(data)).toBe(figures.periodMinutes);
    },
  },
  {
    url: "/api/teacher/ai/cn/learning-objectives",
    feature: "cn_learning_objectives",
    post: learningObjectives,
    body: { classId: "cls_g5math", topic: "异分母分数加减法", notes: NOTES },
    check: (data) => {
      const objectives = rows(data.objectives);
      expect(objectives.length).toBeGreaterThanOrEqual(3);
      for (const objective of objectives) expect(["数感", "量感", "符号意识", "运算能力", "几何直观"]).toContain(objective.competency);
    },
  },
  {
    url: "/api/teacher/ai/cn/key-points",
    feature: "cn_key_points",
    post: keyPoints,
    body: { classId: "cls_g5math", topic: "分数", notes: NOTES },
    check: (data) => {
      expect(texts(data.keyPoints).length).toBeGreaterThanOrEqual(3);
      expect(rows(data.difficulties).length).toBeGreaterThanOrEqual(2);
      expect(texts(data.commonErrors).length).toBeGreaterThanOrEqual(2);
    },
  },
  {
    url: "/api/teacher/ai/cn/situational-task",
    feature: "cn_situational_task",
    post: situationalTask,
    body: { classId: "cls_g5math", topic: "小数加减法", notes: NOTES },
    check: (data) => {
      expect(texts(data.situations)[0]).toContain("铅笔");
      expect(rows(data.taskChain)).toHaveLength(3);
      expect(texts(data.scaffolds).length).toBeGreaterThanOrEqual(2);
    },
  },
  {
    url: "/api/teacher/ai/cn/interdisciplinary",
    feature: "cn_interdisciplinary",
    post: interdisciplinary,
    body: { classId: "cls_g5math", topic: "分数", notes: NOTES },
    check: (data) => {
      expect(data.periods).toBe(2);
      expect(texts(data.subjects)[0]).toBe("数学");
      expect(rows(data.tasks)).toHaveLength(4);
      expect(rows(data.rubric).length).toBeGreaterThanOrEqual(3);
    },
    figures: (figures, data) => {
      expect(figures.periods).toBe(2);
      expect(data.periods).toBe(figures.periods);
    },
  },
  {
    url: "/api/teacher/ai/cn/inquiry-lab",
    feature: "cn_inquiry_lab",
    post: inquiryLab,
    body: { classId: "cls_g5math", topic: "长方形的面积", notes: NOTES },
    check: (data) => {
      expect(texts(data.safety).length).toBeGreaterThan(0);
      expect(data.checkNote).toContain("实验室规则");
      expect(rows(data.recordTable).length).toBeGreaterThanOrEqual(2);
    },
  },
  {
    url: "/api/teacher/ai/cn/lesson-reflection",
    feature: "cn_lesson_reflection",
    post: lessonReflection,
    body: { classId: "cls_g5math", topic: "异分母分数加减法", notes: "练习时间不够，最后两道题没讲完。" },
    check: (data) => {
      expect(texts(data.successes)[0]).toContain("异分母分数加减法");
      // The offline provider has not seen the class, so nothing of the notes comes back.
      expect(JSON.stringify(data)).not.toContain("没讲完");
    },
  },
];

const call = (tool: Tool, body: unknown, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
  tool.post(apiRequest(tool.url, { method: "POST", body, user: user ?? undefined }));

describe.each(TOOLS)("$feature", (tool) => {
  it("is for the teacher of the class only", async () => {
    expect((await call(tool, tool.body, null)).status).toBe(401);
    expect((await call(tool, tool.body, ACCOUNTS.student)).status).toBe(403);
    expect((await call(tool, tool.body, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(tool, tool.body, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher asking about this class: reported as missing, so nothing about it leaks.
    expect((await call(tool, tool.body, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(tool, tool.body)).status).toBe(200);
  });

  it("returns the draft, and the figures worked out by rule", async () => {
    const { response, payload } = await sentToProvider(() => call(tool, tool.body));
    const body = await readJson<{ data: Draft; provider: string; figures?: Figures }>(response);
    expect(body.provider).toBe("demo");
    expect(typeof body.data.checkNote).toBe("string");
    expect(body.data.checkNote).toContain("AI 草稿");
    tool.check(body.data);
    if (tool.figures) {
      expect(body.figures).toBeDefined();
      tool.figures(body.figures as Figures, body.data);
    } else {
      expect(body.figures).toBeUndefined();
    }

    // The topic tool's facts: the class's subject, stage and competencies, and the notes the teacher typed.
    expect(payload.topic).toBe(tool.body.topic);
    expect(payload.subjectZh).toBe("数学");
    expect(payload.stage).toBe("小学");
    expect(payload.gradeLevel).toBe(5);
    expect(payload.competencies).toContain("运算能力");
    expect(payload.notes).toBe(tool.body.notes);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("assignments");
    await call(tool, tool.body);
    expect(auditRows(tool.feature)).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("assignments")).toBe(before);
  });

  it("needs a class and a topic", async () => {
    expect((await call(tool, { topic: tool.body.topic, notes: NOTES })).status).toBe(400);
    expect((await call(tool, { classId: "cls_g5math", notes: NOTES })).status).toBe(400);
    expect((await call(tool, { ...tool.body, topic: "分" })).status).toBe(400);
  });
});

describe("the reflection is about what happened", () => {
  it("needs the teacher's notes of the lesson", async () => {
    const response = await lessonReflection(
      apiRequest("/api/teacher/ai/cn/lesson-reflection", {
        method: "POST",
        body: { classId: "cls_g5math", topic: "异分母分数加减法", notes: "" },
        user: ACCOUNTS.teacher,
      }),
    );
    expect(response.status).toBe(400);
  });
});

describe("the tools take the subject of the class", () => {
  it("designs an experiment for a science class, and sends the science facts", async () => {
    const { response, payload } = await sentToProvider(() =>
      inquiryLab(
        apiRequest("/api/teacher/ai/cn/inquiry-lab", {
          method: "POST",
          body: { classId: "cls_g5sci", topic: "串联电路", notes: "" },
          user: ACCOUNTS.teacher,
        }),
      ),
    );
    const body = await readJson<{ data: Draft }>(response);
    expect(payload.subjectZh).toBe("科学");
    expect(payload.competencies).toContain("科学探究");
    expect(texts(body.data.safety).length).toBeGreaterThanOrEqual(2);
    expect(body.data.checkNote).toContain("实验室规则");
    expect(body.data.checkNote).not.toContain("资料探究");
  });

  it("gives a class of another teacher no draft", async () => {
    const response = await unitDesign(
      apiRequest("/api/teacher/ai/cn/unit-design", {
        method: "POST",
        body: { classId: "cls_g5sci", topic: "分数", notes: "" },
        user: ACCOUNTS.otherTeacher,
      }),
    );
    expect(response.status).toBe(404);
  });
});
