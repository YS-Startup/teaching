import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { privacyNotice, type PrivacyNoticeDraft } from "@/lib/ai/features/compliance/privacy-notice";
import { guardianConsent, type GuardianConsentDraft } from "@/lib/ai/features/compliance/guardian-consent";
import { privacyImpactAssessment, type PrivacyImpactAssessmentDraft } from "@/lib/ai/features/compliance/privacy-impact-assessment";
import { appFiling, type AppFilingDraft } from "@/lib/ai/features/compliance/app-filing";
import { aiLabeling, type AiLabelingDraft } from "@/lib/ai/features/compliance/ai-labeling";
import { algorithmFiling, type AlgorithmFilingDraft } from "@/lib/ai/features/compliance/algorithm-filing";
import { dataSecurity, type DataSecurityDraft } from "@/lib/ai/features/compliance/data-security";
import { minorAudit, type MinorAuditDraft } from "@/lib/ai/features/compliance/minor-audit";
import { antiAddiction, type AntiAddictionDraft } from "@/lib/ai/features/compliance/anti-addiction";
import { toolWhitelist, type ToolWhitelistDraft } from "@/lib/ai/features/compliance/tool-whitelist";
import { aiUseRules, type AiUseRulesDraft } from "@/lib/ai/features/compliance/ai-use-rules";
import { examMaterialCheck, type ExamMaterialCheckDraft } from "@/lib/ai/features/compliance/exam-material-check";

const run = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("privacy_notice", payload)).data as PrivacyNoticeDraft;

const BASE = {
  schoolName: "Maple Grove K-8 School",
  dataTypes: ["学生姓名、邮箱和年级", "作业、提交内容和成绩", "出勤记录"],
  purposes: ["身份识别和班级管理", "布置、提交和批改作业", "出勤记录和家校联系"],
  retentionDays: 365,
  contact: "Dr. Sarah Chen <sarah.chen@maplegrove.edu>",
  hasUnder14: true,
  notes: "",
};

describe("offline personal information notice", () => {
  it("explains each kind of information it is given, and no other", async () => {
    const draft = await run(BASE);
    expect(draft.title).toContain("Maple Grove K-8 School");
    expect(draft.purposes.map((entry) => entry.data)).toEqual(BASE.dataTypes);
    expect(draft.purposes.map((entry) => entry.purpose)).toEqual(BASE.purposes);
    expect(draft.retention).toContain("365");
    // The platform deletes nothing by itself, so the notice must not promise that it does.
    expect(draft.retention).toContain("平台运营方");
    expect(draft.retention).not.toContain("到期后删除");
    expect(draft.rights.length).toBeGreaterThanOrEqual(4);
    expect(draft.contact).toContain("sarah.chen@maplegrove.edu");
    expect(draft.checkNote).toContain("个人信息保护法");
    expect(privacyNotice.validate(draft)).toBe(true);
  });

  it("asks for separate guardian consent for students under 14", async () => {
    const withUnder14 = await run(BASE);
    expect(withUnder14.guardianConsent.join("")).toContain("不满十四周岁");
    const without = await run({ ...BASE, hasUnder14: false });
    expect(without.guardianConsent.join("")).toContain("不满十四周岁");
    expect(without.guardianConsent.length).toBeLessThan(withUnder14.guardianConsent.length);
  });

  it("says when the school has not named a contact", async () => {
    const draft = await run({ ...BASE, contact: "" });
    expect(draft.contact).toContain("尚未指定");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = privacyNotice.demo({ dataTypes: [1, null], purposes: "x" } as never);
    expect(privacyNotice.validate(draft)).toBe(true);
    expect(draft.purposes).toEqual([]);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = privacyNotice.demo(BASE);
    expect(privacyNotice.validate(undefined)).toBe(false);
    expect(privacyNotice.validate({ ...draft, extra: 1 })).toBe(false);
    expect(privacyNotice.validate({ ...draft, purposes: [{ purpose: "p", data: "d" }] })).toBe(false);
  });
});

/* ---------------------------------------------------------- guardian consent */

const runConsent = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("guardian_consent", payload)).data as GuardianConsentDraft;

const CONSENT = {
  schoolName: "Maple Grove K-8 School",
  dataTypes: ["学生姓名、邮箱和年级", "作业、提交内容和成绩", "学习伙伴对话记录"],
  purposes: ["身份识别和班级管理", "布置、提交和批改作业", "AI 学习伙伴的个别化辅导"],
  retentionDays: 365,
  hasUnder14: true,
  contact: "Dr. Sarah Chen <sarah.chen@maplegrove.edu>",
  notes: "",
};

describe("offline guardian consent form", () => {
  it("lists the platform's own items, each with its scope and period", async () => {
    const draft = await runConsent(CONSENT);
    expect(draft.title).toContain("Maple Grove K-8 School");
    expect(draft.items.map((entry) => entry.item)).toEqual(CONSENT.dataTypes);
    expect(draft.items.map((entry) => entry.purpose)).toEqual(CONSENT.purposes);
    expect(draft.items[0].scope).toContain("不对外提供");
    expect(draft.items[2].period).toContain("365");
    // The platform deletes nothing by itself, so the form must not promise that it does.
    expect(draft.items[2].period).toContain("平台运营方");
    expect(draft.items[2].period).not.toContain("到期删除");
    expect(draft.items[0].period).toContain("由学校");
    expect(draft.withdrawal).toContain("sarah.chen@maplegrove.edu");
    expect(draft.separateConsent.join("")).toContain("不满十四周岁");
    expect(draft.checkNote).toContain("个人信息保护法");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(guardianConsent.validate(draft)).toBe(true);
  });

  it("asks for separate consent only where the school has students under 14", async () => {
    const withUnder14 = await runConsent(CONSENT);
    const without = await runConsent({ ...CONSENT, hasUnder14: false });
    expect(without.separateConsent[0]).toContain("另行取得");
    expect(without.separateConsent.length).toBe(withUnder14.separateConsent.length);
    expect(without.opening).toContain("如涉及不满十四周岁");
  });

  it("says when the school has not named a contact", async () => {
    const draft = await runConsent({ ...CONSENT, contact: "" });
    expect(draft.withdrawal).toContain("尚未指定");
  });

  it("says that it could not use the notes", async () => {
    const draft = await runConsent({ ...CONSENT, notes: "下学期扩大使用范围。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = guardianConsent.demo({ dataTypes: [1, null], purposes: "x" } as never);
    expect(guardianConsent.validate(draft)).toBe(true);
    expect(draft.items).toEqual([]);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = guardianConsent.demo(CONSENT);
    expect(guardianConsent.validate(undefined)).toBe(false);
    expect(guardianConsent.validate({ ...draft, extra: 1 })).toBe(false);
    expect(guardianConsent.validate({ ...draft, items: "one" })).toBe(false);
    expect(guardianConsent.validate({ ...draft, items: [{ item: "a", purpose: "b", scope: "c" }] })).toBe(false);
    expect(
      guardianConsent.validate({ ...draft, items: [{ item: "a", purpose: "b", scope: "c", period: "d", extra: 1 }] }),
    ).toBe(false);
  });
});

/* ---------------------------------------------------------------------- privacy-impact-assessment */

const runPrivacyImpactAssessment = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("privacy_impact_assessment", payload)).data as PrivacyImpactAssessmentDraft;

const ASSESSMENT = {
  schoolName: "Maple Grove K-8 School",
  dataTypes: ["学生姓名、邮箱和年级", "学习伙伴对话记录"],
  purposes: ["身份识别和班级管理", "AI 学习伙伴的个别化辅导"],
  retentionDays: 365,
  hasUnder14: true,
  aiEnabled: true,
  tutorGrades: [4, 5],
  notes: "",
};

describe("offline personal information impact assessment", () => {
  it("assesses the platform's own activities and grades the risks from the settings", async () => {
    const draft = await runPrivacyImpactAssessment(ASSESSMENT);
    expect(draft.activities.map((entry) => entry.data).slice(0, 2)).toEqual(ASSESSMENT.dataTypes);
    expect(draft.activities[2].activity).toContain("学习伙伴对话记录");
    expect(draft.activities[2].necessity).toContain("365");
    // The platform deletes nothing by itself, so the assessment must not say that it does.
    expect(draft.activities[2].necessity).toContain("平台运营方");
    expect(draft.activities[2].necessity).not.toContain("后删除");
    const retentionMeasure = draft.risks.find((entry) => entry.risk.includes("保存时间"))?.measure ?? "";
    expect(retentionMeasure).toContain("365");
    expect(retentionMeasure).toContain("平台运营方");
    expect(retentionMeasure).not.toContain("到期删除");
    expect(draft.activities[0].necessity).toContain("身份识别和班级管理");
    const under14 = draft.risks.find((entry) => entry.risk.includes("不满十四周岁"));
    expect(under14?.level).toBe("高");
    const retention = draft.risks.find((entry) => entry.risk.includes("保存时间"));
    expect(retention?.level).toBe("低");
    expect(draft.risks.every((entry) => ["高", "中", "低"].includes(entry.level))).toBe(true);
    expect(draft.conclusion).toContain("单独同意");
    expect(draft.checkNote).toContain("个人信息保护法");
    expect(privacyImpactAssessment.validate(draft)).toBe(true);
  });

  it("grades the same risks lower for a school without students under 14 and a shorter retention", async () => {
    const draft = await runPrivacyImpactAssessment({ ...ASSESSMENT, hasUnder14: false, retentionDays: 180, aiEnabled: false });
    expect(draft.activities).toHaveLength(2);
    expect(draft.risks.find((entry) => entry.risk.includes("不满十四周岁"))?.level).toBe("低");
    expect(draft.risks.find((entry) => entry.risk.includes("保存时间"))?.level).toBe("低");
    expect(draft.conclusion).not.toContain("单独同意");
  });

  it("raises the retention risk when records are kept for more than a year", async () => {
    const draft = await runPrivacyImpactAssessment({ ...ASSESSMENT, retentionDays: 730 });
    expect(draft.risks.find((entry) => entry.risk.includes("保存时间"))?.level).toBe("中");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = privacyImpactAssessment.demo({ dataTypes: [null], tutorGrades: "x" } as never);
    expect(privacyImpactAssessment.validate(draft)).toBe(true);
    expect(draft.activities).toEqual([]);
    expect(draft.risks.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = privacyImpactAssessment.demo(ASSESSMENT);
    expect(privacyImpactAssessment.validate(undefined)).toBe(false);
    expect(privacyImpactAssessment.validate({ ...draft, extra: 1 })).toBe(false);
    expect(privacyImpactAssessment.validate({ ...draft, risks: [{ risk: "r", level: "极高", measure: "m" }] })).toBe(false);
    expect(privacyImpactAssessment.validate({ ...draft, risks: [{ risk: "r", level: "高" }] })).toBe(false);
    expect(privacyImpactAssessment.validate({ ...draft, activities: "one" })).toBe(false);
  });
});

/* ---------------------------------------------------------------- app filing */

const runFiling = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("app_filing", payload)).data as AppFilingDraft;

const FILING = {
  schoolName: "Maple Grove K-8 School",
  name: "BrightPath 学习平台",
  purpose: "作业布置与批改",
  notes: "",
};

describe("offline education app filing materials", () => {
  it("marks every material as still needed when the notes say nothing", async () => {
    const draft = await runFiling(FILING);
    expect(draft.title).toContain("BrightPath 学习平台");
    expect(draft.materials.length).toBeGreaterThanOrEqual(6);
    expect(draft.materials.every((entry) => entry.status === "需补充")).toBe(true);
    expect(draft.statement).toContain("作业布置与批改");
    expect(draft.questions.length).toBeGreaterThanOrEqual(4);
    expect(draft.checkNote).toContain("省级教育移动互联网应用程序备案系统");
    expect(draft.checkNote).toContain("草稿");
    expect(appFiling.validate(draft)).toBe(true);
  });

  it("marks a material as ready, or not applicable, only when the notes say so", async () => {
    const draft = await runFiling({ ...FILING, notes: "营业执照已具备，等保报告不适用。" });
    const status = (name: string) => draft.materials.find((entry) => entry.material.includes(name))?.status;
    expect(status("资质")).toBe("已具备");
    expect(status("等级保护")).toBe("不适用");
    expect(status("申请表")).toBe("需补充");
    expect(draft.checkNote).toContain("备注");
  });

  it("does not take a ready word that is denied", async () => {
    const status = async (notes: string, name: string) =>
      (await runFiling({ ...FILING, notes })).materials.find((entry) => entry.material.includes(name))?.status;
    for (const notes of ["备案申请表没有准备好。", "备案申请表尚未准备好。", "备案申请表还没准备好。", "备案申请表未准备好。", "备案申请表不具备。"]) {
      expect(await status(notes, "申请表"), notes).toBe("需补充");
    }
    expect(await status("备案申请表已准备好。", "申请表")).toBe("已具备");
    expect(await status("尚未全部具备。", "申请表")).toBe("需补充");
  });

  it("keeps a material not applicable when the notes say everything else is ready", async () => {
    const draft = await runFiling({ ...FILING, notes: "全部具备，等保报告不适用。" });
    const status = (name: string) => draft.materials.find((entry) => entry.material.includes(name))?.status;
    expect(status("等级保护")).toBe("不适用");
    expect(status("申请表")).toBe("已具备");
    expect(status("资质")).toBe("已具备");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = appFiling.demo({} as never);
    expect(appFiling.validate(draft)).toBe(true);
    expect(draft.materials.every((entry) => entry.status === "需补充")).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = appFiling.demo(FILING);
    expect(appFiling.validate(undefined)).toBe(false);
    expect(appFiling.validate({ ...draft, extra: 1 })).toBe(false);
    expect(appFiling.validate({ ...draft, materials: [{ material: "m", points: "p", status: "未知" }] })).toBe(false);
    expect(appFiling.validate({ ...draft, materials: [{ material: "m", points: "p" }] })).toBe(false);
  });
});

/* --------------------------------------------------------------- ai labelling */

const runLabeling = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("ai_labeling", payload)).data as AiLabelingDraft;

const LABELING = {
  schoolName: "Maple Grove K-8 School",
  featuresInUse: ["feedback", "tutor", "homework_time"],
  totalCalls: 42,
  periodDays: 30,
  notes: "",
};

describe("offline AI content labelling scheme", () => {
  it("names the features the audit log shows in use, in Chinese", async () => {
    const draft = await runLabeling(LABELING);
    expect(draft.plan).toContain("作业反馈");
    expect(draft.plan).toContain("学习伙伴");
    expect(draft.plan).toContain("作业时长估算");
    expect(draft.plan).toContain("42");
    expect(draft.explicit.length).toBeGreaterThanOrEqual(4);
    expect(draft.implicit).toContain("元数据");
    expect(draft.wording.length).toBe(5);
    expect(draft.checklist.length).toBe(6);
    expect(draft.checkNote).toContain("人工智能生成合成内容标识办法");
    expect(aiLabeling.validate(draft)).toBe(true);
  });

  it("shows a feature it does not have a name for as the audit log records it", async () => {
    const draft = await runLabeling({ ...LABELING, featuresInUse: ["something_new"] });
    expect(draft.plan).toContain("something_new");
  });

  it("says that the list was cut when more than twelve features are in use", async () => {
    const featuresInUse = Array.from({ length: 15 }, (_, index) => `feature_${index}`);
    const draft = await runLabeling({ ...LABELING, featuresInUse });
    expect(draft.plan).toContain("共 15 项");
    expect(draft.plan).toContain("只列出使用最多的 12 项");
    expect(draft.plan).toContain("feature_11");
    expect(draft.plan).not.toContain("feature_12");
    expect(draft.checkNote).toContain("其余功能请一并纳入标识范围");
    const whole = await runLabeling({ ...LABELING, featuresInUse: featuresInUse.slice(0, 12) });
    expect(whole.plan).toContain("共 12 项");
    expect(whole.plan).not.toContain("只列出");
  });

  it("says so when the audit log shows no use at all", async () => {
    const draft = await runLabeling({ ...LABELING, featuresInUse: [], totalCalls: 0 });
    expect(draft.plan).toContain("没有");
    expect(draft.checkNote).toContain("没有 AI 使用记录");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = aiLabeling.demo({ featuresInUse: "feedback", totalCalls: "many" } as never);
    expect(aiLabeling.validate(draft)).toBe(true);
    expect(draft.plan).toContain("没有");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = aiLabeling.demo(LABELING);
    expect(aiLabeling.validate(undefined)).toBe(false);
    expect(aiLabeling.validate({ ...draft, extra: 1 })).toBe(false);
    expect(aiLabeling.validate({ ...draft, explicit: "one" })).toBe(false);
    expect(aiLabeling.validate({ ...draft, implicit: ["one"] })).toBe(false);
  });
});

/* ---------------------------------------------------------- algorithm filing */

const runAlgorithm = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("algorithm_filing", payload)).data as AlgorithmFilingDraft;

const ALGORITHM = {
  schoolName: "Maple Grove K-8 School",
  name: "BrightPath 学习平台",
  purpose: "作业布置与批改",
  aiEnabled: true,
  tutorGrades: [4, 5, 6, 7],
  notes: "",
};

describe("offline algorithm and generative AI filing", () => {
  it("lists the materials and describes what the platform actually does", async () => {
    const draft = await runAlgorithm(ALGORITHM);
    expect(draft.materials.length).toBeGreaterThanOrEqual(6);
    expect(draft.materials.every((entry) => entry.material && entry.points)).toBe(true);
    expect(draft.algorithm).toContain("BrightPath 学习平台");
    expect(draft.algorithm).toContain("作业布置与批改");
    expect(draft.algorithm).toContain("4、5、6、7 年级");
    expect(draft.algorithm).toContain("安全检查");
    expect(draft.assessment.length).toBe(7);
    expect(draft.checkNote).toContain("互联网信息服务算法推荐管理规定");
    expect(algorithmFiling.validate(draft)).toBe(true);
  });

  it("says when the school has not switched the AI features on", async () => {
    const draft = await runAlgorithm({ ...ALGORITHM, aiEnabled: false });
    expect(draft.algorithm).toContain("尚未启用");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = algorithmFiling.demo({ tutorGrades: null } as never);
    expect(algorithmFiling.validate(draft)).toBe(true);
    expect(draft.algorithm).toContain("尚未启用");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = algorithmFiling.demo(ALGORITHM);
    expect(algorithmFiling.validate(undefined)).toBe(false);
    expect(algorithmFiling.validate({ ...draft, extra: 1 })).toBe(false);
    expect(algorithmFiling.validate({ ...draft, materials: [{ material: "m" }] })).toBe(false);
    expect(algorithmFiling.validate({ ...draft, assessment: "one" })).toBe(false);
  });
});

/* ------------------------------------------------------------- data security */

const runSecurity = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("data_security", payload)).data as DataSecurityDraft;

const SECURITY = {
  schoolName: "Maple Grove K-8 School",
  dataTypes: ["学生姓名、邮箱和年级", "家长或监护人的姓名和联系方式"],
  purposes: ["身份识别和班级管理", "家校沟通"],
  retentionDays: 365,
  hasUnder14: true,
  hostingKnown: false,
  notes: "",
};

describe("offline data security and cross-border scheme", () => {
  it("classifies what the platform holds and says what must be confirmed", async () => {
    const draft = await runSecurity(SECURITY);
    expect(draft.classes.map((entry) => entry.category)).toEqual([
      ...SECURITY.dataTypes,
      "平台运行日志",
      "是否属于重要数据",
    ]);
    expect(draft.classes[0].level).toBe("敏感个人信息");
    expect(draft.classes[1].level).toBe("一般个人信息");
    expect(draft.classes[3].level).toBe("待认定");
    expect(draft.crossBorder.join("")).toContain("平台无法确定");
    expect(draft.storage.join("")).toContain("365");
    expect(draft.checklist.length).toBe(6);
    expect(draft.checkNote).toContain("平台不知道本校数据的存放地点");
    expect(dataSecurity.validate(draft)).toBe(true);
  });

  it("treats student information as ordinary where no student is under 14", async () => {
    const draft = await runSecurity({ ...SECURITY, hasUnder14: false });
    expect(draft.classes[0].level).toBe("一般个人信息");
  });

  it("does not claim to know the hosting when the school has said where it is", async () => {
    const draft = await runSecurity({ ...SECURITY, hostingKnown: true });
    expect(draft.crossBorder.join("")).not.toContain("平台无法确定");
    expect(draft.checkNote).not.toContain("平台不知道");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = dataSecurity.demo({ dataTypes: [1, null] } as never);
    expect(dataSecurity.validate(draft)).toBe(true);
    expect(draft.classes).toHaveLength(2);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = dataSecurity.demo(SECURITY);
    expect(dataSecurity.validate(undefined)).toBe(false);
    expect(dataSecurity.validate({ ...draft, extra: 1 })).toBe(false);
    expect(dataSecurity.validate({ ...draft, classes: [{ category: "c", level: "l", examples: "e" }] })).toBe(false);
    expect(dataSecurity.validate({ ...draft, crossBorder: "one" })).toBe(false);
  });
});

/* --------------------------------------------------------------- minor audit */

const runAudit = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("minor_audit", payload)).data as MinorAuditDraft;

const AUDIT = {
  schoolName: "Maple Grove K-8 School",
  periodDays: 30,
  aiEnabled: true,
  tutorGrades: [4, 5, 6, 7],
  primaryTutorGrades: [4, 5, 6],
  primaryStageName: "小学",
  primaryStageRule: "小学阶段学生不应独立使用开放式内容生成功能，须在教师指导下使用。",
  retentionDays: 365,
  hasStatement: true,
  auditRows: 57,
  auditCalls: 42,
  auditOk: 40,
  auditFallback: 2,
  auditFeatures: ["tutor", "feedback", "homework_time"],
  alertTotal: 3,
  alertHigh: 1,
  alertUnresolved: 2,
  consentStudents: 24,
  consentGranted: 18,
  consentRevoked: 1,
  consentNone: 5,
  notes: "",
};

describe("offline minor protection audit", () => {
  it("reads each requirement against the records", async () => {
    const draft = await runAudit(AUDIT);
    const status = (name: string) => draft.items.find((entry) => entry.item.includes(name))?.status;
    // Grades 4 to 6 are primary, and the records cannot show a teacher's guidance.
    expect(status("启用范围")).toBe("待核实");
    expect(status("监护人同意")).toBe("部分符合");
    expect(status("安全预警")).toBe("部分符合");
    expect(status("留痕")).toBe("符合");
    expect(status("保存期限")).toBe("符合");
    expect(status("使用规范")).toBe("符合");
    expect(status("标识")).toBe("待核实");
    expect(status("时长限制")).toBe("待核实");
    expect(status("投诉举报")).toBe("待核实");
    expect(draft.summary).toContain("42");
    expect(draft.summary).toContain("待核实项不能视为符合");
    // Every item that is not met has a line in the fixes.
    expect(draft.fixes).toHaveLength(draft.items.filter((entry) => entry.status !== "符合").length);
    expect(draft.checkNote).toContain("未成年人网络保护条例");
    expect(minorAudit.validate(draft)).toBe(true);
  });

  it("counts model calls, not every row of the audit log, and names the features called", async () => {
    const draft = await runAudit(AUDIT);
    const trail = draft.items.find((entry) => entry.item.includes("留痕"));
    expect(trail?.conclusion).toContain("共 42 次 AI 调用");
    expect(trail?.conclusion).not.toContain("57");
    expect(trail?.conclusion).toContain("3 项功能");
    expect(trail?.conclusion).toContain("学习伙伴");
    expect(trail?.conclusion).toContain("作业反馈");
    expect(draft.summary).toContain("AI 调用 42 次");
    expect(draft.summary).not.toContain("57");
  });

  it("has nothing to show for the trail when the log holds rows but no model call", async () => {
    const draft = await runAudit({ ...AUDIT, auditCalls: 0, auditOk: 0, auditFallback: 0, auditFeatures: [] });
    const trail = draft.items.find((entry) => entry.item.includes("留痕"));
    expect(trail?.status).toBe("待核实");
    expect(trail?.conclusion).toContain("57 条留痕");
    expect(trail?.conclusion).toContain("没有模型调用记录");
  });

  it("does not call an alert handled while any is not resolved", async () => {
    const pending = await runAudit({ ...AUDIT, alertUnresolved: 1 });
    const item = pending.items.find((entry) => entry.item.includes("安全预警"));
    expect(item?.status).toBe("部分符合");
    expect(item?.conclusion).toContain("1 条尚未处理完毕");
    expect(item?.conclusion).not.toContain("均已处理");
    expect(pending.fixes.some((line) => line.includes("安全预警"))).toBe(true);

    const done = await runAudit({ ...AUDIT, alertUnresolved: 0 });
    const handled = done.items.find((entry) => entry.item.includes("安全预警"));
    expect(handled?.status).toBe("符合");
    expect(handled?.conclusion).toContain("均已处理完毕");
    expect(done.fixes.some((line) => line.includes("安全预警"))).toBe(false);
  });

  it("never treats a primary grade as met, because the records cannot show a teacher's guidance", async () => {
    // The service works out which of the grades belong to the primary stage; the feature is given the answer.
    const cases = [
      { tutorGrades: [1, 2], primaryTutorGrades: [1, 2] },
      { tutorGrades: [3, 4, 5, 6], primaryTutorGrades: [3, 4, 5, 6] },
      { tutorGrades: [5, 7, 8], primaryTutorGrades: [5] },
    ];
    for (const { tutorGrades, primaryTutorGrades } of cases) {
      const draft = await runAudit({ ...AUDIT, tutorGrades, primaryTutorGrades });
      const scope = draft.items.find((entry) => entry.item.includes("启用范围"));
      expect(scope?.status, tutorGrades.join("、")).toBe("待核实");
      expect(scope?.conclusion).toContain("小学");
      expect(draft.fixes.some((line) => line.includes("启用范围"))).toBe(true);
    }
    const junior = await runAudit({ ...AUDIT, tutorGrades: [7, 8, 9], primaryTutorGrades: [] });
    expect(junior.items.find((entry) => entry.item.includes("启用范围"))?.status).toBe("符合");
  });

  it("never calls a requirement met when the records cannot show it", async () => {
    const draft = await runAudit({
      ...AUDIT,
      tutorGrades: [],
      retentionDays: 0,
      hasStatement: false,
      auditRows: 0,
      auditCalls: 0,
      auditOk: 0,
      auditFallback: 0,
      auditFeatures: [],
      alertTotal: 0,
      alertHigh: 0,
      alertUnresolved: 0,
      consentStudents: 0,
      consentGranted: 0,
      consentRevoked: 0,
      consentNone: 0,
    });
    expect(draft.items.every((entry) => entry.status !== "符合")).toBe(true);
    expect(draft.items.filter((entry) => entry.status === "待核实").length).toBeGreaterThanOrEqual(6);
    expect(draft.fixes.length).toBe(draft.items.length);
  });

  it("says when the school has switched the AI features off", async () => {
    const draft = await runAudit({ ...AUDIT, aiEnabled: false });
    expect(draft.items[0].status).toBe("符合");
    expect(draft.items[0].conclusion).toContain("未启用");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = minorAudit.demo({ tutorGrades: "x", auditTotal: "many" } as never);
    expect(minorAudit.validate(draft)).toBe(true);
    expect(draft.items.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = minorAudit.demo(AUDIT);
    expect(minorAudit.validate(undefined)).toBe(false);
    expect(minorAudit.validate({ ...draft, extra: 1 })).toBe(false);
    expect(minorAudit.validate({ ...draft, items: [{ item: "i", basis: "b", status: "通过", conclusion: "c" }] })).toBe(false);
    expect(minorAudit.validate({ ...draft, items: [{ item: "i", basis: "b", status: "符合" }] })).toBe(false);
  });
});

/* ------------------------------------------------------------- anti-addiction */

const runAddiction = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("anti_addiction", payload)).data as AntiAddictionDraft;

const ADDICTION = {
  schoolName: "Maple Grove K-8 School",
  sessionLimitMinutes: 20,
  tutorGrades: [4, 5, 6, 7],
  aiEnabled: true,
  notes: "",
};

describe("offline anti-addiction and youth mode", () => {
  it("states the school's own session limit and what the platform does not do", async () => {
    const draft = await runAddiction(ADDICTION);
    expect(draft.measures[0].execution).toContain("20 分钟");
    expect(draft.measures[1].execution).toContain("不限制使用时段");
    expect(draft.measures.find((entry) => entry.measure.includes("教师指导"))?.execution).toContain("4、5、6、7 年级");
    expect(draft.schedule[0]).toContain("20 分钟");
    expect(draft.parentControls.length).toBe(4);
    expect(draft.messages.length).toBe(5);
    expect(draft.checkNote).toContain("未成年人网络保护条例");
    expect(antiAddiction.validate(draft)).toBe(true);
  });

  it("names the figure as the school's default, not as a cap the platform applies", async () => {
    const draft = await runAddiction(ADDICTION);
    const execution = draft.measures[0].execution;
    expect(execution).toContain("默认");
    expect(execution).toContain("每个学习空间另有自己的时长上限");
    expect(execution).not.toContain("设置 20 分钟的上限");
    expect(draft.schedule[0]).toContain("默认");
    expect(draft.schedule[0]).toContain("各学习空间按教师设置的上限执行");
  });

  it("says when the school has switched the AI features off", async () => {
    const draft = await runAddiction({ ...ADDICTION, aiEnabled: false });
    expect(draft.measures.find((entry) => entry.measure.includes("教师指导"))?.execution).toContain("未启用");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = antiAddiction.demo({ sessionLimitMinutes: "twenty", tutorGrades: null } as never);
    expect(antiAddiction.validate(draft)).toBe(true);
    expect(draft.measures[0].execution).toContain("20 分钟");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = antiAddiction.demo(ADDICTION);
    expect(antiAddiction.validate(undefined)).toBe(false);
    expect(antiAddiction.validate({ ...draft, extra: 1 })).toBe(false);
    expect(antiAddiction.validate({ ...draft, measures: [{ measure: "m", basis: "b" }] })).toBe(false);
    expect(antiAddiction.validate({ ...draft, schedule: "one" })).toBe(false);
  });
});

/* ------------------------------------------------------------- tool whitelist */

const runWhitelist = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("tool_whitelist", payload)).data as ToolWhitelistDraft;

const WHITELIST = {
  schoolName: "Maple Grove K-8 School",
  name: "某智能练习应用",
  purpose: "初中数学课后练习",
  dataShared: "学生姓名、年级和练习记录",
  notes: "",
};

describe("offline review of a tool entering the school", () => {
  it("asks for more material when nothing is known about the tool", async () => {
    const draft = await runWhitelist(WHITELIST);
    expect(draft.verdict).toBe("补充材料后再审");
    expect(draft.dimensions.map((entry) => entry.dimension)).toEqual([
      "备案情况",
      "个人信息保护",
      "未成年人保护",
      "内容与价值导向",
      "收费",
      "教育教学必要性",
      "数据安全",
    ]);
    expect(draft.dimensions[1].conclusion).toContain("学生姓名、年级和练习记录");
    expect(draft.fixes.length).toBeGreaterThanOrEqual(4);
    expect(draft.filing.length).toBeGreaterThanOrEqual(3);
    expect(draft.checkNote).toContain("是否准入由学校决定");
    expect(toolWhitelist.validate(draft)).toBe(true);
  });

  it("admits a tool only when the notes say it is filed and its data handling is known", async () => {
    const draft = await runWhitelist({ ...WHITELIST, notes: "该应用已备案，数据处理方式已说明。" });
    expect(draft.verdict).toBe("可进入");
    expect(draft.opinion).toContain("核对");
    const notFiled = await runWhitelist({ ...WHITELIST, notes: "该应用未备案，数据处理方式已说明。" });
    expect(notFiled.verdict).toBe("补充材料后再审");
    const withNumber = await runWhitelist({ ...WHITELIST, notes: "备案号：教APP备1234号；已说明数据处理方式。" });
    expect(withNumber.verdict).toBe("可进入");
  });

  it("does not admit a tool on weak evidence, and says what is missing", async () => {
    const weak: { notes: string; missing: string }[] = [
      { notes: "备案和数据", missing: "是否已备案和数据处理方式" },
      { notes: "该应用备案，数据", missing: "是否已备案和数据处理方式" },
      { notes: "备案未通过，数据处理方式已说明。", missing: "是否已备案" },
      { notes: "备案材料已提交，尚待审核；数据处理方式已说明。", missing: "是否已备案" },
      { notes: "该应用已备案，数据。", missing: "数据处理方式" },
      { notes: "该应用已备案，数据处理方式未说明。", missing: "数据处理方式" },
      { notes: "该应用已备案，数据处理方式不清楚。", missing: "数据处理方式" },
      { notes: "尚未备案，但已说明数据处理方式。", missing: "是否已备案" },
    ];
    for (const { notes, missing } of weak) {
      const draft = await runWhitelist({ ...WHITELIST, notes });
      expect(draft.verdict, notes).toBe("补充材料后再审");
      expect(draft.opinion, notes).toContain("补充材料后再审");
      expect(draft.opinion, notes).toContain(`备注中未说明${missing}`);
      expect(draft.checkNote, notes).toContain("明确说明");
      // The draft never asserts what the notes do not say.
      if (missing.includes("是否已备案")) {
        expect(draft.dimensions[0].conclusion, notes).toContain("备注中没有说明该工具已备案");
      }
      if (missing.includes("数据处理方式")) {
        expect(draft.dimensions[6].conclusion, notes).toContain("备注中未说明该工具的数据处理方式");
      }
    }
    const noFiling = await runWhitelist({ ...WHITELIST, notes: "数据处理方式已说明。" });
    expect(noFiling.opinion).toContain("是否已备案");
    const noData = await runWhitelist({ ...WHITELIST, notes: "该应用已备案。" });
    expect(noData.opinion).toContain("数据处理方式");
    expect(noData.dimensions[6].conclusion).toContain("备注中未说明该工具的数据处理方式");
  });

  it("says when the school has not said what data the tool would get", async () => {
    const draft = await runWhitelist({ ...WHITELIST, dataShared: "" });
    expect(draft.dimensions[1].conclusion).toContain("尚未说明");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = toolWhitelist.demo({} as never);
    expect(toolWhitelist.validate(draft)).toBe(true);
    expect(draft.verdict).toBe("补充材料后再审");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = toolWhitelist.demo(WHITELIST);
    expect(toolWhitelist.validate(undefined)).toBe(false);
    expect(toolWhitelist.validate({ ...draft, extra: 1 })).toBe(false);
    expect(toolWhitelist.validate({ ...draft, verdict: "再看看" })).toBe(false);
    expect(toolWhitelist.validate({ ...draft, dimensions: [{ dimension: "d", conclusion: "c" }] })).toBe(false);
  });
});

/* -------------------------------------------------------------- AI use rules */

const runRules = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("ai_use_rules", payload)).data as AiUseRulesDraft;

const RULES = {
  schoolName: "Maple Grove K-8 School",
  tutorGrades: [4, 5, 6, 7],
  statement: "学习伙伴只在教师发布的空间内使用。",
  stageRules: [
    "小学阶段学生应在教师指导下使用。",
    "初中阶段学生可适度探索生成式工具。",
    "高中阶段学生可在探究式学习中较广泛使用。",
  ],
  notes: "",
};

describe("offline rules on the use of generative AI", () => {
  it("always prohibits the three things the guideline names", async () => {
    const draft = await runRules(RULES);
    const prohibitions = draft.prohibitions.join("");
    expect(prohibitions).toContain("不得复制生成内容直接作为作业或考试答案");
    expect(prohibitions).toContain("不得在考试中使用生成式工具");
    expect(prohibitions).toContain("不得把考试材料或学生的个人信息输入 AI 工具");
    expect(draft.studentRules.length).toBeGreaterThanOrEqual(5);
    expect(draft.teacherRules.length).toBeGreaterThanOrEqual(5);
    expect(draft.declaration).toContain("未使用");
    expect(draft.rules).toContain("学习伙伴只在教师发布的空间内使用。");
    expect(draft.rules).toContain("4、5、6、7 年级");
    expect(draft.bases).toContain("小学阶段学生应在教师指导下使用。");
    expect(draft.checkNote).toContain("中小学生生成式人工智能使用指南（2025年版）");
    expect(aiUseRules.validate(draft)).toBe(true);
  });

  it("says when the school has no approved statement of its own", async () => {
    const draft = await runRules({ ...RULES, statement: "" });
    expect(draft.rules).not.toContain("本校已发布的使用说明");
    expect(draft.checkNote).toContain("没有本校已批准的 AI 使用说明");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = aiUseRules.demo({ stageRules: "x", tutorGrades: "y" } as never);
    expect(aiUseRules.validate(draft)).toBe(true);
    expect(draft.bases).toHaveLength(2);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = aiUseRules.demo(RULES);
    expect(aiUseRules.validate(undefined)).toBe(false);
    expect(aiUseRules.validate({ ...draft, extra: 1 })).toBe(false);
    expect(aiUseRules.validate({ ...draft, prohibitions: "none" })).toBe(false);
    expect(aiUseRules.validate({ ...draft, declaration: ["one"] })).toBe(false);
  });
});

/* ------------------------------------------------------ exam material check */

const runExam = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("exam_material_check", payload)).data as ExamMaterialCheckDraft;

describe("offline exam material check", () => {
  it("explains each hit the rule found and keeps the risk the rule gave", async () => {
    const draft = await runExam({
      hits: [
        { snippet: "……密封线内不要答题……", reason: "出现“密封线”，这是试卷卷面的常见标记。" },
        { snippet: "一、选择题", reason: "出现“一、”这样的分节标题，是试卷的常见写法。" },
      ],
      risk: "高",
    });
    expect(draft.risk).toBe("高");
    expect(draft.hits).toHaveLength(2);
    expect(draft.hits[0].snippet).toBe("……密封线内不要答题……");
    expect(draft.hits[1].reason).toContain("分节标题");
    expect(draft.actions.join("")).toContain("不要把这段文字输入任何 AI 工具");
    expect(draft.checkNote).toContain("不能判断");
    expect(examMaterialCheck.validate(draft)).toBe(true);
  });

  it("still says the text may be exam material when the rule found nothing", async () => {
    const draft = await runExam({ hits: [], risk: "低" });
    expect(draft.risk).toBe("低");
    expect(draft.hits).toEqual([]);
    expect(draft.actions.join("")).toContain("仍可能是考试材料");
    expect(draft.actions.join("")).toContain("由您决定");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = examMaterialCheck.demo({ hits: [null, { snippet: 1 }, { snippet: "密封线" }], risk: 7 } as never);
    expect(examMaterialCheck.validate(draft)).toBe(true);
    expect(draft.hits).toHaveLength(1);
    expect(draft.hits[0].reason).toContain("密封线");
    expect(draft.risk).toBe("中");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = examMaterialCheck.demo({ hits: [], risk: "低" });
    expect(examMaterialCheck.validate(undefined)).toBe(false);
    expect(examMaterialCheck.validate({ ...draft, extra: 1 })).toBe(false);
    expect(examMaterialCheck.validate({ ...draft, risk: "极高" })).toBe(false);
    expect(examMaterialCheck.validate({ ...draft, hits: [{ snippet: "s" }] })).toBe(false);
    expect(examMaterialCheck.validate({ ...draft, actions: "one" })).toBe(false);
  });
});
