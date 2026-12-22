import { beforeEach, describe, expect, it } from "vitest";
import { POST as collectivePrep } from "@/app/api/teacher/ai/cn/collective-prep/route";
import { POST as lessonObservation } from "@/app/api/teacher/ai/cn/lesson-observation/route";
import { POST as researchTopic } from "@/app/api/teacher/ai/cn/research-topic/route";
import { POST as titleStatement } from "@/app/api/teacher/ai/cn/title-statement/route";
import { POST as ethicsPrompt } from "@/app/api/teacher/ai/cn/ethics-prompt/route";
import { POST as teacherAiLiteracy } from "@/app/api/teacher/ai/cn/teacher-ai-literacy/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import type { Role } from "@/lib/types";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../china-helpers";

/**
 * The six teaching-research routes. All six work from a topic and the notes
 * the teacher typed and from nothing else, so there is no class, no student
 * and nothing from the database to check: what is checked is who may ask,
 * that the draft comes back, that the audit row is written, that nothing is
 * saved, and that the payload holds nothing but the topic and the notes.
 */

useTestDb();
beforeEach(() => resetAiRateLimit());

type Handler = (request: Request) => Promise<Response>;

interface Tool {
  name: string;
  feature: string;
  url: string;
  post: Handler;
  body: { topic: string; notes: string };
  /** True when the notes are the record the tool works from and cannot be empty. */
  needsNotes: boolean;
}

const TOOLS: Tool[] = [
  {
    name: "collective preparation minutes",
    feature: "cn_collective_prep",
    url: "/api/teacher/ai/cn/collective-prep",
    post: collectivePrep,
    needsNotes: false,
    body: {
      topic: "五年级下册《分数的意义和性质》单元复习课",
      notes: [
        "议题：复习范围与知识清单",
        "张老师：学生在通分和约分时仍然混淆。",
        "一致同意复习课按“知识梳理—分层练习—当堂过关”三个环节进行。",
        "由张老师负责整理本单元知识清单和易错题，周五前完成。",
        "下次教研时交流各班过关情况。",
      ].join("\n"),
    },
  },
  {
    name: "lesson observation record",
    feature: "cn_lesson_observation",
    url: "/api/teacher/ai/cn/lesson-observation",
    post: lessonObservation,
    needsNotes: false,
    body: {
      topic: "六年级下册《圆的周长》新授课",
      notes: [
        "亮点：教学目标在导入和小结中前后呼应。",
        "建议：探究环节时间偏紧，可以把交流再留出两分钟。",
        "圆的周长与直径的关系，学生是否都自己发现了？",
      ].join("\n"),
    },
  },
  {
    name: "small research topic plan",
    feature: "cn_research_topic",
    url: "/api/teacher/ai/cn/research-topic",
    post: researchTopic,
    needsNotes: true,
    body: {
      topic: "小学中段语文作业设计的分层与反馈方式",
      notes: "同一份作业，基础弱的学生做不完，基础好的学生不够做。",
    },
  },
  {
    name: "title statement",
    feature: "cn_title_statement",
    url: "/api/teacher/ai/cn/title-statement",
    post: titleStatement,
    needsNotes: true,
    body: {
      topic: "一级教师",
      notes: [
        "近三年承担五年级两个班的语文教学，每周 12 课时。",
        "参与区级课题《小学语文读写结合的实践研究》，已结题。",
        "担任班主任五年，组织班级读书会。",
        "不足：教学论文写得少。",
        "今后：继续做好读写结合的研究。",
      ].join("\n"),
    },
  },
  {
    name: "professional ethics self-check",
    feature: "cn_ethics_prompt",
    url: "/api/teacher/ai/cn/ethics-prompt",
    post: ethicsPrompt,
    needsNotes: true,
    body: {
      topic: "2026 年春季学期 班主任",
      notes: [
        "本学期按课表上课，没有随意调课。",
        "有偿补课和收受礼品礼金的情况没有发生。",
        "曾在家长群里点名批评过一名学生，事后已道歉。",
        "承诺：今后在班级群里只表扬具体表现。",
      ].join("\n"),
    },
  },
  {
    name: "teacher AI literacy self-assessment",
    feature: "cn_teacher_ai_literacy",
    url: "/api/teacher/ai/cn/teacher-ai-literacy",
    post: teacherAiLiteracy,
    needsNotes: true,
    body: {
      topic: "小学语文教学",
      notes: [
        "平时用平台布置和批改作业，作文批改会先让 AI 起草意见，再逐篇修改。",
        "会做课件和简单的表格统计，但视频剪辑工具不熟。",
        "担心 AI 生成的评价不够准确。",
        "在使用工具时不输入学生姓名和家庭情况。",
        "参加过学校组织的一次数字化培训。",
      ].join("\n"),
    },
  },
];

const call = (tool: Tool, body: unknown, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
  tool.post(apiRequest(tool.url, { method: "POST", body, user: user ?? undefined }));

describe.each(TOOLS)("$name", (tool) => {
  it("is for a teacher only", async () => {
    expect((await call(tool, tool.body, null)).status).toBe(401);
    expect((await call(tool, tool.body, ACCOUNTS.student)).status).toBe(403);
    expect((await call(tool, tool.body, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(tool, tool.body, ACCOUNTS.leader)).status).toBe(403);
    expect((await call(tool, tool.body)).status).toBe(200);
  });

  it("needs a topic of at least two characters", async () => {
    expect((await call(tool, {})).status).toBe(400);
    expect((await call(tool, { notes: tool.body.notes })).status).toBe(400);
    expect((await call(tool, { topic: "分", notes: tool.body.notes })).status).toBe(400);
  });

  it("sends the topic and the notes, and nothing else", async () => {
    const { response, payload } = await sentToProvider(() => call(tool, tool.body));
    const body = await readJson<{ data: Record<string, unknown>; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.title).toContain(tool.body.topic);
    expect(Object.keys(payload).sort()).toEqual(["notes", "topic"]);
    expect(payload.topic).toBe(tool.body.topic);
    expect(payload.notes).toBe(tool.body.notes);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Aiden");
    expect(sent).not.toContain("Rivera");
    expect(sent).not.toContain("Chen");
  });

  it("records the action and saves nothing", async () => {
    const assignments = rowCount("assignments");
    const submissions = rowCount("submissions");
    const classes = rowCount("classes");
    await call(tool, tool.body);
    expect(auditRows(tool.feature)).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("assignments")).toBe(assignments);
    expect(rowCount("submissions")).toBe(submissions);
    expect(rowCount("classes")).toBe(classes);
  });

  it("takes the notes as they are, up to the cap", async () => {
    const long = "一".repeat(2500);
    const { payload } = await sentToProvider(() => call(tool, { topic: tool.body.topic, notes: long }));
    expect(typeof payload.notes).toBe("string");
    expect((payload.notes as string).length).toBe(2000);
  });
});

describe("collective preparation minutes", () => {
  const tool = TOOLS[0];

  it("sorts the discussion into its parts", async () => {
    const response = await call(tool, tool.body);
    const { data } = await readJson<{
      data: {
        title: string;
        topics: string[];
        consensus: string[];
        duties: { item: string; owner: string; due: string }[];
        followUp: string[];
        checkNote: string;
      };
    }>(response);
    expect(data.title).toBe(`集体备课纪要：${tool.body.topic}`);
    expect(data.topics).toEqual(["复习范围与知识清单"]);
    expect(data.consensus).toHaveLength(1);
    expect(data.duties).toEqual([
      { item: "由张老师负责整理本单元知识清单和易错题，周五前完成。", owner: "张老师", due: "周五前" },
    ]);
    expect(data.followUp).toHaveLength(1);
    expect(data.checkNote).toContain("AI 草稿");
  });

  it("takes an empty record, and says so", async () => {
    const { data } = await readJson<{ data: { points: string[]; checkNote: string } }>(await call(tool, { topic: tool.body.topic }));
    expect(data.points).toEqual([]);
    expect(data.checkNote).toContain("备注为空");
  });
});

describe("lesson observation record", () => {
  const tool = TOOLS[1];

  it("sorts the record under the six dimensions", async () => {
    const { data } = await readJson<{
      data: { dimensions: { dimension: string; observation: string }[]; highlights: string[]; questions: string[]; checkNote: string };
    }>(await call(tool, tool.body));
    expect(data.dimensions.map((entry) => entry.dimension)).toEqual([
      "教学目标",
      "教学内容",
      "教学方法",
      "课堂互动",
      "教学效果",
      "教学基本功",
    ]);
    expect(data.highlights).toHaveLength(1);
    expect(data.questions).toHaveLength(1);
    expect(data.dimensions.find((entry) => entry.dimension === "教学目标")?.observation).toContain("前后呼应");
    expect(data.checkNote).toContain("不评价授课教师本人");
  });
});

describe("small research topic plan", () => {
  const tool = TOOLS[2];

  it("needs the background of the topic", async () => {
    expect((await call(tool, { topic: tool.body.topic })).status).toBe(400);
    expect((await call(tool, { topic: tool.body.topic, notes: "  " })).status).toBe(400);
    const { data } = await readJson<{ data: { question: string; steps: { stage: string }[]; significance: string } }>(
      await call(tool, tool.body),
    );
    expect(data.question).toContain(tool.body.topic);
    expect(data.steps).toHaveLength(3);
    expect(data.significance).toContain("同一份作业");
  });
});

describe("title statement", () => {
  const tool = TOOLS[3];

  it("needs the teacher's own facts", async () => {
    expect((await call(tool, { topic: tool.body.topic })).status).toBe(400);
    const { data } = await readJson<{
      data: { teaching: string[]; research: string[]; service: string[]; shortcomings: string[]; outlook: string; checkNote: string };
    }>(await call(tool, tool.body));
    expect(data.teaching).toHaveLength(1);
    expect(data.research).toHaveLength(1);
    expect(data.service).toHaveLength(1);
    expect(data.shortcomings).toHaveLength(1);
    expect(data.outlook).toContain("读写结合");
    expect(data.checkNote).toContain("必须真实");
  });
});

describe("professional ethics self-check", () => {
  const tool = TOOLS[4];

  it("needs what the teacher actually does", async () => {
    expect((await call(tool, { topic: tool.body.topic })).status).toBe(400);
    const { data } = await readJson<{
      data: { checklist: { item: string; status: string }[]; risks: string[]; commitments: string[]; prohibitions: string[] };
    }>(await call(tool, tool.body));
    expect(data.checklist).toHaveLength(11);
    expect(data.checklist.find((entry) => entry.item === "关爱学生")?.status).toBe("需改进");
    expect(data.checklist.find((entry) => entry.item === "爱岗敬业")?.status).toBe("已做到");
    expect(data.risks).toHaveLength(1);
    expect(data.commitments).toHaveLength(1);
    expect(data.prohibitions.length).toBeGreaterThanOrEqual(5);
  });
});

describe("teacher AI literacy self-assessment", () => {
  const tool = TOOLS[5];

  it("needs how the teacher uses the tools now", async () => {
    expect((await call(tool, { topic: tool.body.topic })).status).toBe(400);
    const { data } = await readJson<{
      data: { dimensions: { dimension: string; current: string }[]; path: string[]; resources: string[]; checkNote: string };
    }>(await call(tool, tool.body));
    expect(data.dimensions).toHaveLength(5);
    expect(data.dimensions.find((entry) => entry.dimension === "专业发展")?.current).toContain("数字化培训");
    expect(data.path).toHaveLength(4);
    expect(data.resources.some((line) => line.includes("http"))).toBe(false);
    expect(data.checkNote).toContain("教师数字素养");
  });
});
