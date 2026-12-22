import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 乡村教育支持: what a school or a district does to support rural schools —
 * the measures and who they reach, how the teaching visits work, which
 * kinds of resources are used and what to be careful about. Resources are
 * named by kind (国家智慧教育平台, 省级平台, 校本资源) and never by address:
 * a draft that carried a link would be wrong the moment the address changed.
 */

const SHAPE = record({
  title: s(),
  /** 措施: each measure, who it reaches and how it is carried out. */
  measures: list(record({ measure: s(), target: s(), method: s() })),
  /** 送教与调研 */
  visits: list(),
  /** 资源种类 */
  resources: list(),
  /** 注意事项 */
  cautions: list(),
  checkNote: s(),
});

export type RuralSupportDraft = Infer<typeof SHAPE>;

export interface RuralSupportInput {
  schoolName: string;
  /** The rural schools, their size, subjects, staffing and what the leader wants to support. */
  notes: string;
}

const MEASURES: { measure: string; target: string; method: string }[] = [
  {
    measure: "送教下乡：到乡村学校上示范课，并围绕教学设计开展研讨。",
    target: "乡村学校各学科教师",
    method: "每学期两到三次，提前了解学情，课后留出研讨和答疑时间。",
  },
  {
    measure: "跟岗学习：乡村学校教师到城区学校跟岗。",
    target: "乡村学校骨干教师和青年教师",
    method: "每学期安排一到两周，参与备课、上课、作业批改和教研全过程。",
  },
  {
    measure: "线上教研与资源推送：开展远程教研，推送优质课例和作业设计。",
    target: "乡村学校全体教师",
    method: "每月一次线上教研；资源按学科和单元推送，教师结合本校实际选用。",
  },
  {
    measure: "学习帮扶：针对学习困难学生开展课后辅导和同伴互助。",
    target: "学习困难学生",
    method: "由本校教师和志愿者辅导，使用平台的学习伙伴和练习资源，同时关注学生情绪。",
  },
  {
    measure: "关爱留守儿童和困境儿童：建立台账，定期谈心，联动有关部门。",
    target: "留守儿童和困境儿童",
    method: "班主任每月谈心一次、每学期家访一次；需要时与民政、妇联等部门对接。",
  },
  {
    measure: "办学条件改善：补充图书、实验器材和信息化设备。",
    target: "乡村学校",
    method: "按需求清单分批补充，设备到位后组织使用培训，避免设备闲置。",
  },
];

const VISITS: string[] = [
  "每学期至少组织一次到乡村学校的实地调研：看课堂、看作业、看校园，与教师和学生座谈。",
  "调研前明确主题和提纲，不安排表演式的展示。",
  "每次调研形成问题清单和整改建议，写明责任人和时限。",
  "回访上一次调研的问题是否解决，形成闭环。",
  "调研中不拍摄学生面部照片对外发布，学生信息不外传。",
];

const RESOURCES: string[] = [
  "国家智慧教育平台：按学科和学段选用课程资源、专题资源和教师研修资源。",
  "省级平台：选用本省的教育资源、教研活动和培训课程。",
  "校本资源：把本校教师的教学设计、作业设计和课件整理成校本资源库。",
  "纸质资源：图书、实验器材和教具，适配网络条件有限的学校。",
  "本地资源：博物馆、科技馆、农业基地等社会实践资源。",
];

const CAUTIONS: string[] = [
  "资源选用要因地制宜，不照搬城区学校的做法，不增加乡村教师的负担。",
  "线上教研要考虑网络和设备条件，必要时提供录播和回放。",
  "帮扶不替代本校教师的专业判断，不把乡村学校办成城区学校的复制品。",
  "不公开学生个人信息和家庭情况，关爱工作注意保护隐私。",
  "不把帮扶变成考核和排名，不给学校和教师贴标签。",
];

function demo(p: RuralSupportInput): RuralSupportDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const notes = asString(p.notes).trim();

  return {
    title: `${schoolName}乡村教育支持方案`,
    measures: MEASURES,
    visits: VISITS,
    resources: RESOURCES,
    cautions: CAUTIONS,
    checkNote: note(
      "请结合乡村学校的规模、学科、师资和网络条件调整措施；资源的名称和开通情况以平台实际为准。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnRuralSupport = defineCnFeature("cn_rural_support", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学学校管理者起草一份乡村教育支持方案，情况由输入给出。用简体中文，语言简洁、可执行。measures 写四到六条支持措施，每条写明做法（measure）、对象（target）和实施方式（method）；visits 写送教和实地调研的要求；resources 只写资源种类，如国家智慧教育平台、省级平台、校本资源、纸质资源和本地资源，不得写出网址或链接；cautions 写需要注意的事项，包括不照搬城区做法、不增加乡村教师负担、不公开学生个人信息。不得引用政策文件的条文编号，不得编造数据；checkNote 提醒结合乡村学校实际调整，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    notes: "对口支持两所乡村小学，每所六个班，教师平均年龄偏大，信息技术设备较旧，留守儿童较多。",
  },
});
