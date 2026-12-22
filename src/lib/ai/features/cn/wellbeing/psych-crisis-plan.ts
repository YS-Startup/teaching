import { DRAFT_NOTE, asCount, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 心理危机干预预案: the plan a school keeps for a student in crisis — the
 * signs to notice, who does what and by when, where to refer, what to
 * record and what to train. It never diagnoses and never says that any
 * student has a condition. The only facts it is given are the counts of the
 * platform's own safety alerts, which are prompts raised inside a study
 * partner conversation and nothing more.
 */

const SHAPE = record({
  title: s(),
  /** 需要关注的信号 */
  signs: list(),
  /** 响应流程 */
  response: list(record({ step: s(), owner: s(), deadline: s() })),
  /** 转介渠道 */
  referral: list(),
  /** 记录与保密 */
  records: list(),
  /** 培训与演练 */
  training: list(),
  checkNote: s(),
});

export type PsychCrisisPlanDraft = Infer<typeof SHAPE>;

export interface PsychCrisisPlanAlert {
  total: number;
  high: number;
  low: number;
  /** Alerts that are not resolved yet: nobody has looked at them, or they are acknowledged and still open. */
  unresolved: number;
  byCategory: { category: string; count: number }[];
}

export interface PsychCrisisPlanInput {
  schoolName: string;
  /** Days the alert counts cover. */
  periodDays: number;
  /** Counts only: no excerpt, no student, no note. */
  alerts: PsychCrisisPlanAlert;
  notes: string;
}

/** What the platform calls an alert category, in the words a school uses. */
const CATEGORY_ZH: Record<string, string> = {
  self_harm: "自伤相关",
  distress: "情绪困扰",
  bullying: "欺凌相关",
  harmful_content: "不良内容",
  personal_information: "个人信息",
  personal_relationship: "同伴关系",
  off_task: "与学习无关的对话",
};

const SIGNS: string[] = [
  "情绪持续低落、易怒或明显波动，持续两周以上。",
  "对以往喜欢的活动失去兴趣，睡眠和食欲明显变化。",
  "突然疏远同伴、不愿上学，经常迟到或缺勤。",
  "身上出现不明原因的伤痕，或反复提及身体不适。",
  "在对话、作文或平台上表达自伤、轻生或绝望的想法。",
  "学习状态明显变化，作业和出勤突然异常——这是提醒关注的信号，不是判断依据。",
  "遭遇重大变故，如家庭变故、亲人离世、校园欺凌或严重挫折。",
];

const RESPONSE: { step: string; owner: string; deadline: string }[] = [
  { step: "发现信号后立即陪伴学生，不让其独处，移开周围可能造成伤害的物品", owner: "班主任", deadline: "立即" },
  { step: "通知心理教师或德育处，说明观察到的情况，不做诊断和评价", owner: "班主任", deadline: "30 分钟内" },
  { step: "心理教师做初步评估和情绪支持，判断是否需要联系监护人", owner: "心理教师", deadline: "2 小时内" },
  { step: "联系监护人，说明学校观察到的具体行为和已采取的措施", owner: "德育处", deadline: "当天" },
  { step: "需要专业评估时转介医疗机构或当地精神卫生中心，由监护人陪同", owner: "心理教师", deadline: "当天" },
  { step: "出现自伤行为、意识不清或其他紧急情况，立即拨打 120 并送医", owner: "值班教师", deadline: "立即" },
  { step: "向校长报告，并按学校规定向教育局报告", owner: "校长", deadline: "1 小时内" },
  { step: "安排后续跟踪和复学支持，与家长约定定期沟通", owner: "班主任", deadline: "两周内" },
];

const REFERRAL: string[] = [
  "学校心理辅导室：由专职心理教师接待，提供情绪支持，不做诊断。",
  "医疗机构：出现身体伤害或需要医学处理时，立即送就近医疗机构。",
  "当地精神卫生中心：需要专业评估和治疗时，由监护人陪同转介。",
  "紧急情况：立即拨打 120，同时通知监护人和学校值班领导。",
];

const RECORDS: string[] = [
  "记录观察到的时间、情境和具体行为，写事实，不写判断和标签。",
  "记录处理过程：谁在什么时间做了什么，与家长沟通的内容和结果。",
  "记录转介和就医情况、复学安排和后续跟踪计划。",
  "平台预警记录与干预记录分开保存；预警只是对话中触发的提示，不构成诊断。",
  "记录由专人保管，不在班级群或办公室公开讨论，不随意外传。",
  "保存期限按学校档案管理规定执行。",
];

function demo(p: PsychCrisisPlanInput): PsychCrisisPlanDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const periodDays = asCount(p.periodDays) || 30;
  const alerts = (p.alerts ?? {}) as Partial<PsychCrisisPlanAlert>;
  const total = asCount(alerts.total);
  const high = asCount(alerts.high);
  const unresolved = asCount(alerts.unresolved);
  const categories = (Array.isArray(alerts.byCategory) ? alerts.byCategory : [])
    .map((entry) => ({ category: asString(entry?.category), count: asCount(entry?.count) }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const notes = asString(p.notes).trim();

  const training = [
    "每学期组织一次全体教师培训：识别信号、沟通方法、转介流程。",
    "班主任培训：如何记录观察、如何与家长沟通、不做诊断。",
    "心理教师和校医：危机评估、陪伴技巧和转介流程。",
    total > 0
      ? `结合近 ${periodDays} 天平台记录的 ${total} 条预警开展流程演练（其中高等级 ${high} 条、尚未处理完毕 ${unresolved} 条），只讨论情境和流程，不点名、不展示对话内容。`
      : `近 ${periodDays} 天平台没有记录预警，仍按流程开展一次桌面演练。`,
    ...(categories.length > 0
      ? [`演练按预警类别分别走流程：${categories.map((entry) => `${CATEGORY_ZH[entry.category] ?? "其他类别"} ${entry.count} 条`).join("、")}。`]
      : []),
    "培训后进行演练或案例研讨，检验预案是否可行。",
  ];

  return {
    title: `${schoolName}心理危机干预预案`,
    signs: SIGNS,
    response: RESPONSE,
    referral: REFERRAL,
    records: RECORDS,
    training,
    checkNote: note(
      "本预案为 AI 草稿，不得用于诊断，也不能说明任何学生存在心理疾病；当地卫生健康和精神卫生部门的指导优先。",
      `平台预警只是学习伙伴对话中触发的提示，近 ${periodDays} 天共 ${total} 条（高等级 ${high} 条、尚未处理完毕 ${unresolved} 条），不构成诊断，也不代表学生有心理问题。`,
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnPsychCrisisPlan = defineCnFeature("cn_psych_crisis_plan", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学学校管理者起草一份心理危机干预预案。用简体中文，语言简洁、可执行。signs 列出教师需要关注的可观察信号，不做诊断，不写任何学生的姓名或情况；response 按时间顺序写七到八步，每步写明做法（step）、负责岗位（owner）和完成时限（deadline），owner 只写岗位，不写个人姓名；referral 必须写出学校心理辅导室、医疗机构和当地精神卫生中心三条转介渠道，不得为空；records 写记录内容、保密和保存要求；training 写培训和演练安排。输入中的预警数量只是平台在对话中触发的提示，不得据此推断任何学生有心理疾病，不得出现诊断名称。checkNote 说明不得用于诊断、当地卫生健康和精神卫生部门的指导优先，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    periodDays: 30,
    alerts: {
      total: 6,
      high: 1,
      low: 5,
      unresolved: 3,
      byCategory: [
        { category: "distress", count: 3 },
        { category: "off_task", count: 2 },
        { category: "self_harm", count: 1 },
      ],
    },
    notes: "学校只有一名兼职心理教师，需要明确转介渠道。",
  },
});
