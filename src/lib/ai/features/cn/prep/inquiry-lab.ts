import { defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { prepFacts, prepNote, type TopicLab } from "./topics";

/**
 * 实验探究设计: an inquiry a class can run. For the topics taught in a
 * laboratory the offline answer gives a real experiment; for the others it
 * designs an inquiry through observation, measurement, survey or sources.
 * Either way the safety notes are never empty and the check note says to
 * check them against the school's own laboratory rules first.
 */

const SHAPE = record({
  question: s(),
  hypothesis: s(),
  materials: list(),
  steps: list(),
  /** What to record, and where. */
  recordTable: list(record({ item: s(), observation: s() })),
  safety: list(),
  errorAnalysis: s(),
  extension: s(),
  checkNote: s(),
});

export type InquiryLabDraft = Infer<typeof SHAPE>;

export interface InquiryLabInput {
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  competencies: string[];
  notes: string;
}

/** An inquiry for a topic that is not taught in a laboratory. */
function generalLab(topic: string): TopicLab {
  return {
    question: `围绕“${topic}”，你能提出一个可以通过观察、测量、调查或查资料来回答的问题吗？`,
    hypothesis: `预期通过观察、测量、调查或查资料，可以找到与“${topic}”有关的可靠解释，并能说出依据。`,
    materials: ["记录本和笔", "与主题有关的图书、报刊或网页资料（由教师筛选）", "需要时使用的测量工具", "用于展示的纸张或卡片"],
    steps: [
      `把“${topic}”拆成几个小问题，确定要查什么、怎么查`,
      "按确定的方法观察、测量、调查或查找资料，记录出处和关键信息",
      "对不同来源或不同小组的结果进行比较，标出有疑问的地方",
      "整理成结论，向同伴展示并听取意见",
    ],
    recordTable: [
      { item: "要回答的问题", observation: "（写下问题）" },
      { item: "查到的资料或观察到的现象", observation: "（记录出处和要点）" },
      { item: "不同来源的说法", observation: "（记录是否一致）" },
      { item: "我的结论", observation: "（记录结论和依据）" },
    ],
    safety: [
      "使用网络资料时由教师或家长陪同，不点击不明链接，不透露个人信息",
      "如需外出观察或访谈，要先征得教师和家长同意，不去危险或陌生的地方",
      "使用测量工具时按教师的要求操作，不把器材当作玩具",
      "资料中的观点要注明出处，不把别人的话直接当成自己的结论",
    ],
    errorAnalysis: "只凭一个来源或一次观察就下结论，容易以偏概全；要注意资料的时间和作者，必要时多查一次。",
    extension: `把问题延伸到“${topic}”在生活中的应用，再查一次资料或做一次观察。`,
  };
}

function demo(p: InquiryLabInput): InquiryLabDraft {
  const facts = prepFacts(p);
  const isExperiment = Boolean(facts.entry?.lab);
  const lab = facts.entry?.lab ?? generalLab(facts.topic);

  return {
    ...lab,
    checkNote: note(
      isExperiment
        ? "安全提示必须逐条对照学校实验室规则核对后再做任何操作；实验涉及的器材、步骤和科学原理请对照教材核对。"
        : "本主题不是实验类内容，草案按资料探究设计；如果改为实验，安全提示必须逐条对照学校实验室规则核对后再做任何操作。",
      prepNote(facts, ""),
    ),
  };
}

export const cnInquiryLab = defineCnFeature("cn_inquiry_lab", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份实验探究设计，主题由输入给出。用简体中文。question 写一个可以探究的问题，hypothesis 写实验前的假设，materials 写所需器材，steps 按顺序写实验步骤，recordTable 写记录表：item 写记录的项目，observation 写在哪里记录观察结果。safety 必须写两到四条安全提示，不能为空，并提醒对照学校实验室规则；errorAnalysis 写误差来源和怎样减小误差，extension 写进一步探究的方向。涉及的科学原理只写教材中通常会讲的内容，不要写成定论；不得引用或编造课标原文和条目编号；不得写任何学生的姓名；checkNote 提醒教师先核对安全提示和学校实验室规则，再核对器材、步骤和科学原理，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "串联电路",
    subject: "Science",
    subjectZh: "科学",
    gradeLevel: 8,
    stage: "初中",
    competencies: ["科学观念", "科学思维", "科学探究", "科学态度与责任"],
    notes: "实验室只有 6 个电流表，需要分组轮流使用。",
  },
});
