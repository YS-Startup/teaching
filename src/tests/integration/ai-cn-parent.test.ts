import { beforeEach, describe, expect, it } from "vitest";
import { POST as examFamilySupport } from "@/app/api/parent/ai/cn/exam-family-support/route";
import { POST as familyEduDuties } from "@/app/api/parent/ai/cn/family-edu-duties/route";
import { POST as parentChildTalk } from "@/app/api/parent/ai/cn/parent-child-talk/route";
import { POST as screenTimePact } from "@/app/api/parent/ai/cn/screen-time-pact/route";
import { POST as sleepEyeCare } from "@/app/api/parent/ai/cn/sleep-eye-care/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import type { Role } from "@/lib/types";
import { auditRows, rowCount, sentToProvider } from "../china-helpers";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";

useTestDb();
beforeEach(() => resetAiRateLimit());

type Handler = (request: Request) => Promise<Response>;
type Account = { id: string; role: Role } | null;

const call = (handler: Handler, url: string, body: unknown, user: Account = ACCOUNTS.parent) =>
  handler(apiRequest(url, { method: "POST", body, user: user ?? undefined }));

const tables = () => [rowCount("assignments"), rowCount("submissions"), rowCount("messages"), rowCount("announcements")];
/** What each of these five tools may send about a child; a tool adds only the keys named beside it. */
const BASE_KEYS = ["childFirstName", "gradeLevel", "notes", "stage"];

const TOOLS: {
  name: string;
  feature: string;
  url: string;
  handler: Handler;
  body: Record<string, string>;
  /** Keys this tool sends beyond the ones every parent tool sends. */
  extraKeys?: string[];
  expectDraft: (data: Record<string, unknown>) => void;
}[] = [
  {
    name: "screen time agreement",
    feature: "cn_screen_time_pact",
    url: "/api/parent/ai/cn/screen-time-pact",
    handler: screenTimePact,
    body: { studentId: "stu_maya", notes: "" },
    expectDraft: (data) => {
      expect((data.clauses as unknown[]).length).toBeGreaterThanOrEqual(4);
      expect((data.consequences as string[]).join("")).toContain("不使用讽刺、羞辱");
    },
  },
  {
    name: "sleep and eye care",
    feature: "cn_sleep_eye_care",
    url: "/api/parent/ai/cn/sleep-eye-care",
    handler: sleepEyeCare,
    body: { studentId: "stu_maya", notes: "" },
    extraKeys: ["sleepHours"],
    expectDraft: (data) => {
      expect((data.routine as { time: string }[]).at(-1)?.time).toBe("21:00");
      expect(data.seekHelp).toContain("医生");
    },
  },
  {
    name: "talking with a child",
    feature: "cn_parent_child_talk",
    url: "/api/parent/ai/cn/parent-child-talk",
    handler: parentChildTalk,
    body: { studentId: "stu_maya", topic: "这次考试没考好", notes: "" },
    extraKeys: ["topic"],
    expectDraft: (data) => {
      expect(data.title).toBe("和Maya聊“这次考试没考好”");
      expect((data.phrases as string[]).some((phrase) => phrase.includes("Maya"))).toBe(true);
    },
  },
  {
    name: "support through exam season",
    feature: "cn_exam_family_support",
    url: "/api/parent/ai/cn/exam-family-support",
    handler: examFamilySupport,
    body: { studentId: "stu_maya", notes: "" },
    expectDraft: (data) => {
      expect((data.signs as string[]).at(-1)).toContain("班主任");
      expect(data.avoid).toContain("不把成绩和奖励、惩罚或零花钱挂钩。");
    },
  },
  {
    name: "duties of a guardian",
    feature: "cn_family_edu_duties",
    url: "/api/parent/ai/cn/family-edu-duties",
    handler: familyEduDuties,
    body: { studentId: "stu_maya", notes: "" },
    expectDraft: (data) => {
      const duties = data.duties as { basis: string }[];
      expect(duties.length).toBeGreaterThanOrEqual(5);
      expect(duties.every((entry) => entry.basis.includes("《家庭教育促进法》"))).toBe(true);
    },
  },
];

describe.each(TOOLS)("$name", ({ feature, url, handler, body, extraKeys = [], expectDraft }) => {
  const draft = (payload: unknown, user: Account = ACCOUNTS.parent) => call(handler, url, payload, user);

  it("is for a parent, and only for their own child", async () => {
    expect((await draft(body, null)).status).toBe(401);
    expect((await draft(body, ACCOUNTS.student)).status).toBe(403);
    expect((await draft(body, ACCOUNTS.teacher)).status).toBe(403);
    expect((await draft(body, ACCOUNTS.leader)).status).toBe(403);
    // Another family's child: reported as missing, so nothing about the child leaks.
    expect((await draft({ ...body, studentId: "stu_sofia" })).status).toBe(404);
    expect((await draft(body)).status).toBe(200);
  });

  it("is labelled as written by AI and uses only the child's first name", async () => {
    const { response, payload } = await sentToProvider(() => draft(body));
    const json = await readJson<{ provider: string; data: Record<string, unknown> }>(response);
    expect(json.provider).toBe("demo");
    expectDraft(json.data);
    expect(json.data.checkNote).toContain("不是教师的报告");

    expect(payload.childFirstName).toBe("Maya");
    expect(payload.gradeLevel).toBe(5);
    expect(payload.stage).toBe("小学");
    // The fields are fixed: a later one, such as a risk level, would fail here.
    expect(Object.keys(payload).sort()).toEqual([...BASE_KEYS, ...extraKeys].sort());
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    // No mark, no attendance and no comparison with another child reaches the provider.
    expect(sent).not.toContain("score");
    expect(sent).not.toContain("attendance");
    expect(sent).not.toContain("Sofia");
  });

  it("records the action and saves nothing", async () => {
    const before = tables();
    await draft(body);
    expect(auditRows(feature)).toEqual([
      { actorId: ACCOUNTS.parent.id, actorRole: "parent", status: "ok", provider: "demo" },
    ]);
    expect(tables()).toEqual(before);
  });

  it("needs a child", async () => {
    expect((await draft({})).status).toBe(400);
  });
});

describe("sleep and eye care: the hours are worked out by rule", () => {
  const URL = "/api/parent/ai/cn/sleep-eye-care";
  const draft = (body: unknown, user: Account = ACCOUNTS.parent) => call(sleepEyeCare, URL, body, user);

  it("sends the hours of sleep for the child's stage and returns them beside the draft", async () => {
    const { response, payload } = await sentToProvider(() => draft({ studentId: "stu_maya", notes: "" }));
    const body = await readJson<{ data: { routine: { time: string; advice: string }[] }; figures: { sleepHours: number } }>(response);

    // Grade 5 is primary: 10 hours, so a 7:00 start means a 21:00 bedtime.
    expect(payload.sleepHours).toBe(10);
    expect(body.figures.sleepHours).toBe(10);
    expect(body.data.routine.at(-1)?.time).toBe("21:00");
    expect(body.data.routine.at(-1)?.advice).toContain("10 小时");
  });

  it("uses the stage's own hours for an older child", async () => {
    // Leo is in grade 7 and is the same parent's child.
    const { response, payload } = await sentToProvider(() => draft({ studentId: "stu_leo", notes: "" }));
    const body = await readJson<{ data: { routine: { time: string }[] }; figures: { sleepHours: number } }>(response);
    expect(payload.stage).toBe("初中");
    expect(payload.sleepHours).toBe(9);
    expect(body.figures.sleepHours).toBe(9);
    expect(body.data.routine.at(-1)?.time).toBe("21:40");
  });
});

describe("talking with a child: the topic comes from the parent", () => {
  const URL = "/api/parent/ai/cn/parent-child-talk";
  const draft = (body: unknown, user: Account = ACCOUNTS.parent) => call(parentChildTalk, URL, body, user);

  it("sends the topic the parent typed", async () => {
    const { payload } = await sentToProvider(() => draft({ studentId: "stu_maya", topic: "作业拖拉", notes: "每天写到十点。" }));
    expect(payload.topic).toBe("作业拖拉");
    expect(payload.notes).toBe("每天写到十点。");
  });

  it("needs a child and a topic", async () => {
    expect((await draft({ studentId: "stu_maya" })).status).toBe(400);
    expect((await draft({ topic: "作业拖拉" })).status).toBe(400);
  });
});
