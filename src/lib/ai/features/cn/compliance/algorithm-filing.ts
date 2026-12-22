import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 算法与生成式AI备案: the materials a school or the operator of its
 * platform needs to file an algorithm, and the safety assessment that goes
 * with it. The description of the algorithm is composed from what the
 * platform actually does. It is a draft, not legal advice.
 */

const SHAPE = record({
  title: s(),
  /** 备案材料: each material and what it must contain. */
  materials: list(record({ material: s(), points: s() })),
  /** 算法说明 */
  algorithm: s(),
  /** 安全评估要点 */
  assessment: list(),
  checkNote: s(),
});

export type AlgorithmFilingDraft = Infer<typeof SHAPE>;

export interface AlgorithmFilingInput {
  schoolName: string;
  /** The service's name, as it is filed. */
  name: string;
  /** What the school uses it for. */
  purpose: string;
  /** True when the school has switched the AI features on. */
  aiEnabled: boolean;
  /** The grades the study partner is open to. */
  tutorGrades: number[];
  notes: string;
}

function demo(p: AlgorithmFilingInput): AlgorithmFilingDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const name = asString(p.name, "本服务").trim() || "本服务";
  const purpose = asString(p.purpose, "教学管理").trim() || "教学管理";
  const notes = asString(p.notes).trim();
  const aiEnabled = p.aiEnabled === true;
  const grades = (Array.isArray(p.tutorGrades) ? p.tutorGrades : []).map((grade) => String(grade)).filter(Boolean);

  return {
    title: `${name}算法与生成式人工智能服务备案材料`,
    materials: [
      { material: "算法备案表", points: "填写服务提供者、算法名称、算法类型、用途、适用人群和上线时间。" },
      { material: "算法说明文档", points: "说明算法的运行机制、输入输出、训练数据来源（如有）和人工干预方式。" },
      { material: "安全评估报告", points: "说明内容安全、个人信息保护和未成年人保护措施，以及发现风险后的处置方式。" },
      { material: "服务提供者主体资格证明", points: "营业执照或事业单位法人证书，按要求盖章。" },
      { material: "语料来源与标注说明", points: "生成式人工智能服务须说明训练语料的来源、合法性和标注规则；使用第三方模型的，说明其备案情况。" },
      { material: "生成内容标识方案", points: "显式标识和隐式标识的实现方式，以及标识用语。" },
      { material: "投诉举报机制", points: "举报入口、处理时限和反馈方式。" },
      { material: "用户协议与隐私政策", points: "与实际处理行为一致，并说明 AI 功能的使用方式。" },
    ],
    algorithm: `${schoolName}将“${name}”用于${purpose}。${
      aiEnabled
        ? `平台在教师发布的学习空间内调用生成式模型，为学生提供提示和追问，不直接给出答案；每次调用前先运行确定性的安全检查，命中时给出固定的提示语；模型生成的内容由教师审核后才发给学生或家长；每次调用都记入审计日志。${grades.length > 0 ? `学习伙伴目前向 ${grades.join("、")} 年级开放。` : ""}`
        : "学校目前尚未启用 AI 功能，备案前请先确认是否上线以及上线范围。"
    }`,
    assessment: [
      "内容安全：生成内容是否经过安全检查，是否有违规内容的处置机制。",
      "个人信息保护：向模型发送的内容是否包含学生姓名等个人信息，是否有去标识措施。",
      "未成年人保护：是否限制使用时长，是否在教师指导下使用，是否避免直接给出答案。",
      "算法透明：是否向用户说明使用了算法推荐或生成式人工智能。",
      "人工干预：是否保留教师审核和人工纠正的环节。",
      "日志与追溯：是否记录调用日志，保存期限是否明确。",
      "应急处置：发现违规内容或安全事件时的处置流程和报告渠道。",
    ],
    checkNote: note(
      "算法备案通过国家网信部门的互联网信息服务算法备案系统办理，生成式人工智能服务按规定办理备案或登记。本材料清单为草稿，须对照《互联网信息服务算法推荐管理规定》《互联网信息服务深度合成管理规定》《生成式人工智能服务管理暂行办法》和主管部门的最新要求核对，并请具备法律专业知识的人员审核。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnAlgorithmFiling = defineCnFeature("cn_algorithm_filing", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份算法与生成式人工智能服务的备案材料清单。用简体中文，条理清楚。materials 逐项写明材料名称和要点；algorithm 用一段话说明算法的运行机制、适用人群和人工干预方式，只写输入给出的事实；assessment 写七条安全评估要点。不得引用具体法条编号；checkNote 提醒备案的办理渠道、材料为草稿，须请具备法律专业知识的人员审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    name: "BrightPath 学习平台",
    purpose: "作业布置与批改、出勤记录和家校沟通",
    aiEnabled: true,
    tutorGrades: [4, 5, 6, 7],
    notes: "",
  },
});
