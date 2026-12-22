import { DRAFT_NOTE, asNumber, asString, asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 监护人同意书: the consent form a school gives guardians for the personal
 * information of students under 14. The items are the platform's own
 * purposes, sent as facts, each with the scope of the processing and how
 * long the information is kept; the draft explains them in plain language.
 * It is a draft for a person qualified in the law to review, not legal
 * advice.
 */

const SHAPE = record({
  title: s(),
  opening: s(),
  /** 同意事项: each item, what it is for, who sees it and how long it is kept. */
  items: list(record({ item: s(), purpose: s(), scope: s(), period: s() })),
  withdrawal: s(),
  /** 单独同意事项: what a guardian agrees to separately. */
  separateConsent: list(),
  checkNote: s(),
});

export type GuardianConsentDraft = Infer<typeof SHAPE>;

export interface GuardianConsentInput {
  schoolName: string;
  /** The kinds of personal information the platform holds. */
  dataTypes: string[];
  /** What the school uses each kind for, in the same order as `dataTypes`. */
  purposes: string[];
  /** Days tutor transcripts are kept, from the school's policy. */
  retentionDays: number;
  /** True when the school has students under 14, whose information needs guardian consent. */
  hasUnder14: boolean;
  /** The school's contact for data protection questions; may be empty. */
  contact: string;
  notes: string;
}

/** Who sees each kind of information, in the platform's own words. */
const SCOPES: Record<string, string> = {
  "学生姓名、邮箱和年级": "仅用于平台内的身份识别和班级管理；仅本人所在班级的教师和学校管理人员可见，不对外提供。",
  "作业、提交内容和成绩": "仅用于布置、提交、批改作业和反馈；仅任课教师和学校管理人员可见。",
  "出勤记录": "仅用于出勤统计和家校联系；仅班主任和学校管理人员可见。",
  "学习伙伴对话记录": "仅用于该生本人的学习伙伴辅导；教师可查看对话记录以指导学习，不作为评价学生的依据。",
  "家长或监护人的姓名和联系方式": "仅用于家校沟通；仅班主任和学校管理人员可见。",
};

function demo(p: GuardianConsentInput): GuardianConsentDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const dataTypes = asStringArray(p.dataTypes);
  const purposes = asStringArray(p.purposes);
  const retentionDays = Math.max(0, Math.round(asNumber(p.retentionDays, 365)));
  const contact = asString(p.contact).trim();
  const notes = asString(p.notes).trim();
  const hasUnder14 = p.hasUnder14 === true;

  return {
    title: `${schoolName}学生个人信息处理监护人同意书`,
    opening: hasUnder14
      ? `${schoolName}使用 BrightPath 平台开展教学管理、作业反馈和 AI 学习伙伴活动。不满十四周岁学生的个人信息属于敏感个人信息，处理前须取得监护人的同意。请您逐项阅读下表，决定是否同意，并在相应位置签字。`
      : `${schoolName}使用 BrightPath 平台开展教学管理、作业反馈和 AI 学习伙伴活动。如涉及不满十四周岁的学生，处理其个人信息前将另行取得监护人的同意。请您逐项阅读下表，决定是否同意，并在相应位置签字。`,
    items: dataTypes.map((data, index) => ({
      item: data,
      purpose: purposes[index] ?? "教学管理",
      scope: SCOPES[data] ?? "仅用于该项处理目的；仅相关教师和学校管理人员可见，不对外提供。",
      period: data.includes("学习伙伴")
        ? `学习伙伴对话记录的保存期限设置为 ${retentionDays} 天；平台不会自动删除到期记录，是否按期删除须由学校向平台运营方确认后再定稿。`
        : "保存期限由学校按学籍档案管理规定确定，使用前请核对。",
    })),
    withdrawal: contact
      ? `您可以随时撤回同意：请向学校联系人（${contact}）提出，说明要撤回的事项。平台在收到撤回后停止相应的处理；撤回不影响撤回前已经进行的处理。撤回后，学生仍可使用不依赖该信息的功能。`
      : "学校尚未指定个人信息保护联系人，撤回同意的渠道无法写明。请先确定联系人后再使用本同意书。",
    separateConsent: [
      hasUnder14
        ? "处理不满十四周岁学生的个人信息：须单独勾选同意。"
        : "如涉及不满十四周岁的学生，处理其个人信息前将另行取得单独同意。",
      "保存和使用学习伙伴对话记录：须单独勾选同意。",
      "向平台以外的其他个人信息处理者提供学生个人信息：须单独勾选同意。平台目前不向第三方提供学生个人信息，如发生变化将另行告知并重新取得同意。",
      "公开披露学生个人信息：须单独勾选同意。",
    ],
    checkNote: note(
      "本同意书为 AI 草稿，须由学校依据《个人信息保护法》《儿童个人信息网络保护规定》《未成年人网络保护条例》和学校实际情况审核，并请具备法律专业知识的人员把关。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnGuardianConsent = defineCnFeature("cn_guardian_consent", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份《学生个人信息处理监护人同意书》，面向不满十四周岁学生的监护人。用简体中文，语言平实、易懂。opening 说明学校使用平台的目的和取得同意的要求；items 按输入给出的数据类型和目的逐项说明处理事项、目的、使用范围和保存期限，不得增加输入中没有的数据类型；学习伙伴对话记录的保存期限只写学校设置的数值，并说明平台不会自动删除到期记录、是否按期删除须由学校向平台运营方确认，不得写成到期自动删除；withdrawal 写明监护人如何撤回同意；separateConsent 写明需要单独同意的事项。不得引用具体法条编号；checkNote 提醒须由学校和法律专业人士审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    dataTypes: ["学生姓名、邮箱和年级", "作业、提交内容和成绩", "出勤记录", "学习伙伴对话记录", "家长或监护人的姓名和联系方式"],
    purposes: ["身份识别和班级管理", "布置、提交和批改作业", "出勤记录和家校联系", "AI 学习伙伴的个别化辅导", "家校沟通"],
    retentionDays: 365,
    hasUnder14: true,
    contact: "Dr. Sarah Chen <sarah.chen@maplegrove.edu>",
    notes: "",
  },
});
