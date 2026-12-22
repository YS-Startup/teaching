import { DRAFT_NOTE, asCount, asString, asStringArray, defineTool, list, note, oneOf, record, s, type Infer } from "../tool";
import { FEATURE_NAMES } from "./ai-labeling";

/**
 * 未成年人保护合规审计: an audit of the requirements for protecting minors,
 * worked out from the platform's own records. A requirement the records
 * cannot show is 待核实 and never 符合, so the audit cannot be read as a
 * clean bill of health. It is a draft, not legal advice.
 */

const STATUSES = ["符合", "部分符合", "待核实"] as const;
type Status = (typeof STATUSES)[number];

const SHAPE = record({
  title: s(),
  summary: s(),
  /** 审计事项: each requirement, its basis, its status and what the records show. */
  items: list(record({ item: s(), basis: s(), status: oneOf(STATUSES), conclusion: s() })),
  /** 整改与核实事项 */
  fixes: list(),
  checkNote: s(),
});

export type MinorAuditDraft = Infer<typeof SHAPE>;

export interface MinorAuditInput {
  schoolName: string;
  /** Days the figures cover. */
  periodDays: number;
  /** True when the school has switched the AI features on. */
  aiEnabled: boolean;
  /** The grades the study partner is open to. */
  tutorGrades: number[];
  /** The grades the study partner is open to that belong to the primary stage. */
  primaryTutorGrades: number[];
  /** The primary stage's name, and what the system's rules say a pupil at that stage may do, in the system's language. */
  primaryStageName: string;
  primaryStageRule: string;
  /** Days tutor transcripts are kept, from the school's policy. */
  retentionDays: number;
  /** True when the school has an approved statement on the use of AI. */
  hasStatement: boolean;
  /** Every row the audit log records for the period, including the rows that record no model call. */
  auditRows: number;
  /** Model calls the audit log records for the period. */
  auditCalls: number;
  auditOk: number;
  auditFallback: number;
  /** The features a model call was made for, most used first. */
  auditFeatures: string[];
  /** Safety alerts raised for the school in the period. */
  alertTotal: number;
  alertHigh: number;
  /** Alerts that are not resolved yet: nobody has looked at them, or they are acknowledged and still open. */
  alertUnresolved: number;
  /** Students in the school, and how many have a guardian's answer on the study partner. */
  consentStudents: number;
  consentGranted: number;
  consentRevoked: number;
  consentNone: number;
  notes: string;
}

interface AuditItem {
  item: string;
  basis: string;
  status: Status;
  conclusion: string;
}

function demo(p: MinorAuditInput): MinorAuditDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const notes = asString(p.notes).trim();
  const periodDays = Math.max(1, asCount(p.periodDays) || 30);
  const aiEnabled = p.aiEnabled === true;
  const grades = (Array.isArray(p.tutorGrades) ? p.tutorGrades : [])
    .map((grade) => Number(grade))
    .filter((grade) => Number.isInteger(grade) && grade >= 1);
  const primaryGrades = (Array.isArray(p.primaryTutorGrades) ? p.primaryTutorGrades : [])
    .map((grade) => Number(grade))
    .filter((grade) => Number.isInteger(grade) && grade >= 1);
  const primaryStageName = asString(p.primaryStageName, "小学").trim() || "小学";
  const primaryStageRule = asString(
    p.primaryStageRule,
    "小学阶段学生不应独立使用开放式内容生成功能，须在教师指导下使用。",
  );
  const retentionDays = asCount(p.retentionDays);
  const hasStatement = p.hasStatement === true;
  const auditRows = asCount(p.auditRows);
  const auditCalls = asCount(p.auditCalls);
  const auditOk = asCount(p.auditOk);
  const auditFallback = asCount(p.auditFallback);
  const auditFeatures = asStringArray(p.auditFeatures);
  const alertTotal = asCount(p.alertTotal);
  const alertHigh = asCount(p.alertHigh);
  const alertUnresolved = asCount(p.alertUnresolved);
  const students = asCount(p.consentStudents);
  const granted = asCount(p.consentGranted);
  const revoked = asCount(p.consentRevoked);
  const none = asCount(p.consentNone);

  const scope: AuditItem = !aiEnabled
    ? {
        item: "AI 学习伙伴的启用范围",
        basis: "《未成年人网络保护条例》《中小学生生成式人工智能使用指南（2025年版）》",
        status: "符合",
        conclusion: "记录显示学校未启用 AI 功能，本项无需整改；启用前须重新审计。",
      }
    : grades.length === 0
      ? {
          item: "AI 学习伙伴的启用范围",
          basis: "《未成年人网络保护条例》《中小学生生成式人工智能使用指南（2025年版）》",
          status: "部分符合",
          conclusion: "记录显示已启用 AI 功能，但没有设置学习伙伴的开放年级。",
        }
      : primaryGrades.length > 0
        ? {
            item: "AI 学习伙伴的启用范围",
            basis: "《未成年人网络保护条例》《中小学生生成式人工智能使用指南（2025年版）》",
            status: "待核实",
            conclusion: `记录显示学习伙伴向 ${grades.join("、")} 年级开放，其中包含${primaryStageName}年级；${primaryStageRule}记录无法显示是否有教师指导，请核实各学习空间的安排。`,
          }
        : {
            item: "AI 学习伙伴的启用范围",
            basis: "《未成年人网络保护条例》《中小学生生成式人工智能使用指南（2025年版）》",
            status: "符合",
            conclusion: `记录显示学习伙伴向 ${grades.join("、")} 年级开放，且只在教师发布的学习空间内使用。`,
          };

  const consent: AuditItem =
    students === 0
      ? {
          item: "监护人同意的取得情况",
          basis: "《个人信息保护法》《儿童个人信息网络保护规定》",
          status: "待核实",
          conclusion: "记录中没有学生，无法核对监护人同意的情况。",
        }
      : granted === 0
        ? {
            item: "监护人同意的取得情况",
            basis: "《个人信息保护法》《儿童个人信息网络保护规定》",
            status: "待核实",
            conclusion: `记录显示 ${students} 名学生中没有取得监护人同意的记录，请核实是否已通过其他方式取得同意。`,
          }
        : none === 0 && revoked === 0
          ? {
              item: "监护人同意的取得情况",
              basis: "《个人信息保护法》《儿童个人信息网络保护规定》",
              status: "符合",
              conclusion: `记录显示 ${students} 名学生的监护人均已同意。`,
            }
          : {
              item: "监护人同意的取得情况",
              basis: "《个人信息保护法》《儿童个人信息网络保护规定》",
              status: "部分符合",
              conclusion: `记录显示 ${granted} 名学生已取得监护人同意，${none} 名尚未答复，${revoked} 名已撤回；未取得同意的学生不应使用学习伙伴。`,
            };

  const alerts: AuditItem =
    alertTotal === 0
      ? {
          item: "安全预警的处置",
          basis: "《未成年人网络保护条例》",
          status: "待核实",
          conclusion: "记录中没有安全预警，这不能说明没有发生，请结合学校的线下记录核实。",
        }
      : alertUnresolved > 0
        ? {
            item: "安全预警的处置",
            basis: "《未成年人网络保护条例》",
            status: "部分符合",
            conclusion: `记录显示 ${alertTotal} 条安全预警，其中 ${alertHigh} 条为高等级，${alertUnresolved} 条尚未处理完毕。`,
          }
        : {
            item: "安全预警的处置",
            basis: "《未成年人网络保护条例》",
            status: "符合",
            conclusion: `记录显示 ${alertTotal} 条安全预警，其中 ${alertHigh} 条为高等级，均已处理完毕。`,
          };

  const featureNames = auditFeatures.slice(0, 12).map((feature) => FEATURE_NAMES[feature] ?? feature);
  const featuresText =
    featureNames.length === 0
      ? ""
      : `，涉及 ${auditFeatures.length} 项功能${auditFeatures.length > featureNames.length ? `（这里只列出使用最多的 ${featureNames.length} 项）` : ""}：${featureNames.join("、")}`;

  const trail: AuditItem =
    auditCalls === 0
      ? {
          item: "AI 使用留痕",
          basis: "《生成式人工智能服务管理暂行办法》",
          status: "待核实",
          conclusion:
            auditRows === 0
              ? `记录中近 ${periodDays} 天没有 AI 调用记录，请核实学校是否使用过 AI 功能。`
              : `记录中近 ${periodDays} 天有 ${auditRows} 条留痕，但没有模型调用记录，请核实学校是否使用过 AI 功能。`,
        }
      : {
          item: "AI 使用留痕",
          basis: "《生成式人工智能服务管理暂行办法》",
          status: "符合",
          conclusion: `记录显示近 ${periodDays} 天共 ${auditCalls} 次 AI 调用${featuresText}，其中 ${auditOk} 次由配置的模型回答，${auditFallback} 次由离线提供方回答；调用记录已保存，离线回答的次数须由学校关注。`,
        };

  const retention: AuditItem =
    retentionDays > 0
      ? {
          item: "个人信息的保存期限已明确",
          basis: "《个人信息保护法》",
          status: "符合",
          conclusion: `记录显示学习伙伴对话记录保存 ${retentionDays} 天；是否按期删除须由学校另行核实。`,
        }
      : {
          item: "个人信息的保存期限已明确",
          basis: "《个人信息保护法》",
          status: "待核实",
          conclusion: "记录中没有保存期限的设置，请核实学校的保存期限。",
        };

  const statement: AuditItem = hasStatement
    ? {
        item: "AI 使用规范",
        basis: "《中小学生生成式人工智能使用指南（2025年版）》",
        status: "符合",
        conclusion: "记录显示学校已设置经批准的 AI 使用说明。",
      }
    : {
        item: "AI 使用规范",
        basis: "《中小学生生成式人工智能使用指南（2025年版）》",
        status: "待核实",
        conclusion: "平台设置中没有经批准的 AI 使用说明；学校是否另有规定须核实。",
      };

  const items: AuditItem[] = [
    scope,
    consent,
    alerts,
    trail,
    retention,
    statement,
    {
      item: "AI 生成内容的标识",
      basis: "《人工智能生成合成内容标识办法》",
      status: "待核实",
      conclusion: "平台记录无法显示内容是否已标注，须由学校抽查教师发出的内容。",
    },
    {
      item: "使用时长限制与防沉迷",
      basis: "《未成年人网络保护条例》",
      status: "待核实",
      conclusion: "平台记录无法显示时长限制的执行情况，须由学校核实单次使用上限和实际执行。",
    },
    {
      item: "投诉举报渠道",
      basis: "《未成年人网络保护条例》",
      status: "待核实",
      conclusion: "平台记录无法显示学校是否公布了投诉举报渠道，须由学校核实。",
    },
  ];

  const fixes = items
    .filter((entry) => entry.status !== "符合")
    .map((entry) => `${entry.status === "部分符合" ? "整改" : "核实"}：${entry.item}——${entry.conclusion}`);

  const count = (status: Status) => items.filter((entry) => entry.status === status).length;

  return {
    title: `${schoolName}未成年人保护合规审计`,
    summary: `本审计依据平台近 ${periodDays} 天的记录编制：AI 调用 ${auditCalls} 次，安全预警 ${alertTotal} 条，学生 ${students} 人。${items.length} 项要求中，符合 ${count("符合")} 项，部分符合 ${count("部分符合")} 项，待核实 ${count("待核实")} 项。待核实项不能视为符合，须由学校补充材料后确认。`,
    items,
    fixes,
    checkNote: note(
      "本审计为 AI 草稿，只依据平台记录，不能替代学校自查和主管部门的检查；须对照《未成年人网络保护条例》《个人信息保护法》《儿童个人信息网络保护规定》审核，并请具备法律专业知识的人员把关。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const minorAudit = defineTool("minor_audit", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份《未成年人保护合规审计》。用简体中文，条理清楚。summary 概括审计依据的记录和各项结论的数量；items 逐项写明要求、依据、状态和结论，状态只能是“符合”“部分符合”或“待核实”，平台记录无法证明的要求一律写“待核实”，不得写成“符合”；fixes 列出需要整改或核实的事项。不得引用具体法条编号；checkNote 提醒本审计只依据平台记录、须由学校和法律专业人士审核，并说明这是 AI 草稿。",
  demo,
  sample: {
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
  },
});
