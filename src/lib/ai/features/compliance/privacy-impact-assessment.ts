import { DRAFT_NOTE, asNumber, asString, asStringArray, defineTool, list, note, oneOf, record, s, type Infer } from "../tool";

/**
 * 个人信息保护影响评估: the assessment a school makes of what processing
 * students' personal information means for the people it is about. The
 * activities are the platform's own, sent as facts; the risk levels are
 * worked out from the school's settings. It is a draft for a person
 * qualified in the law to review, not legal advice.
 */

const LEVELS = ["高", "中", "低"] as const;
type Level = (typeof LEVELS)[number];

const SHAPE = record({
  title: s(),
  /** 处理活动: each activity, its purpose, the data it needs and why it is necessary. */
  activities: list(record({ activity: s(), purpose: s(), data: s(), necessity: s() })),
  /** 风险与措施: each risk, how serious it is here, and what is done about it. */
  risks: list(record({ risk: s(), level: oneOf(LEVELS), measure: s() })),
  conclusion: s(),
  checkNote: s(),
});

export type PrivacyImpactAssessmentDraft = Infer<typeof SHAPE>;

export interface PrivacyImpactAssessmentInput {
  schoolName: string;
  /** The kinds of personal information the platform holds. */
  dataTypes: string[];
  /** What the school uses each kind for, in the same order as `dataTypes`. */
  purposes: string[];
  /** Days tutor transcripts are kept, from the school's policy. */
  retentionDays: number;
  /** True when the school has students under 14, whose information is sensitive. */
  hasUnder14: boolean;
  /** True when the school has switched the AI features on. */
  aiEnabled: boolean;
  /** The grades the study partner is open to. */
  tutorGrades: number[];
  notes: string;
}

function demo(p: PrivacyImpactAssessmentInput): PrivacyImpactAssessmentDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const dataTypes = asStringArray(p.dataTypes);
  const purposes = asStringArray(p.purposes);
  const retentionDays = Math.max(0, Math.round(asNumber(p.retentionDays, 365)));
  const notes = asString(p.notes).trim();
  const hasUnder14 = p.hasUnder14 === true;
  const aiEnabled = p.aiEnabled === true;

  const activities = dataTypes.map((data, index) => {
    const purpose = purposes[index] ?? "教学管理";
    return {
      activity: `收集和使用${data}`,
      purpose,
      data,
      necessity: `为实现“${purpose}”所必需；不收集与该目的无关的信息。`,
    };
  });
  if (aiEnabled) {
    activities.push({
      activity: "保存和查看学习伙伴对话记录",
      purpose: "教师了解学生的学习过程，并在需要时给予指导",
      data: "学习伙伴对话记录、所在年级和学习空间设置",
      necessity: `对话记录只在教师发布的学习空间内产生，学校设置的保存期限为 ${retentionDays} 天；平台不会自动删除到期记录，是否按期删除须由学校向平台运营方确认；不作为评价学生的依据。`,
    });
  }

  const risks: { risk: string; level: Level; measure: string }[] = [
    {
      risk: "处理不满十四周岁学生的个人信息",
      level: hasUnder14 ? "高" : "低",
      measure: hasUnder14
        ? "处理前取得监护人的单独同意，制定专门的个人信息处理规则，并明确撤回同意的渠道。"
        : "如后续招收不满十四周岁的学生，须重新评估并取得监护人的单独同意。",
    },
    {
      risk: "学习伙伴对话记录保存时间过长",
      level: retentionDays > 365 ? "中" : "低",
      measure: `学校设置的保存期限为 ${retentionDays} 天；平台不会自动删除到期记录，请学校向平台运营方确认是否按期删除，并确认该期限与教学需要相称。`,
    },
    {
      risk: "越权访问或未经授权的查看",
      level: "中",
      measure: "按角色限制访问范围，教师只能查看本人所教班级的数据；学校定期检查访问记录。",
    },
    {
      risk: "AI 生成内容不准确，影响教学判断",
      level: "中",
      measure: "AI 起草的内容须由教师审核后才发给学生或家长；不直接用 AI 的输出来评价学生。",
    },
    {
      risk: "数据的存放地点和是否出境尚未确认",
      level: "中",
      measure: "向平台运营方确认数据存放地点、是否使用境外服务，并按规定办理相应手续。",
    },
    {
      risk: "撤回同意后处理未及时停止",
      level: "中",
      measure: "明确撤回渠道和处理时限，收到撤回后停止相应处理并留下记录。",
    },
  ];

  return {
    title: `${schoolName}个人信息保护影响评估`,
    activities,
    risks,
    conclusion: `综合以上处理活动和风险，学校在落实上述措施的前提下，处理学生个人信息的风险总体可控。${
      hasUnder14 ? "涉及不满十四周岁学生的处理，须先取得监护人的单独同意。" : ""
    }本评估结论为草稿，须由学校审核后确定。`,
    checkNote: note(
      "本评估为 AI 草稿，须由学校依据《个人信息保护法》《未成年人网络保护条例》和学校实际情况审核，必要时请具备法律专业知识的人员把关；评估报告应按学校规定留存备查。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const privacyImpactAssessment = defineTool("privacy_impact_assessment", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份《个人信息保护影响评估》。用简体中文，条理清楚。activities 按输入给出的数据类型和目的逐项说明处理活动、目的、所涉信息和必要性，不得增加输入中没有的数据类型；涉及学习伙伴对话记录的保存期限只写学校设置的数值，并说明平台不会自动删除到期记录、是否按期删除须由学校向平台运营方确认，不得写成到期自动删除；risks 逐项写明风险、风险等级（只能是“高”“中”或“低”）和拟采取的措施；conclusion 写明在落实措施的前提下风险是否可控。不得引用具体法条编号；checkNote 提醒须由学校和法律专业人士审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    dataTypes: ["学生姓名、邮箱和年级", "作业、提交内容和成绩", "出勤记录", "学习伙伴对话记录", "家长或监护人的姓名和联系方式"],
    purposes: ["身份识别和班级管理", "布置、提交和批改作业", "出勤记录和家校联系", "AI 学习伙伴的个别化辅导", "家校沟通"],
    retentionDays: 365,
    hasUnder14: true,
    aiEnabled: true,
    tutorGrades: [4, 5, 6, 7],
    notes: "",
  },
});
