import { DRAFT_NOTE, asCount, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 防沉迷与青少年模式: the measures that keep students from spending too
 * long in the study partner, what the platform already does for each, and
 * what the school still has to decide. The session limit and the grades
 * open to the study partner are the school's own settings. It is a draft,
 * not legal advice.
 */

const SHAPE = record({
  title: s(),
  /** 措施: each measure, its basis and what is actually done. */
  measures: list(record({ measure: s(), basis: s(), execution: s() })),
  /** 时间安排 */
  schedule: list(),
  /** 家长控制 */
  parentControls: list(),
  /** 提示语 */
  messages: list(),
  checkNote: s(),
});

export type AntiAddictionDraft = Infer<typeof SHAPE>;

export interface AntiAddictionInput {
  schoolName: string;
  /** The school's default minutes for one study-partner session; each space carries its own limit. */
  sessionLimitMinutes: number;
  /** The grades the study partner is open to. */
  tutorGrades: number[];
  /** True when the school has switched the AI features on. */
  aiEnabled: boolean;
  notes: string;
}

function demo(p: AntiAddictionInput): AntiAddictionDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const notes = asString(p.notes).trim();
  const limit = Math.max(1, asCount(p.sessionLimitMinutes) || 20);
  const grades = (Array.isArray(p.tutorGrades) ? p.tutorGrades : []).map((grade) => String(grade)).filter(Boolean);
  const aiEnabled = p.aiEnabled === true;
  const gradesText = grades.length > 0 ? `${grades.join("、")} 年级` : "尚未设置的年级";

  return {
    title: `${schoolName}防沉迷与青少年模式方案`,
    measures: [
      {
        measure: "单次使用时长限制",
        basis: "《未成年人网络保护条例》",
        execution: `学校设置的默认单次时长为 ${limit} 分钟；每个学习空间另有自己的时长上限，由教师在 5 至 60 分钟之间设置，教师还可以在会话进行中延长时间。平台按学习空间的设置计时，达到上限后学习伙伴不再回答。`,
      },
      {
        measure: "使用时段限制",
        basis: "《未成年人网络保护条例》",
        execution: "平台目前不限制使用时段，须由学校确定开放时段，并在校内管理中落实。",
      },
      {
        measure: "夜间不使用",
        basis: "《未成年人网络保护条例》",
        execution: "平台目前不限制夜间使用，须由学校在作息安排和校内管理中落实。",
      },
      {
        measure: "内容安全检查",
        basis: "《生成式人工智能服务管理暂行办法》",
        execution: "每次调用模型前先运行确定性的安全检查，命中时给出固定的提示语并记录。",
      },
      {
        measure: "在教师指导下使用",
        basis: "《中小学生生成式人工智能使用指南（2025年版）》",
        execution: aiEnabled
          ? `学习伙伴只在教师发布的学习空间内开放，目前向${gradesText}开放；小学阶段学生不应独立使用开放式内容生成功能。`
          : "学校目前未启用 AI 功能，启用后学习伙伴只在教师发布的学习空间内开放。",
      },
      {
        measure: "不推送无关内容，不设排行榜",
        basis: "《未成年人网络保护条例》",
        execution: "平台不向学生推送与学习无关的内容，也不按使用时长给学生排名。",
      },
      {
        measure: "家长知情与控制",
        basis: "《未成年人网络保护条例》",
        execution: "监护人可以查看使用情况并撤回同意；平台是否支持家长自行设置停用时间，须向平台运营方确认。",
      },
      {
        measure: "年龄与身份核验",
        basis: "《未成年人网络保护条例》",
        execution: "平台按学校导入的学生名单开通账号，年龄以学校记录为准，须由学校核实。",
      },
    ],
    schedule: [
      `学校默认的单次时长为 ${limit} 分钟；各学习空间按教师设置的上限执行，确需延长的，由教师在学习空间设置中调整或在学习进行中延长。`,
      "建议学习伙伴只在上课日的白天开放，具体时段由学校确定。",
      "建议晚间不开放学习伙伴，保证学生的睡眠时间。",
      "课间和午休是否开放，由学校决定。",
    ],
    parentControls: [
      "监护人可以查看孩子使用学习伙伴的时长和次数。",
      "监护人可以随时撤回同意，撤回后孩子不再使用学习伙伴。",
      "监护人可以向学校提出限制使用时段或暂停使用的申请，由学校在学习空间中处理。",
      "平台是否支持家长自行设置停用时间，须向平台运营方确认。",
    ],
    messages: [
      "本次学习伙伴的时间已到，先休息一下，明天再来。",
      "这个学习空间现在没有开放，请先看老师发布的学习任务。",
      "我是 AI 学习伙伴，我可以给你提示，但不会直接给答案。",
      "你输入的内容里可能有个人信息，请不要填写姓名、住址或联系方式。",
      "如果遇到让你不舒服的内容，请告诉老师或家长。",
    ],
    checkNote: note(
      "本方案为 AI 草稿，须对照《未成年人网络保护条例》《中小学生生成式人工智能使用指南（2025年版）》和学校实际情况审核，并请具备法律专业知识的人员把关；平台实际具备的功能须向平台运营方确认。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnAntiAddiction = defineCnFeature("cn_anti_addiction", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份《防沉迷与青少年模式方案》。用简体中文，条理清楚。measures 逐项写明措施、依据和落实情况，平台目前不具备的功能要如实写明须由学校落实；单次使用时长只能写成学校的默认值，并说明每个学习空间另有教师设置的上限，不得写成平台统一封顶；schedule 写四条时间安排；parentControls 写四条家长可以做的事；messages 写五条给学生看的提示语。不得引用具体法条编号；checkNote 提醒须由学校和法律专业人士审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    sessionLimitMinutes: 20,
    tutorGrades: [4, 5, 6, 7],
    aiEnabled: true,
    notes: "",
  },
});
