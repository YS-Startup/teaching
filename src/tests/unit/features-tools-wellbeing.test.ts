import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { diseaseControl, type DiseaseControlDraft } from "@/lib/ai/features/wellbeing/disease-control";
import { emergencyPlan, type EmergencyPlanDraft } from "@/lib/ai/features/wellbeing/emergency-plan";
import { foodSafety, type FoodSafetyDraft } from "@/lib/ai/features/wellbeing/food-safety";
import { psychCrisisPlan, type PsychCrisisPlanDraft } from "@/lib/ai/features/wellbeing/psych-crisis-plan";

/**
 * The offline answers of the safety and health tools: what the bank holds,
 * what it says when it holds nothing for the topic, that a malformed payload
 * cannot throw, and that each validator turns away a wrong shape.
 */

const run = async <T>(tool: Parameters<typeof demoProvider.runTool>[0], payload: Record<string, unknown>) =>
  (await demoProvider.runTool(tool, payload)).data as T;

const SCENARIOS = ["火灾", "地震", "食物中毒", "踩踏", "极端天气", "传染病疫情", "校园伤害事件", "其他"];
const OWNERS = ["值班教师", "班主任", "德育处", "校医", "校长"];
const BASES = ["晨午检", "因病缺勤追踪", "消毒通风", "报告疾控和教育局"];

describe("offline emergency plan", () => {
  it.each(SCENARIOS)("holds a plan for %s, owned by roles and never by names", async (scenario) => {
    const draft = await run<EmergencyPlanDraft>("emergency_plan", { schoolName: "Maple Grove K-8 School", scenario, notes: "" });
    expect(draft.title).toContain(scenario);
    expect(draft.title).toContain("Maple Grove K-8 School");
    expect(draft.response.length).toBeGreaterThanOrEqual(3);
    for (const step of draft.response) {
      expect(OWNERS).toContain(step.owner);
      expect(step.deadline.length).toBeGreaterThan(0);
      expect(step.action.length).toBeGreaterThan(0);
    }
    expect(draft.evacuation.length).toBeGreaterThan(0);
    expect(draft.reporting.length).toBeGreaterThan(0);
    expect(draft.drill.length).toBeGreaterThan(0);
    expect(draft.contacts.join("")).toContain("120");
    expect(draft.checkNote).toContain("应急管理部门");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(emergencyPlan.validate(draft)).toBe(true);
  });

  it("falls back to the general plan and says so for an event it does not hold", async () => {
    const draft = await run<EmergencyPlanDraft>("emergency_plan", { schoolName: "本校", scenario: "实验室爆炸", notes: "" });
    expect(draft.title).toContain("实验室爆炸");
    expect(draft.checkNote).toContain("没有收录");
    expect(draft.checkNote).toContain("实验室爆炸");
    for (const step of draft.response) expect(OWNERS).toContain(step.owner);
    expect(emergencyPlan.validate(draft)).toBe(true);
  });

  it("says that the offline provider cannot use the notes", async () => {
    const draft = await run<EmergencyPlanDraft>("emergency_plan", { schoolName: "本校", scenario: "火灾", notes: "东侧楼梯较窄。" });
    expect(draft.checkNote).toContain("无法使用您填写的备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = emergencyPlan.demo({} as never);
    expect(emergencyPlan.validate(draft)).toBe(true);
    expect(draft.response.length).toBeGreaterThan(0);
    const withJunk = emergencyPlan.demo({ schoolName: 7, scenario: null, notes: [] } as never);
    expect(emergencyPlan.validate(withJunk)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = emergencyPlan.demo({ schoolName: "本校", scenario: "火灾", notes: "" });
    expect(emergencyPlan.validate(undefined)).toBe(false);
    expect(emergencyPlan.validate({ ...draft, extra: 1 })).toBe(false);
    expect(emergencyPlan.validate({ ...draft, drill: undefined })).toBe(false);
    expect(emergencyPlan.validate({ ...draft, response: "疏散" })).toBe(false);
    expect(emergencyPlan.validate({ ...draft, response: [{ step: "s", owner: "校长", deadline: "立即" }] })).toBe(false);
    expect(emergencyPlan.validate({ ...draft, response: [{ ...draft.response[0], extra: "x" }] })).toBe(false);
    expect(emergencyPlan.validate({ ...draft, response: [{ ...draft.response[0], owner: 1 }] })).toBe(false);
    expect(emergencyPlan.validate({ ...draft, contacts: [1] })).toBe(false);
  });
});

describe("offline food safety review", () => {
  const MENU = ["周一：米饭、红烧鸡腿、炒青菜、紫菜蛋花汤", "周二：馒头、油炸小酥肉、凉拌黄瓜、牛奶", "周三：米饭、清蒸鱼、炒豆角、苹果"].join("\n");

  it("reads the kinds of food it recognises and flags the ways of cooking", async () => {
    const draft = await run<FoodSafetyDraft>("food_safety", { schoolName: "Maple Grove K-8 School", menu: MENU });
    expect(draft.title).toContain("Maple Grove K-8 School");
    expect(draft.opinion).toContain("3 项");
    const nutrition = draft.nutrition.join("");
    expect(nutrition).toContain("主食");
    expect(nutrition).toContain("蛋白质类");
    expect(nutrition).toContain("蔬菜");
    expect(nutrition).toContain("水果");
    expect(nutrition).toContain("奶类");
    expect(draft.improvements.join("")).toContain("油炸");
    expect(draft.safety.join("")).toContain("留样");
    expect(draft.safety.join("")).toContain("索证索票");
    expect(draft.checkNote).toContain("市场监督管理");
    expect(draft.checkNote).toContain("卫生健康");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(foodSafety.validate(draft)).toBe(true);
  });

  it("says it cannot judge when the text holds no dish it recognises", async () => {
    const draft = await run<FoodSafetyDraft>("food_safety", { schoolName: "本校", menu: "家长反映最近菜偏咸，孩子回家喝水多。" });
    expect(draft.opinion).toContain("未能从中识别出具体菜品");
    expect(draft.checkNote).toContain("未能从填写内容中识别出具体菜品");
    expect(draft.nutrition.length).toBeGreaterThan(0);
    expect(foodSafety.validate(draft)).toBe(true);
  });

  it("counts every line of a long menu and says that it read only the first forty", async () => {
    const long = Array.from({ length: 50 }, (_, index) => `第 ${index + 1} 天：米饭、炒青菜、清蒸鱼`).join("\n");
    const draft = await run<FoodSafetyDraft>("food_safety", { schoolName: "本校", menu: long });
    expect(draft.opinion).toContain("共 50 项");
    expect(draft.opinion).toContain("只读取了前 40 项");
    expect(draft.opinion).not.toContain("共 40 项");
    expect(draft.checkNote).toContain("其余部分未审阅");
    expect(foodSafety.validate(draft)).toBe(true);

    const exact = await run<FoodSafetyDraft>("food_safety", {
      schoolName: "本校",
      menu: Array.from({ length: 40 }, (_, index) => `第 ${index + 1} 天：米饭`).join("\n"),
    });
    expect(exact.opinion).toContain("共 40 项");
    expect(exact.opinion).not.toContain("只读取");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = foodSafety.demo({ menu: 12 } as never);
    expect(foodSafety.validate(draft)).toBe(true);
    expect(draft.opinion).toContain("没有填写菜单");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = foodSafety.demo({ schoolName: "本校", menu: MENU });
    expect(foodSafety.validate(null)).toBe(false);
    expect(foodSafety.validate({ ...draft, unexpected: true })).toBe(false);
    expect(foodSafety.validate({ ...draft, opinion: undefined })).toBe(false);
    expect(foodSafety.validate({ ...draft, safety: { first: "留样" } })).toBe(false);
    expect(foodSafety.validate({ ...draft, nutrition: ["a", 2] })).toBe(false);
  });
});

describe("offline infectious disease control", () => {
  it("names the school measures each step rests on, in words", async () => {
    const draft = await run<DiseaseControlDraft>("disease_control", {
      schoolName: "Maple Grove K-8 School",
      scenario: "五年级两个班一周内出现多例流感样症状",
      notes: "",
    });
    expect(draft.title).toContain("流感");
    expect(draft.measures.length).toBeGreaterThanOrEqual(4);
    for (const entry of draft.measures) {
      expect(BASES).toContain(entry.basis);
      expect(entry.stage.length).toBeGreaterThan(0);
      expect(entry.measure.length).toBeGreaterThan(0);
    }
    expect(draft.morningCheck.join("")).toContain("晨检");
    expect(draft.morningCheck.join("")).toContain("因病缺勤追踪");
    expect(draft.disinfection.join("")).toContain("通风");
    expect(draft.reporting.join("")).toContain("疾控中心");
    expect(draft.reporting.join("")).toContain("教育局");
    expect(draft.family.join("")).toContain("不点名");
    expect(draft.checkNote).toContain("卫生健康部门");
    expect(draft.checkNote).toContain("疾控中心和教育局");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(diseaseControl.validate(draft)).toBe(true);
  });

  it("holds a plan for the diseases a school meets", async () => {
    for (const scenario of ["手足口病", "水痘", "诺如病毒感染", "肺结核", "流行性腮腺炎", "猩红热", "呼吸道传染病"]) {
      const draft = await run<DiseaseControlDraft>("disease_control", { schoolName: "本校", scenario, notes: "" });
      expect(draft.title).toContain(scenario);
      expect(draft.checkNote).not.toContain("没有收录");
      for (const entry of draft.measures) expect(BASES).toContain(entry.basis);
      expect(diseaseControl.validate(draft)).toBe(true);
    }
  });

  it("falls back to the general measures and says so", async () => {
    const draft = await run<DiseaseControlDraft>("disease_control", { schoolName: "本校", scenario: "不明原因的皮疹", notes: "" });
    expect(draft.checkNote).toContain("没有收录");
    expect(draft.checkNote).toContain("不明原因的皮疹");
    expect(diseaseControl.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = diseaseControl.demo({ scenario: 3, notes: null } as never);
    expect(diseaseControl.validate(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = diseaseControl.demo({ schoolName: "本校", scenario: "流感", notes: "" });
    expect(diseaseControl.validate("a string")).toBe(false);
    expect(diseaseControl.validate({ ...draft, extra: [] })).toBe(false);
    expect(diseaseControl.validate({ ...draft, family: undefined })).toBe(false);
    expect(diseaseControl.validate({ ...draft, measures: [{ stage: "日常预防", measure: "晨午检" }] })).toBe(false);
    expect(diseaseControl.validate({ ...draft, measures: [{ ...draft.measures[0], basis: 1 }] })).toBe(false);
    expect(diseaseControl.validate({ ...draft, morningCheck: "晨午检" })).toBe(false);
  });
});

describe("offline psychological crisis plan", () => {
  const ALERTS = {
    total: 6,
    high: 1,
    low: 5,
    unresolved: 3,
    byCategory: [
      { category: "distress", count: 3 },
      { category: "off_task", count: 2 },
      { category: "self_harm", count: 1 },
    ],
  };

  it("names the referral routes and uses the alert counts without diagnosing", async () => {
    const draft = await run<PsychCrisisPlanDraft>("psych_crisis_plan", {
      schoolName: "Maple Grove K-8 School",
      periodDays: 30,
      alerts: ALERTS,
      notes: "",
    });
    expect(draft.title).toContain("Maple Grove K-8 School");
    expect(draft.referral.length).toBeGreaterThan(0);
    const referral = draft.referral.join("");
    expect(referral).toContain("心理辅导室");
    expect(referral).toContain("医疗机构");
    expect(referral).toContain("精神卫生中心");
    expect(draft.signs.length).toBeGreaterThanOrEqual(5);
    expect(draft.response.length).toBeGreaterThanOrEqual(5);
    for (const step of draft.response) {
      expect(step.owner.length).toBeGreaterThan(0);
      expect(step.deadline.length).toBeGreaterThan(0);
    }
    const training = draft.training.join("");
    expect(training).toContain("6 条预警");
    expect(training).toContain("情绪困扰 3 条");
    expect(training).toContain("不点名");
    // Alerts that are acknowledged but not resolved are not counted as handled.
    expect(training).toContain("尚未处理完毕 3 条");
    expect(training).not.toContain("未处理 0 条");
    expect(draft.records.join("")).toContain("不构成诊断");
    expect(draft.checkNote).toContain("不得用于诊断");
    expect(draft.checkNote).toContain("尚未处理完毕 3 条");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(psychCrisisPlan.validate(draft)).toBe(true);
  });

  it("still names the referral routes when nothing was raised", async () => {
    const draft = await run<PsychCrisisPlanDraft>("psych_crisis_plan", {
      schoolName: "本校",
      periodDays: 30,
      alerts: { total: 0, high: 0, low: 0, unresolved: 0, byCategory: [] },
      notes: "只有一名兼职心理教师。",
    });
    expect(draft.referral.join("")).toContain("精神卫生中心");
    expect(draft.training.join("")).toContain("没有记录预警");
    expect(draft.checkNote).toContain("无法使用您填写的备注");
    expect(psychCrisisPlan.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = psychCrisisPlan.demo({} as never);
    expect(psychCrisisPlan.validate(draft)).toBe(true);
    expect(draft.referral.length).toBeGreaterThan(0);
    const withJunk = psychCrisisPlan.demo({ schoolName: null, periodDays: "30", alerts: "none", notes: 5 } as never);
    expect(psychCrisisPlan.validate(withJunk)).toBe(true);
    const withBadRows = psychCrisisPlan.demo({ alerts: { byCategory: [null, 3, { category: 1, count: "2" }] } } as never);
    expect(psychCrisisPlan.validate(withBadRows)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = psychCrisisPlan.demo({ schoolName: "本校", periodDays: 30, alerts: ALERTS, notes: "" });
    expect(psychCrisisPlan.validate([])).toBe(false);
    expect(psychCrisisPlan.validate({ ...draft, extra: 1 })).toBe(false);
    expect(psychCrisisPlan.validate({ ...draft, referral: undefined })).toBe(false);
    expect(psychCrisisPlan.validate({ ...draft, response: [{ step: "陪伴", owner: "班主任" }] })).toBe(false);
    expect(psychCrisisPlan.validate({ ...draft, response: [{ ...draft.response[0], deadline: null }] })).toBe(false);
    expect(psychCrisisPlan.validate({ ...draft, signs: {} })).toBe(false);
  });
});
