import { DRAFT_NOTE, asNumber, asString, asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 个人信息保护告知书: the notice a school gives families about the personal
 * information it processes, drafted from what the platform actually holds.
 * The list of data types and purposes is the platform's own, sent as facts;
 * the draft explains them in plain language. It is a draft for a person
 * qualified to review, not legal advice.
 */

const SHAPE = record({
  title: s(),
  opening: s(),
  /** 处理目的: each purpose, the data it needs, and why it is necessary. */
  purposes: list(record({ purpose: s(), data: s(), necessity: s() })),
  retention: s(),
  /** 权利行使方式 */
  rights: list(),
  /** 监护人同意事项 */
  guardianConsent: list(),
  contact: s(),
  checkNote: s(),
});

export type PrivacyNoticeDraft = Infer<typeof SHAPE>;

export interface PrivacyNoticeInput {
  schoolName: string;
  /** The kinds of personal information the platform holds. */
  dataTypes: string[];
  /** What the school uses each kind for, in the same order as `dataTypes`. */
  purposes: string[];
  /** Days tutor transcripts are kept, from the school's policy. */
  retentionDays: number;
  /** The school's contact for data protection questions; may be empty. */
  contact: string;
  /** True when the school has students under 14, whose information needs guardian consent. */
  hasUnder14: boolean;
  notes: string;
}

function demo(p: PrivacyNoticeInput): PrivacyNoticeDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const dataTypes = asStringArray(p.dataTypes);
  const purposes = asStringArray(p.purposes);
  const retentionDays = Math.max(0, Math.round(asNumber(p.retentionDays, 365)));
  const contact = asString(p.contact).trim();
  const notes = asString(p.notes).trim();

  return {
    title: `${schoolName}学生个人信息保护告知书`,
    opening: `${schoolName}使用 BrightPath 平台开展教学管理、作业反馈和 AI 学习伙伴活动。为保障学生和家庭的知情权，现将平台处理学生个人信息的目的、范围和方式告知如下。`,
    purposes: dataTypes.map((data, index) => ({
      purpose: purposes[index] ?? "教学管理",
      data,
      necessity: `仅收集实现“${purposes[index] ?? "教学管理"}”所必需的信息，不收集与该目的无关的信息。`,
    })),
    retention: `学习伙伴对话记录的保存期限设置为 ${retentionDays} 天；平台不会自动删除到期记录，是否按期删除须由学校向平台运营方确认后再定稿；其他教学记录按学校规定的学籍档案期限保存。`,
    rights: [
      "查阅、复制：可以向学校申请查看和复制学生的个人信息。",
      "更正：发现信息有误的，可以申请更正。",
      "删除：平台不再需要该信息，或您撤回同意的，可以申请删除。",
      "撤回同意：可以随时撤回对 AI 学习伙伴的同意，撤回不影响此前已经进行的处理。",
      "投诉：认为处理行为侵害权益的，可以向学校或上级主管部门反映。",
    ],
    guardianConsent: p.hasUnder14
      ? [
          "不满十四周岁学生的个人信息属于敏感个人信息，处理前须取得监护人的单独同意。",
          "同意的范围限于本告知书列明的目的和方式；超出范围的处理将另行告知并重新取得同意。",
          "监护人有权随时撤回同意，平台在收到撤回后停止相应的处理。",
        ]
      : ["如涉及不满十四周岁的学生，处理其个人信息前将另行取得监护人的单独同意。"],
    contact: contact ? `如对个人信息处理有疑问，请联系：${contact}。` : "学校尚未指定个人信息保护负责人，请先确定联系人后再使用本告知书。",
    checkNote: note(
      "本告知书为 AI 草稿，须由学校依据《个人信息保护法》《未成年人网络保护条例》和学校实际情况审核，必要时请法律专业人士把关。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnPrivacyNotice = defineCnFeature("cn_privacy_notice", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份面向学生和监护人的《学生个人信息保护告知书》。用简体中文，语言平实、易懂。opening 说明学校使用平台的目的；purposes 按输入给出的数据类型和目的逐项说明必要性和使用范围，不得增加输入中没有的数据类型；retention 只写明学校设置的保存期限，并说明平台不会自动删除到期记录、是否按期删除须由学校向平台运营方确认，不得写成平台到期自动删除；rights 写明查阅、复制、更正、删除、撤回同意和投诉的权利及行使方式；guardianConsent 写明不满十四周岁学生信息的单独同意要求；contact 写明联系方式。不得引用具体法条编号；checkNote 提醒须由学校和法律专业人士审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    dataTypes: ["学生姓名、邮箱和年级", "作业、提交内容和成绩", "出勤记录", "学习伙伴对话记录", "家长或监护人的姓名和联系方式"],
    purposes: ["身份识别和班级管理", "布置、提交和批改作业", "出勤记录和家校联系", "AI 学习伙伴的个别化辅导", "家校沟通"],
    retentionDays: 365,
    contact: "Dr. Sarah Chen <sarah.chen@maplegrove.edu>",
    hasUnder14: true,
    notes: "",
  },
});
