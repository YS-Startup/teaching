import { beforeEach, describe, expect, it } from "vitest";
import { POST as afterSchoolService } from "@/app/api/teacher/ai/cn/after-school-service/route";
import { POST as carePlan } from "@/app/api/teacher/ai/cn/care-plan/route";
import { POST as familyEduAdvice } from "@/app/api/teacher/ai/cn/family-edu-advice/route";
import { POST as groupNotice } from "@/app/api/teacher/ai/cn/group-notice/route";
import { POST as parentMeeting } from "@/app/api/teacher/ai/cn/parent-meeting/route";
import { POST as parentTalk } from "@/app/api/teacher/ai/cn/parent-talk/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import type { Role } from "@/lib/types";
import { auditRows, rowCount, sentToProvider } from "../china-helpers";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";

useTestDb();
beforeEach(() => resetAiRateLimit());

type Handler = (request: Request) => Promise<Response>;
type Account = { id: string; role: Role } | null;

const call = (handler: Handler, url: string, body: unknown, user: Account = ACCOUNTS.teacher) =>
  handler(apiRequest(url, { method: "POST", body, user: user ?? undefined }));

const tables = () => [rowCount("assignments"), rowCount("submissions"), rowCount("messages"), rowCount("announcements")];

/* ------------------------------------------- the four tools that take no class */

const FREE: {
  name: string;
  feature: string;
  url: string;
  handler: Handler;
  body: { topic: string; notes: string };
  expectDraft: (data: Record<string, unknown>) => void;
}[] = [
  {
    name: "parent meeting plan",
    feature: "cn_parent_meeting",
    url: "/api/teacher/ai/cn/parent-meeting",
    handler: parentMeeting,
    body: { topic: "期中家长会", notes: "这学期换了数学老师。" },
    expectDraft: (data) => {
      expect(data.title).toBe("期中家长会方案");
      expect((data.agenda as unknown[]).length).toBe(6);
      expect((data.talkingPoints as string[]).some((point) => point.includes("不公布成绩排名"))).toBe(true);
    },
  },
  {
    name: "class group notice",
    feature: "cn_group_notice",
    url: "/api/teacher/ai/cn/group-notice",
    handler: groupNotice,
    body: { topic: "周五运动会", notes: "周五上午 8:30 在操场集合。" },
    expectDraft: (data) => {
      expect(data.notice).toContain("周五上午 8:30 在操场集合。");
      expect((data.etiquette as string[]).length).toBe(5);
    },
  },
  {
    name: "words for talking with a parent",
    feature: "cn_parent_talk",
    url: "/api/teacher/ai/cn/parent-talk",
    handler: parentTalk,
    body: { topic: "孩子最近作业拖拉", notes: "这周有三次数学作业没有按时交。" },
    expectDraft: (data) => {
      expect(data.facts).toEqual(["这周有三次数学作业没有按时交。"]);
      expect(data.goal).toContain("作业");
    },
  },
  {
    name: "after-school service plan",
    feature: "cn_after_school_service",
    url: "/api/teacher/ai/cn/after-school-service",
    handler: afterSchoolService,
    body: { topic: "体育和科技", notes: "操场和实验室可以用。" },
    expectDraft: (data) => {
      expect((data.schedule as unknown[]).length).toBe(5);
      expect(data.fees).toContain("自愿参加");
      expect(data.fees).toContain("不得与学业成绩、评优评先和各类奖励挂钩");
    },
  },
];

describe.each(FREE)("$name", ({ feature, url, handler, body, expectDraft }) => {
  const draft = (payload: unknown, user: Account = ACCOUNTS.teacher) => call(handler, url, payload, user);

  it("is for a teacher only", async () => {
    expect((await draft(body, null)).status).toBe(401);
    expect((await draft(body, ACCOUNTS.student)).status).toBe(403);
    expect((await draft(body, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft(body, ACCOUNTS.leader)).status).toBe(403);
    expect((await draft(body)).status).toBe(200);
  });

  it("is drafted from what the teacher typed and from nothing else", async () => {
    const { response, payload } = await sentToProvider(() => draft(body));
    const json = await readJson<{ provider: string; data: Record<string, unknown> }>(response);
    expect(json.provider).toBe("demo");
    expectDraft(json.data);
    expect(json.data.checkNote).toContain("AI 草稿");

    // A tool with no class reads nothing from the database.
    expect(Object.keys(payload).sort()).toEqual(["notes", "topic"]);
    expect(payload.topic).toBe(body.topic);
    expect(payload.notes).toBe(body.notes);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("records the action and saves nothing", async () => {
    const before = tables();
    await draft(body);
    expect(auditRows(feature)).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(tables()).toEqual(before);
  });

  it("needs a topic", async () => {
    expect((await draft({ notes: body.notes })).status).toBe(400);
    expect((await draft({ topic: "   " })).status).toBe(400);
  });
});

/* ------------------------------------------------- the two tools about a student */

describe("family education guidance", () => {
  const URL = "/api/teacher/ai/cn/family-edu-advice";
  const BODY = { classId: "cls_g5math", studentId: "stu_maya", notes: "家长反映孩子在家写作业磨蹭。" };
  const draft = (body: unknown, user: Account = ACCOUNTS.teacher) => call(familyEduAdvice, URL, body, user);

  it("is for the teacher of the class only, and for a student of that class", async () => {
    expect((await draft(BODY, null)).status).toBe(401);
    expect((await draft(BODY, ACCOUNTS.student)).status).toBe(403);
    expect((await draft(BODY, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft(BODY, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's class, and a student who is not in this class: reported as missing.
    expect((await draft({ ...BODY, classId: "cls_g7math" })).status).toBe(404);
    expect((await draft({ ...BODY, studentId: "stu_sofia" })).status).toBe(404);
    expect((await draft(BODY)).status).toBe(200);
  });

  it("uses the student's first name, the work counts and the approved feedback, and no full name", async () => {
    const { response, payload } = await sentToProvider(() => draft(BODY));
    const body = await readJson<{
      data: { title: string; advice: { aspect: string; basis: string }[]; checkNote: string };
      figures: Record<string, number>;
    }>(response);

    expect(body.data.title).toContain("Maya");
    expect(body.data.advice.every((entry) => entry.basis.includes("《"))).toBe(true);
    expect(body.data.checkNote).toContain("AI 草稿");
    // The counts the draft rests on come back beside it, worked out by rule.
    expect(body.figures).toEqual(payload.work);

    expect(payload.studentFirstName).toBe("Maya");
    expect(payload.gradeLevel).toBe(5);
    expect(payload.stage).toBe("小学");
    expect(payload.notes).toBe(BODY.notes);
    // Nothing else is gathered: no attendance, no mark for one piece of work, no behaviour incident.
    expect(Object.keys(payload).sort()).toEqual(["feedback", "gradeLevel", "notes", "stage", "studentFirstName", "work"]);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
  });

  it("records the action and saves nothing", async () => {
    const before = tables();
    await draft(BODY);
    expect(auditRows("cn_family_edu_advice")).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(tables()).toEqual(before);
  });

  it("needs a class and a student", async () => {
    expect((await draft({ studentId: "stu_maya" })).status).toBe(400);
    expect((await draft({ classId: "cls_g5math" })).status).toBe(400);
  });
});

describe("care and support plan", () => {
  const URL = "/api/teacher/ai/cn/care-plan";
  const BODY = { classId: "cls_g5math", studentId: "stu_maya", notes: "孩子的父母在外地工作，平时由奶奶照看。" };
  const draft = (body: unknown, user: Account = ACCOUNTS.teacher) => call(carePlan, URL, body, user);

  it("is for the teacher of the class only, and for a student of that class", async () => {
    expect((await draft(BODY, null)).status).toBe(401);
    expect((await draft(BODY, ACCOUNTS.student)).status).toBe(403);
    expect((await draft(BODY, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft(BODY, ACCOUNTS.leader)).status).toBe(403);
    expect((await draft({ ...BODY, classId: "cls_g7math" })).status).toBe(404);
    expect((await draft({ ...BODY, studentId: "stu_sofia" })).status).toBe(404);
    expect((await draft(BODY)).status).toBe(200);
  });

  it("names roles, labels nobody, and returns the counts it used", async () => {
    const { response, payload } = await sentToProvider(() => draft(BODY));
    const body = await readJson<{
      data: { title: string; measures: { measure: string; owner: string }[]; checkNote: string };
      figures: Record<string, number>;
    }>(response);

    expect(body.data.title).toBe("Maya同学关爱支持计划");
    expect(body.data.measures.every((entry) => ["班主任", "心理教师", "德育处"].includes(entry.owner))).toBe(true);
    expect(body.data.measures.map((entry) => entry.measure).join("")).toContain("帮助孩子与在外工作的父母保持联系");
    expect(body.data.checkNote).toContain("AI 草稿");
    expect(body.figures).toEqual({ ...(payload.attendance as object), ...(payload.work as object) });

    expect(payload.studentFirstName).toBe("Maya");
    expect(payload.gradeLevel).toBe(5);
    expect(Object.keys(payload).sort()).toEqual(["attendance", "gradeLevel", "notes", "stage", "studentFirstName", "work"]);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    // A plan for a family is built from counts and what the teacher typed: no risk level, no incident.
    expect(sent).not.toContain("risk");
    expect(sent).not.toContain("incident");
  });

  it("records the action and saves nothing", async () => {
    const before = tables();
    await draft(BODY);
    expect(auditRows("cn_care_plan")).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(tables()).toEqual(before);
  });

  it("needs a class and a student", async () => {
    expect((await draft({ studentId: "stu_maya" })).status).toBe(400);
    expect((await draft({ classId: "cls_g5math" })).status).toBe(400);
  });
});
