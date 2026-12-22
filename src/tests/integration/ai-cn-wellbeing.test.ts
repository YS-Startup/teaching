import { beforeEach, describe, expect, it } from "vitest";
import { POST as diseaseControl } from "@/app/api/leader/ai/cn/disease-control/route";
import { POST as emergencyPlan } from "@/app/api/leader/ai/cn/emergency-plan/route";
import { POST as foodSafety } from "@/app/api/leader/ai/cn/food-safety/route";
import { POST as psychCrisisPlan } from "@/app/api/leader/ai/cn/psych-crisis-plan/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../china-helpers";
import type { Role } from "@/lib/types";

/**
 * The safety and health routes: who may ask, what is sent to the provider,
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
  expect(sent).not.toContain("excerpt");
};

describe("emergency response plan", () => {
  const URL = "/api/leader/ai/cn/emergency-plan";
  const draft = call(emergencyPlan, URL);

  it("is for a school leader only", async () => {
    expect((await draft({ scenario: "火灾" }, null)).status).toBe(401);
    expect((await draft({ scenario: "火灾" }, ACCOUNTS.student)).status).toBe(403);
    expect((await draft({ scenario: "火灾" }, ACCOUNTS.teacher)).status).toBe(403);
    expect((await draft({ scenario: "火灾" }, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft({ scenario: "火灾" })).status).toBe(200);
  });

  it("sends the school and the event, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => draft({ scenario: "地震", notes: "教学楼年代较久。" }));
    const body = await readJson<{ data: { title: string; response: { owner: string }[]; checkNote: string }; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.title).toContain("地震");
    expect(body.data.response.length).toBeGreaterThan(0);
    expect(body.data.checkNote).toContain("应急管理部门");

    expect(payload.schoolName).toBe("Maple Grove K-8 School");
    expect(payload.scenario).toBe("地震");
    expect(payload.notes).toBe("教学楼年代较久。");
    noStudentName(payload);
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("announcements");
    await draft({ scenario: "火灾" });
    expect(auditRows("cn_emergency_plan")).toEqual([
      { actorId: ACCOUNTS.leader.id, actorRole: "leader", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("announcements")).toBe(before);
  });

  it("needs an event", async () => {
    expect((await draft({})).status).toBe(400);
    expect((await draft({ scenario: " " })).status).toBe(400);
  });
});

describe("food safety and nutrition", () => {
  const URL = "/api/leader/ai/cn/food-safety";
  const MENU = "周一：米饭、红烧鸡腿、炒青菜\n周二：馒头、油炸小酥肉、牛奶";
  const draft = call(foodSafety, URL);

  it("is for a school leader only", async () => {
    expect((await draft({ menu: MENU }, null)).status).toBe(401);
    expect((await draft({ menu: MENU }, ACCOUNTS.student)).status).toBe(403);
    expect((await draft({ menu: MENU }, ACCOUNTS.teacher)).status).toBe(403);
    expect((await draft({ menu: MENU }, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft({ menu: MENU })).status).toBe(200);
  });

  it("sends the menu and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => draft({ menu: MENU }));
    const body = await readJson<{ data: { opinion: string; safety: string[]; checkNote: string } }>(response);
    expect(body.data.opinion).toContain("Maple Grove K-8 School");
    expect(body.data.safety.join("")).toContain("留样");
    expect(body.data.checkNote).toContain("市场监督管理");

    expect(payload.schoolName).toBe("Maple Grove K-8 School");
    expect(payload.menu).toBe(MENU);
    noStudentName(payload);
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("announcements");
    await draft({ menu: MENU });
    expect(auditRows("cn_food_safety")).toEqual([
      { actorId: ACCOUNTS.leader.id, actorRole: "leader", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("announcements")).toBe(before);
  });

  it("needs a menu or a concern", async () => {
    expect((await draft({})).status).toBe(400);
    expect((await draft({ menu: "太咸" })).status).toBe(400);
  });

  it("counts every line of a long menu and says that only the first forty were read", async () => {
    const long = Array.from({ length: 50 }, (_, index) => `第 ${index + 1} 天：米饭、炒青菜、清蒸鱼`).join("\n");
    const response = await draft({ menu: long });
    const body = await readJson<{ data: { opinion: string; checkNote: string } }>(response);
    expect(body.data.opinion).toContain("共 50 项");
    expect(body.data.opinion).toContain("只读取了前 40 项");
    expect(body.data.checkNote).toContain("其余部分未审阅");
  });
});

describe("infectious disease control", () => {
  const URL = "/api/leader/ai/cn/disease-control";
  const draft = call(diseaseControl, URL);

  it("is for a school leader only", async () => {
    expect((await draft({ scenario: "流感" }, null)).status).toBe(401);
    expect((await draft({ scenario: "流感" }, ACCOUNTS.student)).status).toBe(403);
    expect((await draft({ scenario: "流感" }, ACCOUNTS.teacher)).status).toBe(403);
    expect((await draft({ scenario: "流感" }, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft({ scenario: "流感" })).status).toBe(200);
  });

  it("sends the situation and no student's name", async () => {
    const { response, payload } = await sentToProvider(() =>
      draft({ scenario: "五年级出现多例流感样症状", notes: "家长群有未经核实的消息。" }),
    );
    const body = await readJson<{ data: { title: string; measures: { basis: string }[]; reporting: string[] } }>(response);
    expect(body.data.title).toContain("流感");
    expect(body.data.measures.map((entry) => entry.basis)).toContain("晨午检");
    expect(body.data.reporting.join("")).toContain("疾控中心");

    expect(payload.scenario).toBe("五年级出现多例流感样症状");
    expect(payload.notes).toBe("家长群有未经核实的消息。");
    noStudentName(payload);
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("announcements");
    await draft({ scenario: "水痘" });
    expect(auditRows("cn_disease_control")).toEqual([
      { actorId: ACCOUNTS.leader.id, actorRole: "leader", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("announcements")).toBe(before);
  });

  it("needs a disease or a situation", async () => {
    expect((await draft({})).status).toBe(400);
    expect((await draft({ scenario: "流" })).status).toBe(400);
  });
});

describe("psychological crisis plan", () => {
  const URL = "/api/leader/ai/cn/psych-crisis-plan";
  const draft = call(psychCrisisPlan, URL);

  it("is for a school leader only", async () => {
    expect((await draft({}, null)).status).toBe(401);
    expect((await draft({}, ACCOUNTS.student)).status).toBe(403);
    expect((await draft({}, ACCOUNTS.teacher)).status).toBe(403);
    expect((await draft({}, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft({})).status).toBe(200);
  });

  it("sends counts of alerts and nothing about a student", async () => {
    const { response, payload } = await sentToProvider(() => draft({ notes: "只有一名兼职心理教师。" }));
    const body = await readJson<{
      data: { referral: string[]; training: string[]; checkNote: string };
      figures: { alertTotal: number; alertHigh: number; alertUnresolved: number };
    }>(response);
    const alerts = payload.alerts as {
      total: number;
      high: number;
      unresolved: number;
      byCategory: { category: string; count: number }[];
    };
    expect(body.data.referral.join("")).toContain("精神卫生中心");
    expect(body.data.checkNote).toContain("不得用于诊断");
    expect(body.figures.alertTotal).toBe(alerts.total);
    expect(body.figures.alertHigh).toBe(alerts.high);
    expect(body.figures.alertUnresolved).toBe(alerts.unresolved);
    expect(body.data.training.join("")).toContain(alerts.total > 0 ? `${alerts.total} 条预警` : "没有记录预警");
    // Alerts that are acknowledged but not resolved are not counted as handled.
    if (alerts.total > 0) {
      expect(body.data.training.join("")).toContain(`尚未处理完毕 ${alerts.unresolved} 条`);
      expect(body.data.training.join("")).not.toContain("未处理 0 条");
    }

    expect(payload.schoolName).toBe("Maple Grove K-8 School");
    expect(payload.periodDays).toBe(30);
    expect(payload.notes).toBe("只有一名兼职心理教师。");
    for (const row of alerts.byCategory) expect(Object.keys(row).sort()).toEqual(["category", "count"]);
    noStudentName(payload);
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("announcements");
    await draft({});
    expect(auditRows("cn_psych_crisis_plan")).toEqual([
      { actorId: ACCOUNTS.leader.id, actorRole: "leader", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("announcements")).toBe(before);
  });
});
