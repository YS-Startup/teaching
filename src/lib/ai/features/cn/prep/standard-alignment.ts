import { DRAFT_NOTE, asString, asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 课标对齐: what the 2022 curriculum standards ask of a topic. The core
 * competencies are worked out by rule from the subject and stage and sent
 * with the request, so the draft is about the right subject; the model
 * explains how the topic can show them. It quotes no standard text: the
 * teacher checks the wording against the standard itself.
 */

const SHAPE = record({
  topic: s(),
  /** 核心素养条目: each competency and how this topic can show it. */
  competencies: list(record({ name: s(), how: s() })),
  /** 学业要求 */
  requirements: list(),
  /** 教学提示 */
  teachingTips: list(),
  /** 跨学科联系 */
  crossSubject: list(),
  checkNote: s(),
});

export type StandardAlignmentDraft = Infer<typeof SHAPE>;

export interface StandardAlignmentInput {
  topic: string;
  /** The class's subject as the school stores it. */
  subject: string;
  /** The subject's name in Chinese, worked out by rule. */
  subjectZh: string;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  gradeLevel: number;
  /** The subject's core competencies, worked out by rule. Empty when the subject is not in the table. */
  competencies: string[];
  notes: string;
}

/** Which other subjects a topic in this subject most often connects to. */
const CROSS_SUBJECT: Record<string, string[]> = {
  语文: ["与历史、道德与法治、艺术结合：同一主题的阅读、表达与文化理解。", "与信息科技结合：检索、辨别和整理资料。"],
  数学: ["与科学结合：用数量关系描述观察到的现象。", "与信息科技结合：用表格或图表整理数据。", "与劳动教育结合：在真实任务中测量、估算和核算。"],
  英语: ["与语文结合：比较中英文表达方式的异同。", "与道德与法治结合：理解不同文化背景下的交往方式。"],
  科学: ["与数学结合：测量、记录和分析数据。", "与劳动教育结合：把科学原理用在日常劳动中。", "与道德与法治结合：讨论技术与环境、他人生活的关系。"],
  物理: ["与数学结合：用图像和公式表达规律。", "与劳动教育结合：认识日常工具和设备中的原理。"],
  化学: ["与生物学结合：物质变化与生命活动。", "与劳动教育结合：材料、清洁与安全使用。"],
  生物学: ["与化学结合：物质与能量的变化。", "与道德与法治结合：健康生活与生态责任。"],
  历史: ["与语文结合：阅读史料和叙述历史。", "与地理结合：把事件放回具体的时空。", "与道德与法治结合：从历史中理解责任与规则。"],
  地理: ["与历史结合：人地关系的变化。", "与科学结合：自然现象的成因。"],
  道德与法治: ["与历史结合：用事实理解规则的形成。", "与语文结合：讨论、辩论与表达观点。"],
  信息科技: ["与数学结合：算法与逻辑。", "与道德与法治结合：信息社会责任。"],
  艺术: ["与语文结合：文学与图像的互相表达。", "与历史结合：作品的时代背景。"],
  体育与健康: ["与生物学结合：身体如何工作。", "与道德与法治结合：规则、团队与公平。"],
  劳动: ["与科学结合：工具和材料的原理。", "与道德与法治结合：劳动中的责任与尊重。"],
};

function demo(p: StandardAlignmentInput): StandardAlignmentDraft {
  const topic = asString(p.topic, "本课主题").trim() || "本课主题";
  const subjectZh = asString(p.subjectZh, "本学科").trim() || "本学科";
  const stage = asString(p.stage, "小学").trim() || "小学";
  const given = asStringArray(p.competencies);
  // The offline provider cannot judge which competencies fit best: it takes the first few.
  const competencies = given.slice(0, 5);
  const notes = asString(p.notes).trim();

  return {
    topic,
    competencies: competencies.map((name) => ({
      name,
      how: `在“${topic}”的学习中，安排一次需要学生自己观察、表达和解释的任务，让“${name}”有看得见的表现。`,
    })),
    requirements:
      stage === "小学"
        ? [
            `能说出“${topic}”是什么，并用自己的话解释。`,
            `能在熟悉的情境中运用“${topic}”，并说明为什么这样做。`,
            `能对“${topic}”相关的说法提出一个自己的问题。`,
          ]
        : [
            `能准确表述“${topic}”的含义和适用范围。`,
            `能在新的情境中迁移运用“${topic}”，并说明依据。`,
            `能对“${topic}”相关的结论进行判断、质疑或改进。`,
          ],
    teachingTips: [
      `从学生熟悉的生活情境引入“${topic}”，先让学生说出已有的经验。`,
      "安排同桌或小组合作，留出表达、倾听和追问的时间。",
      "用当堂练习或口头反馈检查目标是否达成，再决定下一步。",
    ],
    crossSubject: CROSS_SUBJECT[subjectZh] ?? [
      "与信息科技结合：检索、辨别和整理资料。",
      "与劳动教育结合：把所学用在真实任务中。",
    ],
    checkNote: note(
      `请对照《义务教育课程标准（2022年版）》${subjectZh}课程标准原文核对：核心素养、学业要求和教学提示的表述以课标为准。`,
      competencies.length === 0 ? "本工具没有收录该学科的核心素养，草案中的要求是通用写法，请以课标为准。" : "",
      given.length > competencies.length ? "离线提供方无法判断哪些核心素养最相关，只取了列表中的前几条；请结合本课实际增删。" : "",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnStandardAlignment = defineCnFeature("cn_standard_alignment", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份“课标对齐”说明，主题和学科由输入给出。用简体中文。competencies 列出输入给出的核心素养，每一条说明这个主题怎样让该素养有看得见的表现，不要增加输入中没有的素养名称。requirements 写三到四条学生学完这个主题应能达到的学业要求，teachingTips 写三条教学提示，crossSubject 写两到三条跨学科联系。不得引用或编造课标原文和条目编号；checkNote 提醒教师对照课标原文核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "异分母分数加减法",
    subject: "Math",
    subjectZh: "数学",
    stage: "小学",
    gradeLevel: 5,
    competencies: ["数感", "量感", "符号意识", "运算能力", "几何直观", "空间观念", "推理意识", "数据意识", "模型意识", "应用意识", "创新意识"],
    notes: "学生在通分时容易直接把分子相加。",
  },
});
