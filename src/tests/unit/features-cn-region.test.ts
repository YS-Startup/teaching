import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { cnAiDivide, type AiDivideDraft } from "@/lib/ai/features/cn/region/ai-divide";
import { cnMigrantReport, type MigrantReportDraft } from "@/lib/ai/features/cn/region/migrant-report";
import { cnRuralSupport, type RuralSupportDraft } from "@/lib/ai/features/cn/region/rural-support";
import { cnSchoolGroupPlan, type SchoolGroupPlanDraft } from "@/lib/ai/features/cn/region/school-group-plan";

/**
 * The offline answers of the district and equity tools: what the draft is
 * composed from, what it refuses to say, that a malformed payload cannot
 * throw, and that each validator turns away a wrong shape.
 */

const run = async <T>(tool: Parameters<typeof demoProvider.runTool>[0], payload: Record<string, unknown>) =>
  (await demoProvider.runTool(tool, payload)).data as T;

const OWNERS = ["牵头校", "成员校", "教研组长"];

describe("offline school group plan", () => {
  const NOTES = "集团由三所学校组成，成员校以青年教师为主，数学和英语较弱。";

  it("gives every measure a body, a time and an expected result", async () => {
    const draft = await run<SchoolGroupPlanDraft>("cn_school_group_plan", { schoolName: "Maple Grove K-8 School", notes: NOTES });
    expect(draft.title).toContain("Maple Grove K-8 School");
    expect(draft.goals.length).toBeGreaterThanOrEqual(3);
    expect(draft.measures.length).toBeGreaterThanOrEqual(4);
    for (const entry of draft.measures) {
      expect(OWNERS).toContain(entry.owner);
      expect(entry.timing.length).toBeGreaterThan(0);
      expect(entry.expected.length).toBeGreaterThan(0);
    }
    expect(draft.sharing.join("")).toContain("不共享学生个人信息");
    expect(draft.assessment).toContain("不对学校和教师排名");
    expect(draft.checkNote).toContain("集团章程");
    expect(draft.checkNote).toContain("无法使用您填写的备注");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnSchoolGroupPlan.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnSchoolGroupPlan.demo({ notes: 42 } as never);
    expect(cnSchoolGroupPlan.validate(draft)).toBe(true);
    expect(draft.measures.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnSchoolGroupPlan.demo({ schoolName: "本校", notes: NOTES });
    expect(cnSchoolGroupPlan.validate(undefined)).toBe(false);
    expect(cnSchoolGroupPlan.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnSchoolGroupPlan.validate({ ...draft, goals: undefined })).toBe(false);
    expect(cnSchoolGroupPlan.validate({ ...draft, measures: [{ measure: "联合教研", owner: "牵头校" }] })).toBe(false);
    expect(cnSchoolGroupPlan.validate({ ...draft, measures: [{ ...draft.measures[0], timing: 3 }] })).toBe(false);
    expect(cnSchoolGroupPlan.validate({ ...draft, assessment: ["一段话"] })).toBe(false);
  });
});

describe("offline rural support plan", () => {
  it("names kinds of resources and never an address", async () => {
    const draft = await run<RuralSupportDraft>("cn_rural_support", {
      schoolName: "Maple Grove K-8 School",
      notes: "对口支持两所乡村小学，教师年龄偏大，设备较旧。",
    });
    expect(draft.title).toContain("Maple Grove K-8 School");
    expect(draft.measures.length).toBeGreaterThanOrEqual(4);
    for (const entry of draft.measures) {
      expect(entry.target.length).toBeGreaterThan(0);
      expect(entry.method.length).toBeGreaterThan(0);
    }
    const resources = draft.resources.join("");
    expect(resources).toContain("国家智慧教育平台");
    expect(resources).toContain("省级平台");
    expect(resources).toContain("校本资源");
    expect(resources).not.toMatch(/https?:\/\/|www\./);
    expect(draft.visits.length).toBeGreaterThan(0);
    expect(draft.cautions.join("")).toContain("不公开学生个人信息");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnRuralSupport.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnRuralSupport.demo({} as never);
    expect(cnRuralSupport.validate(draft)).toBe(true);
    expect(draft.resources.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnRuralSupport.demo({ schoolName: "本校", notes: "两所乡村小学。" });
    expect(cnRuralSupport.validate({ ...draft, unexpected: true })).toBe(false);
    expect(cnRuralSupport.validate({ ...draft, visits: undefined })).toBe(false);
    expect(cnRuralSupport.validate({ ...draft, measures: "送教下乡" })).toBe(false);
    expect(cnRuralSupport.validate({ ...draft, measures: [{ ...draft.measures[0], method: null }] })).toBe(false);
    expect(cnRuralSupport.validate({ ...draft, cautions: [1] })).toBe(false);
  });
});

describe("offline digital divide assessment", () => {
  const USAGE = {
    sessions: 42,
    students: 18,
    minutes: 310,
    byGrade: [
      { grade: 5, sessions: 20, students: 8, minutes: 150 },
      { grade: 6, sessions: 14, students: 6, minutes: 110 },
      { grade: 7, sessions: 8, students: 4, minutes: 50 },
    ],
  };
  const CONSENT = { students: 40, granted: 26, revoked: 2, none: 12 };

  it("describes the gaps from the counts and states no cause for them", async () => {
    const draft = await run<AiDivideDraft>("cn_ai_divide", {
      schoolName: "Maple Grove K-8 School",
      periodDays: 30,
      usage: USAGE,
      consent: CONSENT,
      notes: "",
    });
    expect(draft.title).toContain("Maple Grove K-8 School");
    expect(draft.assessment).toContain("42 次");
    expect(draft.assessment).toContain("18 人");
    expect(draft.assessment).toContain("不推断原因");
    const gaps = draft.gaps.join("");
    expect(gaps).toContain("5 年级");
    expect(gaps).toContain("7 年级");
    expect(gaps).toContain("最多的是 5 年级");
    expect(gaps).toContain("22 名学生");
    expect(gaps).toContain("12 名学生的监护人尚未回复");
    expect(draft.risks.join("")).toContain("数据不能说明原因");
    expect(draft.advice.length).toBeGreaterThanOrEqual(4);
    expect(draft.limits).toContain("家中是否有设备或网络");
    expect(draft.limits).toContain("不能说明使用差异的原因");
    expect(draft.checkNote).toContain("不含学生个人信息");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnAiDivide.validate(draft)).toBe(true);
  });

  it("says what it can when the school has not used the tool at all", async () => {
    const draft = await run<AiDivideDraft>("cn_ai_divide", {
      schoolName: "本校",
      periodDays: 30,
      usage: { sessions: 0, students: 0, minutes: 0, byGrade: [] },
      consent: { students: 12, granted: 0, revoked: 0, none: 12 },
      notes: "",
    });
    expect(draft.gaps.join("")).toContain("没有学习伙伴使用记录");
    expect(draft.gaps.join("")).toContain("12 名学生的监护人尚未回复");
    expect(draft.limits).toContain("家中是否有设备或网络");
    expect(cnAiDivide.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnAiDivide.demo({} as never);
    expect(cnAiDivide.validate(draft)).toBe(true);
    const withJunk = cnAiDivide.demo({
      schoolName: null,
      periodDays: "30",
      usage: "none",
      consent: 4,
      notes: [],
    } as never);
    expect(cnAiDivide.validate(withJunk)).toBe(true);
    const withBadRows = cnAiDivide.demo({
      usage: { byGrade: [null, 2, { grade: "5", sessions: null, students: "x", minutes: 1 }] },
    } as never);
    expect(cnAiDivide.validate(withBadRows)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnAiDivide.demo({ schoolName: "本校", periodDays: 30, usage: USAGE, consent: CONSENT, notes: "" });
    expect(cnAiDivide.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnAiDivide.validate({ ...draft, limits: undefined })).toBe(false);
    expect(cnAiDivide.validate({ ...draft, gaps: "5 年级" })).toBe(false);
    expect(cnAiDivide.validate({ ...draft, risks: [1] })).toBe(false);
    expect(cnAiDivide.validate({ ...draft, assessment: 42 })).toBe(false);
  });
});

describe("offline migrant and left-behind report", () => {
  const PLATFORM_NOTE = "平台不保存学生是否为随迁子女或留守儿童的信息，也没有可以推断这一身份的数据。";

  it("leaves the numbers to the school's own records and infers nothing", async () => {
    const draft = await run<MigrantReportDraft>("cn_migrant_report", {
      schoolName: "Maple Grove K-8 School",
      platformNote: PLATFORM_NOTE,
      notes: "本学期有随迁子女 12 人、留守儿童 9 人。",
    });
    expect(draft.title).toContain("Maple Grove K-8 School");
    expect(draft.summary).toContain(PLATFORM_NOTE);
    // The offline provider did not read the notes, so the draft must not say it was composed from them.
    expect(draft.summary).toContain("依据学校自己的学籍记录和家访记录起草");
    expect(draft.summary).not.toContain("您填写的情况");
    expect(draft.situation.join("")).toContain("请依据学校学籍记录填写");
    expect(draft.measures.length).toBeGreaterThanOrEqual(5);
    expect(draft.advice.join("")).toContain("不根据出勤、成绩或行为表现推断");
    expect(draft.limits).toContain(PLATFORM_NOTE);
    expect(draft.limits).toContain("没有使用出勤、成绩或行为记录推断");
    expect(draft.checkNote).toContain("学籍和家访记录");
    expect(draft.checkNote).toContain("没有使用您填写的情况说明");
    expect(draft.checkNote).not.toContain("框架来自您填写的情况说明");
    expect(draft.checkNote).toContain("无法使用您填写的备注");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnMigrantReport.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing, and still says the platform holds nothing", () => {
    const draft = cnMigrantReport.demo({} as never);
    expect(cnMigrantReport.validate(draft)).toBe(true);
    expect(draft.limits).toContain("平台不保存学生是否为随迁子女或留守儿童的信息");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnMigrantReport.demo({ schoolName: "本校", platformNote: PLATFORM_NOTE, notes: "12 人。" });
    expect(cnMigrantReport.validate(null)).toBe(false);
    expect(cnMigrantReport.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnMigrantReport.validate({ ...draft, summary: undefined })).toBe(false);
    expect(cnMigrantReport.validate({ ...draft, situation: { first: "人数" } })).toBe(false);
    expect(cnMigrantReport.validate({ ...draft, limits: [] })).toBe(false);
  });
});
