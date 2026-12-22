import { runFeature } from "@/lib/ai/feature-tools";
import type { User } from "@/lib/types";
import { AiFeatureError, audited } from "../core";
import { getSchool } from "../../school";
import { LIMITS, STUDENT_DATA_TYPES, alertSummary, auditSummary, consentSummary, requireLeader, schoolFacts, systemOf } from "./shared";

/** The notes a person typed, trimmed and capped. */
function notesOf(notes: string): string {
  return notes.trim().slice(0, LIMITS.notes);
}

/** A name or a purpose the person typed: at least two characters, capped. */
function required(value: string, label: string): string {
  const text = value.trim();
  if (text.length < 2) throw new AiFeatureError("invalid", `请填写${label}（至少 2 个字）。`);
  return text.slice(0, LIMITS.topic);
}

/**
 * 个人信息保护告知书: the notice to families about the personal information
 * the platform holds, drafted from what it actually holds. Nothing is saved
 * or published; a person qualified to review it decides what is used.
 */
export async function draftPrivacyNotice(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草个人信息保护告知书");
  const school = schoolFacts(actor);
  const result = await runFeature("privacy_notice", {
    schoolName: school.name,
    dataTypes: STUDENT_DATA_TYPES.map((entry) => entry.data),
    purposes: STUDENT_DATA_TYPES.map((entry) => entry.purpose),
    retentionDays: school.retentionDays,
    contact: school.contact,
    hasUnder14: school.hasUnder14,
    notes: input.notes.trim().slice(0, 1000),
  });
  return audited(actor, "privacy_notice", result, school.name);
}

/**
 * 监护人同意书: the consent form for the personal information of students
 * under 14, drafted from the platform's own purposes. Nothing is saved or
 * published; a person qualified to review it decides what is used.
 */
export async function draftGuardianConsent(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草监护人同意书");
  const school = schoolFacts(actor);
  const result = await runFeature("guardian_consent", {
    schoolName: school.name,
    dataTypes: STUDENT_DATA_TYPES.map((entry) => entry.data),
    purposes: STUDENT_DATA_TYPES.map((entry) => entry.purpose),
    retentionDays: school.retentionDays,
    hasUnder14: school.hasUnder14,
    contact: school.contact,
    notes: notesOf(input.notes),
  });
  const output = audited(actor, "guardian_consent", result, school.name);
  return { ...output, figures: { retentionDays: school.retentionDays, hasUnder14: school.hasUnder14 } };
}

/**
 * 个人信息保护影响评估: the processing activities, the risks and the measures,
 * drafted from what the platform actually does. Nothing is saved.
 */
export async function draftPrivacyImpactAssessment(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草个人信息保护影响评估");
  const school = schoolFacts(actor);
  const result = await runFeature("privacy_impact_assessment", {
    schoolName: school.name,
    dataTypes: STUDENT_DATA_TYPES.map((entry) => entry.data),
    purposes: STUDENT_DATA_TYPES.map((entry) => entry.purpose),
    retentionDays: school.retentionDays,
    hasUnder14: school.hasUnder14,
    aiEnabled: school.aiEnabled,
    tutorGrades: school.tutorGrades,
    notes: notesOf(input.notes),
  });
  return audited(actor, "privacy_impact_assessment", result, school.name);
}

/**
 * 教育APP备案材料: the list of materials for filing an education app. The
 * school checks the materials itself; nothing is saved or filed.
 */
export async function draftAppFiling(actor: User, input: { name: string; purpose: string; notes: string }) {
  requireLeader(actor, "起草教育 APP 备案材料");
  const school = schoolFacts(actor);
  const name = required(input.name, "应用名称");
  const purpose = required(input.purpose, "用途");
  const result = await runFeature("app_filing", {
    schoolName: school.name,
    name,
    purpose,
    notes: notesOf(input.notes),
  });
  return audited(actor, "app_filing", result, name);
}

/**
 * AI生成内容标识方案: where AI-generated content appears in this school and
 * how it is labelled. The features in use come from the audit log, as counts
 * and names only. Nothing is saved.
 */
export async function draftAiLabeling(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草 AI 生成内容标识方案");
  const school = schoolFacts(actor);
  const audit = auditSummary(actor.schoolId, school.since);
  const featuresInUse = audit.byFeature.map((entry) => entry.feature);
  const result = await runFeature("ai_labeling", {
    schoolName: school.name,
    featuresInUse,
    totalCalls: audit.calls,
    periodDays: school.periodDays,
    notes: notesOf(input.notes),
  });
  const output = audited(actor, "ai_labeling", result, school.name);
  return { ...output, figures: { totalCalls: audit.calls, featuresInUse } };
}

/**
 * 算法与生成式AI备案: the filing materials and the safety assessment points
 * for the platform's algorithm. Nothing is saved or filed.
 */
export async function draftAlgorithmFiling(actor: User, input: { name: string; purpose: string; notes: string }) {
  requireLeader(actor, "起草算法与生成式 AI 备案材料");
  const school = schoolFacts(actor);
  const name = required(input.name, "服务名称");
  const purpose = required(input.purpose, "用途");
  const result = await runFeature("algorithm_filing", {
    schoolName: school.name,
    name,
    purpose,
    aiEnabled: school.aiEnabled,
    tutorGrades: school.tutorGrades,
    notes: notesOf(input.notes),
  });
  return audited(actor, "algorithm_filing", result, name);
}

/**
 * 数据安全与出境: the classes of data and what the school must confirm about
 * storage and cross-border transfer. The platform cannot tell where the
 * school hosts its data, so the draft says so rather than assuming.
 */
export async function draftDataSecurity(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草数据安全与出境方案");
  const school = schoolFacts(actor);
  const result = await runFeature("data_security", {
    schoolName: school.name,
    dataTypes: STUDENT_DATA_TYPES.map((entry) => entry.data),
    purposes: STUDENT_DATA_TYPES.map((entry) => entry.purpose),
    retentionDays: school.retentionDays,
    hasUnder14: school.hasUnder14,
    hostingKnown: false,
    notes: notesOf(input.notes),
  });
  return audited(actor, "data_security", result, school.name);
}

/**
 * 未成年人保护合规审计: an audit of the requirements for protecting minors,
 * from the platform's own records. Counts only: no student, no alert excerpt,
 * no message. Nothing is saved.
 */
export async function draftMinorAudit(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草未成年人保护合规审计");
  const school = schoolFacts(actor);
  const system = systemOf(actor.schoolId);
  const audit = auditSummary(actor.schoolId, school.since);
  const alerts = alertSummary(actor.schoolId, school.since);
  const consent = consentSummary(actor.schoolId);
  const result = await runFeature("minor_audit", {
    schoolName: school.name,
    periodDays: school.periodDays,
    aiEnabled: school.aiEnabled,
    tutorGrades: school.tutorGrades,
    primaryTutorGrades: school.tutorGrades.filter((grade) => system.stageOf(grade) === "primary"),
    primaryStageName: system.stageName("primary"),
    primaryStageRule: system.aiUseStageRule("primary"),
    retentionDays: school.retentionDays,
    hasStatement: school.approvedStatement.trim() !== "",
    auditRows: audit.total,
    auditCalls: audit.calls,
    auditOk: audit.ok,
    auditFallback: audit.fallback,
    auditFeatures: audit.byFeature.map((entry) => entry.feature),
    alertTotal: alerts.total,
    alertHigh: alerts.high,
    alertUnresolved: alerts.unresolved,
    consentStudents: consent.students,
    consentGranted: consent.granted,
    consentRevoked: consent.revoked,
    consentNone: consent.none,
    notes: notesOf(input.notes),
  });
  const output = audited(actor, "minor_audit", result, school.name);
  return {
    ...output,
    figures: {
      auditCalls: audit.calls,
      alertTotal: alerts.total,
      alertUnresolved: alerts.unresolved,
      consentStudents: consent.students,
      consentGranted: consent.granted,
      consentNone: consent.none,
    },
  };
}

/**
 * 防沉迷与青少年模式: the measures that keep students from spending too long
 * in the study partner. The session limit is the school's own setting.
 * Nothing is saved.
 */
export async function draftAntiAddiction(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草防沉迷与青少年模式方案");
  const school = schoolFacts(actor);
  const sessionLimitMinutes = getSchool(actor.schoolId).policy.defaultSessionLimitMinutes;
  const result = await runFeature("anti_addiction", {
    schoolName: school.name,
    sessionLimitMinutes,
    tutorGrades: school.tutorGrades,
    aiEnabled: school.aiEnabled,
    notes: notesOf(input.notes),
  });
  const output = audited(actor, "anti_addiction", result, school.name);
  return { ...output, figures: { sessionLimitMinutes } };
}

/**
 * 进校园应用审核意见: a review of a tool the school is thinking of letting
 * in. The school decides whether it is admitted; nothing is saved.
 */
export async function reviewToolForSchool(
  actor: User,
  input: { name: string; purpose: string; dataShared: string; notes: string },
) {
  requireLeader(actor, "审核进校园应用");
  const school = schoolFacts(actor);
  const name = required(input.name, "应用名称");
  const purpose = required(input.purpose, "用途");
  const result = await runFeature("tool_whitelist", {
    schoolName: school.name,
    name,
    purpose,
    dataShared: input.dataShared.trim().slice(0, LIMITS.short),
    notes: notesOf(input.notes),
  });
  return audited(actor, "tool_whitelist", result, name);
}

/**
 * 生成式AI使用规范: the school rule on generative AI. The stage rules come
 * from the school's system, and the statement is the school's own unless the
 * leader typed one. Nothing is saved or published.
 */
export async function draftAiUseRules(actor: User, input: { statement: string; notes: string }) {
  requireLeader(actor, "起草生成式 AI 使用规范");
  const school = schoolFacts(actor);
  const system = systemOf(actor.schoolId);
  const statement = input.statement.trim().slice(0, LIMITS.notes) || school.approvedStatement;
  const result = await runFeature("ai_use_rules", {
    schoolName: school.name,
    tutorGrades: school.tutorGrades,
    statement,
    stageRules: (["primary", "junior", "senior"] as const).map((stage) => system.aiUseStageRule(stage)),
    notes: notesOf(input.notes),
  });
  return audited(actor, "ai_use_rules", result, school.name);
}

/* ------------------------------------------------------------ exam material */

export interface ExamMaterialHit {
  /** The words around the match, as they appear in the text. */
  snippet: string;
  /** Why this looks like exam material. */
  reason: string;
}

export type ExamMaterialRisk = "高" | "中" | "低";

/** What a paper looks like: the markers the rule looks for, and why each one gives the text away. */
const EXAM_MARKERS: { marker: string; test: RegExp; reason: string }[] = [
  { marker: "密封线", test: /密封线/, reason: "出现“密封线”，这是试卷卷面的常见标记。" },
  { marker: "准考证号", test: /准考证号/, reason: "出现“准考证号”，试卷通常要求考生填写准考证号。" },
  { marker: "考场", test: /考场/, reason: "出现“考场”，这是考试安排中的常见用语。" },
  { marker: "座位号", test: /座位号/, reason: "出现“座位号”，试卷通常要求考生填写座位号。" },
  { marker: "得分", test: /得分/, reason: "出现“得分”，这是试卷评分栏的常见用语。" },
  { marker: "评卷人", test: /评卷人/, reason: "出现“评卷人”，这是试卷评分栏的常见用语。" },
  { marker: "绝密", test: /绝密/, reason: "出现“绝密”，这是试题保密等级的标记。" },
  { marker: "启用前", test: /启用前/, reason: "出现“启用前”，这是试卷保密启用的常见表述。" },
  { marker: "试卷", test: /试卷/, reason: "出现“试卷”，这段文字可能在谈论一份试卷。" },
  { marker: "考试时间", test: /考试时间/, reason: "出现“考试时间”，试卷通常写明考试时间。" },
  { marker: "分节标题", test: /^[一二三四五六七八九十]{1,3}、\s*\S{1,12}/m, reason: "行首出现“一、”这样的分节标题，是试卷的常见写法。" },
  // A page reference on its own ("请翻到第 3 页") is ordinary text; a paper numbers its pages against a total.
  { marker: "页码", test: /第\s*\d+\s*页\s*[（(]?\s*共\s*\d+\s*页/, reason: "出现“第 N 页（共 M 页）”，这是试卷页码的常见写法。" },
];

/** A marker that on its own makes the text look like exam material. */
const SEVERE_MARKERS = ["绝密", "启用前", "密封线"];

/** The words around a match, so the person can see where it was found. */
function snippetAround(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 10);
  const end = Math.min(text.length, index + length + 10);
  const slice = text.slice(start, end).replace(/\s+/g, " ").trim();
  return `${start > 0 ? "……" : ""}${slice}${end < text.length ? "……" : ""}`;
}

/**
 * The exam-material markers in a text, worked out by rule. One hit per
 * marker, the first place it appears. The text itself never leaves this
 * function: only the snippet around each match does.
 */
export function detectExamMaterial(text: string): { hits: ExamMaterialHit[]; risk: ExamMaterialRisk } {
  const detections: { marker: string; hit: ExamMaterialHit }[] = [];
  for (const entry of EXAM_MARKERS) {
    const index = text.search(entry.test);
    if (index < 0) continue;
    const matched = text.slice(index).match(entry.test)?.[0] ?? entry.marker;
    detections.push({
      marker: entry.marker,
      hit: { snippet: snippetAround(text, index, matched.length), reason: entry.reason },
    });
  }
  const severe = detections.some((detection) => SEVERE_MARKERS.includes(detection.marker));
  const risk: ExamMaterialRisk = severe || detections.length >= 2 ? "高" : detections.length === 1 ? "中" : "低";
  return { hits: detections.map((detection) => detection.hit), risk };
}

/**
 * 试题保密检查: whether a text the leader is about to put into an AI tool
 * looks like exam material. The hits and the risk are worked out by rule and
 * set on the draft, so the model cannot change them; only the snippet around
 * each hit is sent to the provider, never the whole text. A text longer than
 * the limit is turned away rather than cut, because a paper cut short could
 * come back with none of its markers. Nothing is saved.
 */
export async function checkExamMaterial(actor: User, input: { text: string }) {
  requireLeader(actor, "使用试题保密检查");
  const text = input.text.trim();
  if (text.length < 4) throw new AiFeatureError("invalid", "请粘贴至少 4 个字的文本。");
  if (text.length > LIMITS.text) {
    throw new AiFeatureError("invalid", `文本超过 ${LIMITS.text} 字，本工具不做截断；请分成几段分别检查，每段不超过 ${LIMITS.text} 字。`);
  }
  const { hits, risk } = detectExamMaterial(text);
  const result = await runFeature("exam_material_check", { hits, risk });
  const output = audited(actor, "exam_material_check", result, `试题保密检查（命中 ${hits.length} 处）`);
  return { ...output, data: { ...output.data, risk, hits }, figures: { risk, hits } };
}
