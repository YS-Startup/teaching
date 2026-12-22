import { beforeEach, describe, expect, it } from "vitest";
import { POST as privacyNotice } from "@/app/api/leader/ai/cn/privacy-notice/route";
import { POST as guardianConsent } from "@/app/api/leader/ai/cn/guardian-consent/route";
import { POST as pipia } from "@/app/api/leader/ai/cn/pipia/route";
import { POST as appFiling } from "@/app/api/leader/ai/cn/app-filing/route";
import { POST as aiLabeling } from "@/app/api/leader/ai/cn/ai-labeling/route";
import { POST as algorithmFiling } from "@/app/api/leader/ai/cn/algorithm-filing/route";
import { POST as dataSecurity } from "@/app/api/leader/ai/cn/data-security/route";
import { POST as minorAudit } from "@/app/api/leader/ai/cn/minor-audit/route";
import { POST as antiAddiction } from "@/app/api/leader/ai/cn/anti-addiction/route";
import { POST as toolWhitelist } from "@/app/api/leader/ai/cn/tool-whitelist/route";
import { POST as aiUseRules } from "@/app/api/leader/ai/cn/ai-use-rules/route";
import { POST as examMaterialCheck } from "@/app/api/leader/ai/cn/exam-material-check/route";
import { detectExamMaterial } from "@/lib/services/ai";
import { resetAiRateLimit } from "@/lib/ai-route";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../china-helpers";
import type { Role } from "@/lib/types";

useTestDb();
beforeEach(() => resetAiRateLimit());

const URL = "/api/leader/ai/cn/privacy-notice";

const draft = (body: unknown, user: { id: string; role: Role } | null = ACCOUNTS.leader) =>
  privacyNotice(apiRequest(URL, { method: "POST", body, user: user ?? undefined }));

describe("personal information notice", () => {
  it("is for a school leader only", async () => {
    expect((await draft({}, null)).status).toBe(401);
    expect((await draft({}, ACCOUNTS.student)).status).toBe(403);
    expect((await draft({}, ACCOUNTS.teacher)).status).toBe(403);
    expect((await draft({}, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft({})).status).toBe(200);
  });

  it("is drafted from what the platform holds and the school's own settings", async () => {
    const { response, payload } = await sentToProvider(() => draft({ notes: "学校计划下学期扩大使用范围。" }));
    const body = await readJson<{ data: { title: string; purposes: { data: string }[]; retention: string } }>(response);
    expect(body.data.title).toContain("Maple Grove K-8 School");
    expect(body.data.purposes.length).toBeGreaterThanOrEqual(4);
    expect(body.data.retention).toContain("365");
    // The platform has no purge job, so the notice must not promise a deletion.
    expect(body.data.retention).toContain("平台运营方");
    expect(body.data.retention).not.toContain("到期后删除");

    expect(payload.schoolName).toBe("Maple Grove K-8 School");
    expect(payload.retentionDays).toBe(365);
    expect(payload.hasUnder14).toBe(true);
    expect(payload.notes).toBe("学校计划下学期扩大使用范围。");
    // No student's name reaches the provider.
    expect(JSON.stringify(payload)).not.toContain("Maya Lin");
  });

  it("records the action", async () => {
    await draft({});
    expect(auditRows("cn_privacy_notice")).toEqual([
      { actorId: ACCOUNTS.leader.id, actorRole: "leader", status: "ok", provider: "demo" },
    ]);
  });
});

/* ------------------------------------------------- every compliance route */

type Handler = (request: Request) => Promise<Response>;

interface ComplianceRoute {
  feature: string;
  url: string;
  handler: Handler;
  /** A body the leader would send. */
  body: Record<string, unknown>;
}

const NOTES = { notes: "" };
const NAMED = { name: "BrightPath 学习平台", purpose: "作业布置与批改", notes: "" };
const EXAM_TEXT = [
  "绝密★启用前",
  "2026 学年第一学期期末考试 九年级数学试卷",
  "考试时间：90 分钟",
  "一、选择题（每题 3 分，共 30 分）",
  "1. 已知二次函数的图像经过点 A，请写出完整的解题过程并说明理由。",
  "第 1 页（共 6 页）",
].join("\n");

const ROUTES: ComplianceRoute[] = [
  { feature: "cn_guardian_consent", url: "/api/leader/ai/cn/guardian-consent", handler: guardianConsent, body: NOTES },
  { feature: "cn_pipia", url: "/api/leader/ai/cn/pipia", handler: pipia, body: NOTES },
  { feature: "cn_app_filing", url: "/api/leader/ai/cn/app-filing", handler: appFiling, body: NAMED },
  { feature: "cn_ai_labeling", url: "/api/leader/ai/cn/ai-labeling", handler: aiLabeling, body: NOTES },
  { feature: "cn_algorithm_filing", url: "/api/leader/ai/cn/algorithm-filing", handler: algorithmFiling, body: NAMED },
  { feature: "cn_data_security", url: "/api/leader/ai/cn/data-security", handler: dataSecurity, body: NOTES },
  { feature: "cn_minor_audit", url: "/api/leader/ai/cn/minor-audit", handler: minorAudit, body: NOTES },
  { feature: "cn_anti_addiction", url: "/api/leader/ai/cn/anti-addiction", handler: antiAddiction, body: NOTES },
  {
    feature: "cn_tool_whitelist",
    url: "/api/leader/ai/cn/tool-whitelist",
    handler: toolWhitelist,
    body: { name: "某智能练习应用", purpose: "初中数学课后练习", dataShared: "学生姓名、年级和练习记录", notes: "" },
  },
  { feature: "cn_ai_use_rules", url: "/api/leader/ai/cn/ai-use-rules", handler: aiUseRules, body: NOTES },
  { feature: "cn_exam_material_check", url: "/api/leader/ai/cn/exam-material-check", handler: examMaterialCheck, body: { text: EXAM_TEXT } },
];

const call = (route: ComplianceRoute, body: unknown = route.body, user: { id: string; role: Role } | null = ACCOUNTS.leader) =>
  route.handler(apiRequest(route.url, { method: "POST", body, user: user ?? undefined }));

const route = (feature: string): ComplianceRoute => {
  const found = ROUTES.find((entry) => entry.feature === feature);
  if (!found) throw new Error(`no route for ${feature}`);
  return found;
};

describe.each(ROUTES)("$feature", (entry) => {
  it("is for a school leader only", async () => {
    expect((await call(entry, entry.body, null)).status).toBe(401);
    expect((await call(entry, entry.body, ACCOUNTS.student)).status).toBe(403);
    expect((await call(entry, entry.body, ACCOUNTS.teacher)).status).toBe(403);
    expect((await call(entry, entry.body, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(entry)).status).toBe(200);
  });

  it("records the action, saves nothing and sends no student's name", async () => {
    const tables = ["assignments", "submissions", "consents", "messages", "announcements"];
    const before = tables.reduce((sum, table) => sum + rowCount(table), 0);
    const { response, payload } = await sentToProvider(() => call(entry));
    expect(response.status).toBe(200);
    expect(auditRows(entry.feature)).toEqual([
      { actorId: ACCOUNTS.leader.id, actorRole: "leader", status: "ok", provider: "demo" },
    ]);
    expect(tables.reduce((sum, table) => sum + rowCount(table), 0)).toBe(before);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Aiden Brooks");
    expect(sent).not.toContain("Sofia Martinez");
  });
});

/* ------------------------------------------------------- guardian consent */

describe("guardian consent form", () => {
  it("is drafted from the platform's own purposes and the school's settings", async () => {
    const { response, payload } = await sentToProvider(() =>
      call(route("cn_guardian_consent"), { notes: "下学期扩大使用范围。" }),
    );
    const body = await readJson<{
      data: { title: string; items: { item: string; period: string }[]; withdrawal: string };
      figures: { retentionDays: number; hasUnder14: boolean };
    }>(response);
    expect(body.data.title).toContain("Maple Grove K-8 School");
    expect(body.data.items).toHaveLength(5);
    expect(body.data.items[3].period).toContain("365");
    expect(body.data.withdrawal).toContain("sarah.chen@maplegrove.edu");
    expect(body.figures).toEqual({ retentionDays: 365, hasUnder14: true });
    expect(payload.notes).toBe("下学期扩大使用范围。");
    expect(payload.hasUnder14).toBe(true);
  });
});

/* ------------------------------------------------------------------ pipia */

describe("personal information impact assessment", () => {
  it("assesses what the platform does, with the grades the study partner is open to", async () => {
    const { response, payload } = await sentToProvider(() => call(route("cn_pipia")));
    const body = await readJson<{ data: { activities: unknown[]; risks: { level: string }[]; conclusion: string } }>(response);
    expect(body.data.activities.length).toBe(6);
    expect(body.data.risks.length).toBeGreaterThanOrEqual(5);
    expect(body.data.risks.every((entry) => ["高", "中", "低"].includes(entry.level))).toBe(true);
    expect(body.data.conclusion).toContain("单独同意");
    expect(payload.tutorGrades).toEqual([4, 5, 6, 7]);
    expect(payload.aiEnabled).toBe(true);
  });
});

/* -------------------------------------------------------------- app filing */

describe("education app filing materials", () => {
  it("needs the app's name and purpose", async () => {
    expect((await call(route("cn_app_filing"), { notes: "" })).status).toBe(400);
    expect((await call(route("cn_app_filing"), { name: "A", purpose: "教学", notes: "" })).status).toBe(400);
  });

  it("marks every material as still needed until the school says otherwise", async () => {
    const { response, payload } = await sentToProvider(() => call(route("cn_app_filing")));
    const body = await readJson<{ data: { materials: { status: string }[]; statement: string; checkNote: string } }>(response);
    expect(body.data.materials.length).toBeGreaterThanOrEqual(6);
    expect(body.data.materials.every((entry) => entry.status === "需补充")).toBe(true);
    expect(body.data.statement).toContain("作业布置与批改");
    expect(body.data.checkNote).toContain("省级教育移动互联网应用程序备案系统");
    expect(payload.name).toBe("BrightPath 学习平台");

    const ready = await readJson<{ data: { materials: { material: string; status: string }[] } }>(
      await call(route("cn_app_filing"), { ...NAMED, notes: "营业执照已具备。" }),
    );
    expect(ready.data.materials.find((entry) => entry.material.includes("资质"))?.status).toBe("已具备");
  });
});

/* ------------------------------------------------------------ ai labelling */

describe("AI content labelling scheme", () => {
  it("names the features the audit log shows in use", async () => {
    const { response, payload } = await sentToProvider(() => call(route("cn_ai_labeling")));
    const body = await readJson<{ data: { plan: string }; figures: { totalCalls: number; featuresInUse: string[] } }>(response);
    expect(body.figures.totalCalls).toBe(payload.totalCalls);
    expect(body.figures.featuresInUse).toEqual(payload.featuresInUse);
    expect(Array.isArray(body.figures.featuresInUse)).toBe(true);
    if (body.figures.totalCalls > 0) expect(body.data.plan).toContain(String(body.figures.totalCalls));
  });
});

/* -------------------------------------------------------- algorithm filing */

describe("algorithm and generative AI filing", () => {
  it("needs the service's name and purpose", async () => {
    expect((await call(route("cn_algorithm_filing"), { notes: "" })).status).toBe(400);
  });

  it("describes what the platform actually does", async () => {
    const { response, payload } = await sentToProvider(() => call(route("cn_algorithm_filing")));
    const body = await readJson<{ data: { materials: unknown[]; algorithm: string; assessment: string[] } }>(response);
    expect(body.data.materials.length).toBeGreaterThanOrEqual(6);
    expect(body.data.algorithm).toContain("BrightPath 学习平台");
    expect(body.data.algorithm).toContain("4、5、6、7 年级");
    expect(body.data.assessment).toHaveLength(7);
    expect(payload.aiEnabled).toBe(true);
  });
});

/* ----------------------------------------------------------- data security */

describe("data security and cross-border transfer", () => {
  it("says that the platform does not know where the school hosts its data", async () => {
    const { response, payload } = await sentToProvider(() => call(route("cn_data_security")));
    const body = await readJson<{ data: { classes: { level: string }[]; crossBorder: string[]; checkNote: string } }>(response);
    expect(payload.hostingKnown).toBe(false);
    expect(body.data.crossBorder.join("")).toContain("平台无法确定");
    expect(body.data.checkNote).toContain("平台不知道本校数据的存放地点");
    expect(body.data.classes[0].level).toBe("敏感个人信息");
  });
});

/* ------------------------------------------------------------- minor audit */

describe("minor protection audit", () => {
  it("audits from the platform's own records and returns the counts beside the draft", async () => {
    const { response, payload } = await sentToProvider(() => call(route("cn_minor_audit")));
    const body = await readJson<{
      data: { summary: string; items: { item: string; status: string; conclusion: string }[]; fixes: string[] };
      figures: {
        auditCalls: number;
        alertTotal: number;
        alertUnresolved: number;
        consentStudents: number;
        consentGranted: number;
        consentNone: number;
      };
    }>(response);
    expect(body.figures.auditCalls).toBe(payload.auditCalls);
    expect(body.figures.alertTotal).toBe(payload.alertTotal);
    expect(body.figures.alertUnresolved).toBe(payload.alertUnresolved);
    expect(body.figures.consentStudents).toBe(payload.consentStudents);
    expect(body.data.items.length).toBeGreaterThanOrEqual(8);
    // The draft counts model calls, not every row of the audit log, and the trail says which features were called.
    const trail = body.data.items.find((entry) => entry.item.includes("留痕"));
    expect(trail?.conclusion).toContain(`${payload.auditCalls} 次 AI 调用`);
    if (payload.auditRows !== payload.auditCalls) expect(trail?.conclusion).not.toContain(`${payload.auditRows} 次`);
    expect(body.data.summary).toContain(`AI 调用 ${payload.auditCalls} 次`);
    // An alert that is not resolved keeps its item out of the "all handled" line.
    const alerts = body.data.items.find((entry) => entry.item.includes("安全预警"));
    if (Number(payload.alertUnresolved) > 0) {
      expect(alerts?.status).toBe("部分符合");
      expect(alerts?.conclusion).toContain(`${payload.alertUnresolved} 条尚未处理完毕`);
      expect(body.data.fixes.some((line) => line.includes("安全预警"))).toBe(true);
    }
    // What the records cannot show is never reported as met.
    for (const name of ["标识", "时长限制", "投诉举报"]) {
      expect(body.data.items.find((entry) => entry.item.includes(name))?.status).toBe("待核实");
    }
    expect(body.data.fixes.length).toBe(body.data.items.filter((entry) => entry.status !== "符合").length);
    // Counts only: no alert excerpt and no message reaches the provider.
    expect(JSON.stringify(payload)).not.toContain("excerpt");
  });
});

/* ---------------------------------------------------------- anti-addiction */

describe("anti-addiction and youth mode", () => {
  it("uses the school's own session limit", async () => {
    const { response, payload } = await sentToProvider(() => call(route("cn_anti_addiction")));
    const body = await readJson<{
      data: { measures: { execution: string }[]; messages: string[] };
      figures: { sessionLimitMinutes: number };
    }>(response);
    expect(body.figures.sessionLimitMinutes).toBe(20);
    expect(payload.sessionLimitMinutes).toBe(20);
    expect(body.data.measures[0].execution).toContain("20 分钟");
    expect(body.data.messages).toHaveLength(5);
  });
});

/* ---------------------------------------------------------- tool whitelist */

describe("review of a tool entering the school", () => {
  it("needs the tool's name and purpose", async () => {
    expect((await call(route("cn_tool_whitelist"), { notes: "" })).status).toBe(400);
  });

  it("asks for more material unless the notes say the tool is filed and its data handling is known", async () => {
    const { response, payload } = await sentToProvider(() => call(route("cn_tool_whitelist")));
    const body = await readJson<{ data: { verdict: string; dimensions: { dimension: string }[] } }>(response);
    expect(body.data.verdict).toBe("补充材料后再审");
    expect(body.data.dimensions).toHaveLength(7);
    expect(payload.dataShared).toBe("学生姓名、年级和练习记录");

    const known = await readJson<{ data: { verdict: string } }>(
      await call(route("cn_tool_whitelist"), {
        name: "某智能练习应用",
        purpose: "初中数学课后练习",
        dataShared: "学生姓名",
        notes: "该应用已备案，数据处理方式已说明。",
      }),
    );
    expect(known.data.verdict).toBe("可进入");
  });
});

/* ------------------------------------------------------------ AI use rules */

describe("rules on the use of generative AI", () => {
  it("is drafted from the stage rules and the school's approved statement", async () => {
    const { response, payload } = await sentToProvider(() => call(route("cn_ai_use_rules")));
    const body = await readJson<{ data: { rules: string; prohibitions: string[]; declaration: string; bases: string[] } }>(response);
    expect(payload.stageRules).toHaveLength(3);
    expect(String(payload.statement)).toContain("study partner");
    expect(body.data.rules).toContain("4、5、6、7 年级");
    expect(body.data.prohibitions.join("")).toContain("不得复制生成内容直接作为作业或考试答案");
    expect(body.data.prohibitions.join("")).toContain("不得在考试中使用生成式工具");
    expect(body.data.prohibitions.join("")).toContain("不得把考试材料或学生的个人信息输入 AI 工具");
    expect(body.data.declaration).toContain("未使用");
    expect(body.data.bases).toHaveLength(5);
  });
});

/* --------------------------------------------------- exam material check */

describe("exam material confidentiality check", () => {
  it("needs a text", async () => {
    expect((await call(route("cn_exam_material_check"), {})).status).toBe(400);
    expect((await call(route("cn_exam_material_check"), { text: "太短" })).status).toBe(400);
  });

  it("detects exam material by rule and sends only the words around each marker", async () => {
    const { response, payload } = await sentToProvider(() => call(route("cn_exam_material_check")));
    const body = await readJson<{
      data: { risk: string; hits: { snippet: string; reason: string }[]; actions: string[] };
      figures: { risk: string; hits: { snippet: string; reason: string }[] };
    }>(response);
    expect(body.data.risk).toBe("高");
    expect(body.figures.risk).toBe("高");
    expect(body.data.hits.length).toBeGreaterThanOrEqual(2);
    // The draft's risk and hits are the ones the rule found.
    expect(body.data.hits).toEqual(body.figures.hits);
    expect(body.data.actions.join("")).toContain("不要把这段文字输入任何 AI 工具");
    // The text itself is not sent: only the words around each marker. The
    // payload is compared as the JSON it is, where a newline is written \n,
    // so this fails if the whole text is ever handed to the provider.
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain(JSON.stringify(EXAM_TEXT).slice(1, -1));
    expect(sent).not.toContain("已知二次函数的图像经过点");
    expect(sent).not.toContain("2026 学年第一学期期末考试 九年级数学试卷");
    expect(Object.keys(payload).sort()).toEqual(["hits", "risk"]);
    for (const hit of payload.hits as { snippet: string }[]) {
      expect(hit.snippet.length).toBeLessThan(60);
    }
    expect(payload.risk).toBe("高");
  });

  it("does not take a numbered list inside a sentence for a section heading of a paper", async () => {
    expect(detectExamMaterial("这道题有两种解法：一、加法；二、减法。").risk).toBe("低");
    expect(detectExamMaterial("这道题有两种解法：一、加法；二、减法。").hits).toEqual([]);
    // At the start of a line it is still a section heading.
    const heading = detectExamMaterial("这道题有两种解法。\n一、加法\n二、减法");
    expect(heading.risk).toBe("中");
    expect(heading.hits.map((hit) => hit.reason).join("")).toContain("分节标题");

    const { response } = await sentToProvider(() =>
      call(route("cn_exam_material_check"), { text: "这道题有两种解法：一、加法；二、减法。请翻到第 3 页。" }),
    );
    const body = await readJson<{ data: { risk: string; actions: string[] } }>(response);
    expect(body.data.risk).not.toBe("高");
    expect(body.data.actions.join("")).not.toContain("不要把这段文字输入任何 AI 工具");
    // A page reference on its own is ordinary text; a paper numbers its pages against a total.
    expect(detectExamMaterial("请翻到第 3 页").hits).toEqual([]);
    expect(detectExamMaterial("第 3 页（共 4 页）").hits.map((hit) => hit.reason).join("")).toContain("页码");
  });

  it("turns away a text that is too long instead of checking a cut-off copy of it", async () => {
    const long = `${EXAM_TEXT}\n${"这是一段与试题无关的说明文字。".repeat(400)}`;
    expect(long.length).toBeGreaterThan(6000);
    const { response } = await sentToProvider(() => call(route("cn_exam_material_check"), { text: long }));
    expect(response.status).toBe(400);
    const body = await readJson<{ error?: { message?: string } }>(response);
    expect(body.error?.message).toContain("6000");
    expect(body.error?.message).toContain("不做截断");
  });

  it("says a text with no marker may still be exam material", async () => {
    const response = await call(route("cn_exam_material_check"), {
      text: "请帮我把这段话改得更通顺一些，意思不要变。",
    });
    const body = await readJson<{ data: { risk: string; hits: unknown[]; actions: string[] } }>(response);
    expect(body.data.risk).toBe("低");
    expect(body.data.hits).toEqual([]);
    expect(body.data.actions.join("")).toContain("仍可能是考试材料");
    expect(body.data.actions.join("")).toContain("由您决定");
  });
});
