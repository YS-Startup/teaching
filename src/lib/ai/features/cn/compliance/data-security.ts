import { DRAFT_NOTE, asNumber, asString, asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 数据安全与出境: the classes of data the school holds, what is done to
 * protect each, and what the school must confirm about storage and
 * cross-border transfer. The platform does not know where the school hosts
 * its data, so the draft lists what must be confirmed rather than assuming
 * an answer. It is a draft, not legal advice.
 */

const SHAPE = record({
  title: s(),
  /** 数据分类: each class, its level, examples and the measures taken. */
  classes: list(record({ category: s(), level: s(), examples: s(), measures: s() })),
  /** 出境事项: what the school must confirm about cross-border transfer. */
  crossBorder: list(),
  /** 存储措施 */
  storage: list(),
  /** 核对清单 */
  checklist: list(),
  checkNote: s(),
});

export type DataSecurityDraft = Infer<typeof SHAPE>;

export interface DataSecurityInput {
  schoolName: string;
  /** The kinds of personal information the platform holds. */
  dataTypes: string[];
  /** What the school uses each kind for, in the same order as `dataTypes`. */
  purposes: string[];
  /** Days tutor transcripts are kept, from the school's policy. */
  retentionDays: number;
  /** True when the school has students under 14, whose information is sensitive. */
  hasUnder14: boolean;
  /** False: the platform cannot tell where the school hosts its data. */
  hostingKnown: boolean;
  notes: string;
}

const EXAMPLES: Record<string, string> = {
  "学生姓名、邮箱和年级": "学生名单、班级花名册、平台账号",
  "作业、提交内容和成绩": "作业题目、学生作答、批改反馈和成绩记录",
  "出勤记录": "每日出勤、缺勤和请假记录",
  "学习伙伴对话记录": "学生在学习空间内的提问和 AI 的回复",
  "家长或监护人的姓名和联系方式": "监护人姓名、邮箱和电话",
};

const MEASURES: Record<string, string> = {
  "学生姓名、邮箱和年级": "按角色限制访问，教师只能查看本人所教班级；导出需经学校审批。",
  "作业、提交内容和成绩": "仅任课教师和学校管理人员可见；成绩不对其他学生公开。",
  "出勤记录": "仅班主任和学校管理人员可见；修改留痕。",
  "学习伙伴对话记录": "仅用于学习指导，不作为评价学生的依据；保存期限按学校设置，是否按期删除须向平台运营方确认。",
  "家长或监护人的姓名和联系方式": "仅用于家校沟通；不向其他家长公开。",
};

function demo(p: DataSecurityInput): DataSecurityDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const dataTypes = asStringArray(p.dataTypes);
  const retentionDays = Math.max(0, Math.round(asNumber(p.retentionDays, 365)));
  const notes = asString(p.notes).trim();
  const hasUnder14 = p.hasUnder14 === true;
  const hostingKnown = p.hostingKnown === true;
  const unknown = hostingKnown ? "" : "（平台无法确定，须向平台运营方确认）";

  const classes = dataTypes.map((data) => {
    const aboutGuardian = data.includes("家长") || data.includes("监护人");
    return {
      category: data,
      level: aboutGuardian ? "一般个人信息" : hasUnder14 ? "敏感个人信息" : "一般个人信息",
      examples: EXAMPLES[data] ?? "与该类信息相关的平台记录",
      measures: MEASURES[data] ?? "按角色限制访问，不对外提供。",
    };
  });
  classes.push({
    category: "平台运行日志",
    level: "一般个人信息",
    examples: "AI 功能调用记录、安全预警记录",
    measures: "仅用于安全审计和合规留存，保存期限明确。",
  });
  classes.push({
    category: "是否属于重要数据",
    level: "待认定",
    examples: "学生个人信息汇总、成绩统计等数据集合",
    measures: "须由学校会同主管部门认定；认定前按重要数据的要求管理。",
  });

  return {
    title: `${schoolName}数据安全与数据出境管理方案`,
    classes,
    crossBorder: [
      `数据存放在哪里的服务器，是否在境内？${unknown}`,
      "是否使用境外云服务或境外模型接口？",
      "是否向境外提供学生个人信息？如有，须按《个人信息保护法》办理出境安全评估、订立标准合同或取得认证。",
      "境外服务商能否访问数据？访问范围和访问日志如何记录？",
      "备份是否存放在境外？",
    ],
    storage: [
      "明确各类数据的存放地点和责任方（学校或平台运营方）。",
      "对敏感个人信息采取加密存储和加密传输。",
      "按角色限制访问，教师只能访问本人所教班级的数据。",
      `学习伙伴对话记录的保存期限设置为 ${retentionDays} 天；平台不会自动删除到期记录，是否按期删除须由学校向平台运营方确认；其他数据的保存期限由学校明确。`,
      "定期备份，并确认备份的存放地点和恢复方式。",
      "数据删除和销毁留有记录可查。",
    ],
    checklist: [
      "是否已确认数据存放地点和是否出境？",
      "是否已明确各类数据的保存期限？",
      "是否已落实访问控制和加密措施？",
      "是否已确认 AI 服务商的处理方式和资质？",
      "是否已制定数据安全事件的应急处置流程？",
      "是否已明确数据安全负责人和联系方式？",
    ],
    checkNote: note(
      "本方案为 AI 草稿，须对照《个人信息保护法》《未成年人网络保护条例》和学校实际情况审核，并请具备法律专业知识的人员把关。",
      hostingKnown ? "" : "平台不知道本校数据的存放地点，草案中的存储和出境事项均为待确认项，不能视为已落实。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnDataSecurity = defineCnFeature("cn_data_security", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份《数据安全与数据出境管理方案》。用简体中文，条理清楚。classes 按输入给出的数据类型逐项写明类别、级别、示例和措施，不得增加输入中没有的数据类型；crossBorder 写明学校须确认的出境事项；storage 写明存储措施；checklist 写六条核对清单。输入没有说明数据存放地点时，存储和出境事项一律写成待确认，不得假设数据在境内或已出境。不得引用具体法条编号；checkNote 提醒须由学校和法律专业人士审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    dataTypes: ["学生姓名、邮箱和年级", "作业、提交内容和成绩", "出勤记录", "学习伙伴对话记录", "家长或监护人的姓名和联系方式"],
    purposes: ["身份识别和班级管理", "布置、提交和批改作业", "出勤记录和家校联系", "AI 学习伙伴的个别化辅导", "家校沟通"],
    retentionDays: 365,
    hasUnder14: true,
    hostingKnown: false,
    notes: "",
  },
});
