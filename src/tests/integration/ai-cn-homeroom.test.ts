import { beforeEach, describe, expect, it } from "vitest";
import { POST as classMeeting } from "@/app/api/teacher/ai/cn/class-meeting/route";
import { POST as flagSpeech } from "@/app/api/teacher/ai/cn/flag-speech/route";
import { POST as classRules } from "@/app/api/teacher/ai/cn/class-rules/route";
import { POST as homeVisitOutline } from "@/app/api/teacher/ai/cn/home-visit-outline/route";
import { POST as bullyingLesson } from "@/app/api/teacher/ai/cn/bullying-lesson/route";
import { POST as mentalHealthLesson } from "@/app/api/teacher/ai/cn/mental-health-lesson/route";
import { POST as safetyLesson } from "@/app/api/teacher/ai/cn/safety-lesson/route";
import { POST as laborEducation } from "@/app/api/teacher/ai/cn/labor-education/route";
import { POST as aestheticActivity } from "@/app/api/teacher/ai/cn/aesthetic-activity/route";
import { POST as cultureEducation } from "@/app/api/teacher/ai/cn/culture-education/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../china-helpers";
import type { Role } from "@/lib/types";

useTestDb();
beforeEach(() => resetAiRateLimit());

type Post = (request: Request) => Promise<Response>;
type Account = { id: string; role: Role } | null;

const call = (post: Post, url: string, body: unknown, user: Account = ACCOUNTS.teacher) =>
  post(apiRequest(url, { method: "POST", body, user: user ?? undefined }));

/** A tool that works on the topic the teacher typed and reads nothing from the database. */
interface FreeTool {
  feature: string;
  url: string;
  post: Post;
  topic: string;
  /** A key of the draft, and something the draft says. */
  key: string;
  says: string;
}

const FREE: FreeTool[] = [
  { feature: "cn_class_meeting", url: "/api/teacher/ai/cn/class-meeting", post: classMeeting, topic: "文明礼仪", key: "stages", says: "主题班会" },
  { feature: "cn_flag_speech", url: "/api/teacher/ai/cn/flag-speech", post: flagSpeech, topic: "劳动最光荣", key: "speech", says: "环卫工人" },
  { feature: "cn_class_rules", url: "/api/teacher/ai/cn/class-rules", post: classRules, topic: "课间纪律", key: "rules", says: "举手" },
  { feature: "cn_home_visit_outline", url: "/api/teacher/ai/cn/home-visit-outline", post: homeVisitOutline, topic: "学习困难", key: "questions", says: "家访提纲" },
  { feature: "cn_bullying_lesson", url: "/api/teacher/ai/cn/bullying-lesson", post: bullyingLesson, topic: "起外号", key: "channels", says: "心理辅导室" },
  { feature: "cn_mental_health_lesson", url: "/api/teacher/ai/cn/mental-health-lesson", post: mentalHealthLesson, topic: "考试焦虑", key: "referral", says: "心理辅导室" },
  { feature: "cn_safety_lesson", url: "/api/teacher/ai/cn/safety-lesson", post: safetyLesson, topic: "交通安全", key: "mnemonic", says: "一停二看三通过" },
];

/** A tool that works on one of the teacher's own classes. */
interface ClassTool {
  feature: string;
  url: string;
  post: Post;
  topic: string;
  key: string;
  says: string;
}

const CLASS_TOOLS: ClassTool[] = [
  { feature: "cn_labor_education", url: "/api/teacher/ai/cn/labor-education", post: laborEducation, topic: "整理书包", key: "tasks", says: "整理书包和书桌" },
  { feature: "cn_aesthetic_activity", url: "/api/teacher/ai/cn/aesthetic-activity", post: aestheticActivity, topic: "书法", key: "activities", says: "书法" },
  { feature: "cn_culture_education", url: "/api/teacher/ai/cn/culture-education", post: cultureEducation, topic: "中秋节", key: "classics", says: "水调歌头" },
];

const TABLES = ["assignments", "submissions", "messages", "classes", "users"];

describe("the homeroom tools that take a topic", () => {
  it.each(FREE)("$feature is for a teacher only", async ({ url, post, topic }) => {
    expect((await call(post, url, { topic }, null)).status).toBe(401);
    expect((await call(post, url, { topic }, ACCOUNTS.student)).status).toBe(403);
    expect((await call(post, url, { topic }, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(post, url, { topic }, ACCOUNTS.leader)).status).toBe(403);
    expect((await call(post, url, { topic })).status).toBe(200);
  });

  it.each(FREE)("$feature drafts from the topic and sends nothing else", async ({ url, post, topic, key, says }) => {
    const notes = "  班里最近的情况是……  ";
    const { response, payload } = await sentToProvider(() => call(post, url, { topic, notes }));
    const body = await readJson<{ data: Record<string, unknown>; provider: string; fallback: boolean }>(response);
    expect(body.provider).toBe("demo");
    expect(body.fallback).toBe(false);
    expect(body.data[key]).toBeDefined();
    expect(JSON.stringify(body.data)).toContain(says);
    expect((body.data.checkNote as string)).toContain("AI 草稿");

    // Nothing from the database reaches a topic-only tool.
    expect(Object.keys(payload).sort()).toEqual(["notes", "topic"]);
    expect(payload.topic).toBe(topic);
    expect(payload.notes).toBe("班里最近的情况是……");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Sofia Martinez");
    expect(sent).not.toContain("Rivera");
    expect(sent).not.toContain("Grade 5 Math");
  });

  it.each(FREE)("$feature records the action and saves nothing", async ({ feature, url, post, topic }) => {
    const before = TABLES.map((table) => rowCount(table));
    await call(post, url, { topic, notes: "" });
    expect(auditRows(feature)).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(TABLES.map((table) => rowCount(table))).toEqual(before);
  });

  it.each(FREE)("$feature needs a topic of at least two characters", async ({ url, post }) => {
    expect((await call(post, url, {})).status).toBe(400);
    expect((await call(post, url, { topic: "分" })).status).toBe(400);
    expect((await call(post, url, { topic: "   " })).status).toBe(400);
    expect((await call(post, url, { notes: "只有备注" })).status).toBe(400);
  });

  it.each(FREE)("$feature trims and caps what the teacher typed", async ({ url, post }) => {
    const { response, payload } = await sentToProvider(() =>
      call(post, url, { topic: `  ${"主题".repeat(150)}  `, notes: "备".repeat(3000) }),
    );
    expect(response.status).toBe(200);
    expect((payload.topic as string).length).toBe(200);
    expect((payload.notes as string).length).toBe(2000);
  });

  it("keeps a flag-raising speech on the longest theme a teacher can type inside two to three minutes", async () => {
    // As long as the route takes: one theme the bank holds, and one it does not.
    for (const topic of ["安全".repeat(100), "怎样把每天的课间十分钟过得既充实又有意义".repeat(10).slice(0, 200)]) {
      const response = await call(flagSpeech, "/api/teacher/ai/cn/flag-speech", { topic, notes: "" });
      expect(response.status).toBe(200);
      const body = await readJson<{ data: { speech: string; minutes: number; checkNote: string } }>(response);
      const heard = body.data.speech.replace(/\s/g, "").length;
      expect(heard, topic.slice(0, 4)).toBeGreaterThanOrEqual(400);
      expect(heard, topic.slice(0, 4)).toBeLessThanOrEqual(600);
      expect(body.data.minutes, topic.slice(0, 4)).toBeGreaterThanOrEqual(2);
      expect(body.data.minutes, topic.slice(0, 4)).toBeLessThanOrEqual(3);
      expect(body.data.speech).not.toContain(topic);
      expect(body.data.checkNote).toContain("AI 草稿");
    }
  });
});

describe("the homeroom tools that work on a class", () => {
  const body = (topic: string) => ({ classId: "cls_g5math", topic, notes: "班里最近的情况是……" });

  it.each(CLASS_TOOLS)("$feature is for the teacher of the class only", async ({ url, post, topic }) => {
    expect((await call(post, url, body(topic), null)).status).toBe(401);
    expect((await call(post, url, body(topic), ACCOUNTS.student)).status).toBe(403);
    expect((await call(post, url, body(topic), ACCOUNTS.parent)).status).toBe(403);
    expect((await call(post, url, body(topic), ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's class, and a class that does not exist: both reported as missing.
    expect((await call(post, url, body(topic), ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(post, url, { ...body(topic), classId: "cls_nope" })).status).toBe(404);
    expect((await call(post, url, body(topic))).status).toBe(200);
  });

  it.each(CLASS_TOOLS)("$feature sends the class's subject and stage, and no student's name", async ({ url, post, topic, key, says }) => {
    const { response, payload } = await sentToProvider(() => call(post, url, body(topic)));
    const json = await readJson<{ data: Record<string, unknown>; provider: string }>(response);
    expect(json.provider).toBe("demo");
    expect(json.data[key]).toBeDefined();
    expect(JSON.stringify(json.data)).toContain(says);
    expect((json.data.checkNote as string)).toContain("AI 草稿");

    expect(payload.topic).toBe(topic);
    expect(payload.subjectZh).toBe("数学");
    expect(payload.stage).toBe("小学");
    expect(payload.gradeLevel).toBe(5);
    expect(payload.competencies).toContain("运算能力");
    expect(payload.notes).toBe("班里最近的情况是……");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Sofia Martinez");
    expect(sent).not.toContain("Rivera");
    // The class's name is not sent either.
    expect(sent).not.toContain("Grade 5 Math");
  });

  it.each(CLASS_TOOLS)("$feature records the action and saves nothing", async ({ feature, url, post, topic }) => {
    const before = TABLES.map((table) => rowCount(table));
    await call(post, url, body(topic));
    expect(auditRows(feature)).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(TABLES.map((table) => rowCount(table))).toEqual(before);
  });

  it.each(CLASS_TOOLS)("$feature needs a class and a topic of at least two characters", async ({ url, post, topic }) => {
    expect((await call(post, url, { topic })).status).toBe(400);
    expect((await call(post, url, { classId: "cls_g5math" })).status).toBe(400);
    expect((await call(post, url, { classId: "cls_g5math", topic: "分" })).status).toBe(400);
  });

  it.each(CLASS_TOOLS)("$feature caps the notes", async ({ url, post, topic }) => {
    const { response, payload } = await sentToProvider(() =>
      call(post, url, { classId: "cls_g5math", topic, notes: "备".repeat(3000) }),
    );
    expect(response.status).toBe(200);
    expect((payload.notes as string).length).toBe(1000);
  });
});
