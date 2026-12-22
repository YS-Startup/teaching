import { beforeEach, describe, expect, it } from "vitest";
import { POST as aiDivide } from "@/app/api/leader/ai/ai-divide/route";
import { POST as mobileStudentsReport } from "@/app/api/leader/ai/mobile-students-report/route";
import { POST as ruralSupport } from "@/app/api/leader/ai/rural-support/route";
import { POST as schoolGroupPlan } from "@/app/api/leader/ai/school-group-plan/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../tools-helpers";
import type { Role } from "@/lib/types";

/**
 * The district and equity routes: who may ask, what is sent to the provider,
 * what comes back beside the draft, the audit row, and that nothing is saved.
 */

useTestDb();
beforeEach(() => resetAiRateLimit());

const STUDENT_NAMES = ["Maya Lin", "Leo Lin", "Ruby Chen", "Hannah Novak"];

const call = (handler: (request: Request) => Promise<Response>, url: string) =>
  (body: unknown, user: { id: string; role: Role } | null = ACCOUNTS.leader) =>
    handler(apiRequest(url, { method: "POST", body, user: user ?? undefined }));

const noStudentName = (payload: Record<string, unknown>) => {
  const sent = JSON.stringify(payload);
  for (const name of STUDENT_NAMES) expect(sent).not.toContain(name);
};

describe("school group support plan", () => {
  const URL = "/api/leader/ai/school-group-plan";
  const NOTES = "集团由三所学校组成，成员校以青年教师为主。";
  const draft = call(schoolGroupPlan, URL);

  it("is for a school leader only", async () => {
    expect((await draft({ notes: NOTES }, null)).status).toBe(401);
    expect((await draft({ notes: NOTES }, ACCOUNTS.student)).status).toBe(403);
    expect((await draft({ notes: NOTES }, ACCOUNTS.teacher)).status).toBe(403);
    expect((await draft({ notes: NOTES }, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft({ notes: NOTES })).status).toBe(200);
  });

  it("sends the school's name and the leader's notes, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => draft({ notes: NOTES }));
    const body = await readJson<{ data: { title: string; measures: { owner: string }[] }; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.title).toContain("Maple Grove K-8 School");
    expect(body.data.measures.map((entry) => entry.owner)).toContain("牵头校");

    expect(payload.schoolName).toBe("Maple Grove K-8 School");
    expect(payload.notes).toBe(NOTES);
    noStudentName(payload);
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("announcements");
    await draft({ notes: NOTES });
    expect(auditRows("school_group_plan")).toEqual([
      { actorId: ACCOUNTS.leader.id, actorRole: "leader", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("announcements")).toBe(before);
  });

  it("needs a description of the group", async () => {
    expect((await draft({})).status).toBe(400);
    expect((await draft({ notes: "三所" })).status).toBe(400);
  });
});

describe("rural education support", () => {
  const URL = "/api/leader/ai/rural-support";
  const NOTES = "对口支持两所乡村小学，设备较旧，留守儿童较多。";
  const draft = call(ruralSupport, URL);

  it("is for a school leader only", async () => {
    expect((await draft({ notes: NOTES }, null)).status).toBe(401);
    expect((await draft({ notes: NOTES }, ACCOUNTS.student)).status).toBe(403);
    expect((await draft({ notes: NOTES }, ACCOUNTS.teacher)).status).toBe(403);
    expect((await draft({ notes: NOTES }, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft({ notes: NOTES })).status).toBe(200);
  });

  it("sends the leader's notes and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => draft({ notes: NOTES }));
    const body = await readJson<{ data: { resources: string[]; checkNote: string } }>(response);
    expect(body.data.resources.join("")).toContain("国家智慧教育平台");
    expect(body.data.resources.join("")).not.toMatch(/https?:\/\//);
    expect(body.data.checkNote).toContain("AI 草稿");

    expect(payload.notes).toBe(NOTES);
    noStudentName(payload);
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("announcements");
    await draft({ notes: NOTES });
    expect(auditRows("rural_support")).toEqual([
      { actorId: ACCOUNTS.leader.id, actorRole: "leader", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("announcements")).toBe(before);
  });

  it("needs a description of the schools", async () => {
    expect((await draft({})).status).toBe(400);
    expect((await draft({ notes: "两所" })).status).toBe(400);
  });
});

describe("digital divide assessment", () => {
  const URL = "/api/leader/ai/ai-divide";
  const draft = call(aiDivide, URL);

  it("is for a school leader only", async () => {
    expect((await draft({}, null)).status).toBe(401);
    expect((await draft({}, ACCOUNTS.student)).status).toBe(403);
    expect((await draft({}, ACCOUNTS.teacher)).status).toBe(403);
    expect((await draft({}, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft({})).status).toBe(200);
  });

  it("sends the school's own counts and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => draft({ notes: "七年级空间开放时间较短。" }));
    const body = await readJson<{
      data: { assessment: string; limits: string; gaps: string[] };
      figures: { sessions: number; students: number; minutes: number; studentsInSchool: number; granted: number; revoked: number; none: number };
    }>(response);
    const usage = payload.usage as { sessions: number; students: number; minutes: number };
    const consent = payload.consent as { students: number; granted: number; revoked: number; none: number };

    expect(body.figures.sessions).toBe(usage.sessions);
    expect(body.figures.students).toBe(usage.students);
    expect(body.figures.minutes).toBe(usage.minutes);
    expect(body.figures.studentsInSchool).toBe(consent.students);
    expect(body.figures.granted).toBe(consent.granted);
    expect(body.figures.revoked).toBe(consent.revoked);
    expect(body.figures.none).toBe(consent.none);
    expect(body.data.assessment).toContain(`${usage.sessions} 次`);
    expect(body.data.limits).toContain("家中是否有设备或网络");

    expect(payload.periodDays).toBe(30);
    expect(payload.notes).toBe("七年级空间开放时间较短。");
    noStudentName(payload);
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("announcements");
    await draft({});
    expect(auditRows("ai_divide")).toEqual([
      { actorId: ACCOUNTS.leader.id, actorRole: "leader", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("announcements")).toBe(before);
  });
});

describe("migrant and left-behind children report", () => {
  const URL = "/api/leader/ai/mobile-students-report";
  const NOTES = "本学期有随迁子女 12 人、留守儿童 9 人。";
  const draft = call(mobileStudentsReport, URL);

  it("is for a school leader only", async () => {
    expect((await draft({ notes: NOTES }, null)).status).toBe(401);
    expect((await draft({ notes: NOTES }, ACCOUNTS.student)).status).toBe(403);
    expect((await draft({ notes: NOTES }, ACCOUNTS.teacher)).status).toBe(403);
    expect((await draft({ notes: NOTES }, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft({ notes: NOTES })).status).toBe(200);
  });

  it("tells the provider that the platform holds nothing about a student's status", async () => {
    const { response, payload } = await sentToProvider(() => draft({ notes: NOTES }));
    const body = await readJson<{ data: { limits: string; summary: string; situation: string[]; checkNote: string } }>(response);
    expect(payload.platformNote).toContain("平台不保存学生是否为随迁子女或留守儿童的信息");
    expect(body.data.limits).toContain("平台不保存学生是否为随迁子女或留守儿童的信息");
    expect(body.data.limits).toContain("没有使用出勤、成绩或行为记录推断");
    expect(body.data.situation.join("")).toContain("请依据学校学籍记录填写");
    // The offline provider did not read the notes, so the draft must not say that it was composed from them.
    expect(body.data.summary).not.toContain("您填写的情况");
    expect(body.data.checkNote).not.toContain("框架来自您填写的情况说明");
    expect(body.data.checkNote).toContain("没有使用您填写的情况说明");

    expect(payload.notes).toBe(NOTES);
    noStudentName(payload);
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("announcements");
    await draft({ notes: NOTES });
    expect(auditRows("mobile_students_report")).toEqual([
      { actorId: ACCOUNTS.leader.id, actorRole: "leader", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("announcements")).toBe(before);
  });

  it("needs what the school knows", async () => {
    expect((await draft({})).status).toBe(400);
    expect((await draft({ notes: "12人" })).status).toBe(400);
  });
});
