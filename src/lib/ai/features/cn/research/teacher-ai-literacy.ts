import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { joinLines, recordLines } from "./notes";

/**
 * 教师AI素养自评: a teacher's self-assessment of their digital and AI
 * literacy, against the five dimensions of the 2022 teacher digital literacy
 * standard. The notes are how the teacher uses digital and AI tools now;
 * `current` says only what the notes say, and a dimension the notes are
 * silent on is marked as such rather than filled in. The resources are kinds
 * of resources, never a link.
 */

const SHAPE = record({
  title: s(),
  /** 五个维度: where the teacher is now, and what to do about it. */
  dimensions: list(record({ dimension: s(), current: s(), advice: s() })),
  /** 提升路径 */
  path: list(),
  /** 资源种类 */
  resources: list(),
  checkNote: s(),
});

export type TeacherAiLiteracyDraft = Infer<typeof SHAPE>;

export interface TeacherAiLiteracyInput {
  /** 任教学科或工作场景。 */
  topic: string;
  /** 本人目前使用数字工具和人工智能工具的情况。 */
  notes: string;
}

interface Dimension {
  dimension: string;
  keys: RegExp;
  advice: string;
}

const DIMENSIONS: Dimension[] = [
  {
    dimension: "数字化意识",
    keys: /意识|态度|愿意|接受|顾虑|担心|认同|主动|习惯|看法/,
    advice: "可从一次小范围的尝试开始，记录使用前后自己看法的变化。",
  },
  {
    dimension: "数字技术知识与技能",
    keys: /技能|操作|软件|工具|平台|课件|白板|办公|表格|演示|检索|搜索|功能|剪辑|数据/,
    advice: "可选定一两个常用工具，先把基本功能练熟，再逐步扩展。",
  },
  {
    dimension: "数字化应用",
    keys: /应用|使用|备课|作业|批改|课堂|教学设计|出题|反馈|AI|人工智能|生成|辅助/,
    advice: "可把人工智能起草的内容当作初稿，坚持先审阅、再使用，保留自己的判断。",
  },
  {
    dimension: "数字社会责任",
    keys: /责任|隐私|个人信息|学生信息|姓名|标注|版权|伦理|安全|保密|合规|保护|外传/,
    advice: "使用工具前先确认学生信息不外传，人工智能生成的内容按学校要求标注。",
  },
  {
    dimension: "专业发展",
    keys: /发展|培训|学习|教研|研修|成长|规划|课程|提升|交流|共同体/,
    advice: "可结合教研组活动定期交流使用心得，把经验整理成可分享的做法。",
  },
];

/** Which dimension a line belongs to when it fits more than one. */
const PRIORITY = [0, 3, 4, 2, 1];

/** What a teacher of this subject or in this kind of work usually tries first. */
const SCENES: { match: RegExp; label: string; advice: string }[] = [
  {
    match: /语文|作文|写作|习作|阅读|古诗/,
    label: "语文教学",
    advice: "语文教学中可让人工智能先起草批改意见或写作提示，教师逐篇审阅后再反馈给学生。",
  },
  {
    match: /数学|计算|解题|几何|函数/,
    label: "数学教学",
    advice: "数学教学中可让人工智能生成同类练习或解题思路草稿，教师核对答案和步骤后再使用。",
  },
  {
    match: /英语|听说|词汇|语法/,
    label: "英语教学",
    advice: "英语教学中可让人工智能生成情境对话或听力文本草稿，教师核对语言和难度后再使用。",
  },
  {
    match: /科学|物理|化学|生物|实验/,
    label: "科学教学",
    advice: "科学教学中可让人工智能生成实验记录表或问题链草稿，教师核对科学表述后再使用。",
  },
  {
    match: /历史|地理|道法|道德与法治|政治/,
    label: "人文社科教学",
    advice: "人文社科教学中可让人工智能起草资料梳理框架，事实和表述须由教师逐条核实。",
  },
  {
    match: /信息科技|编程|计算机/,
    label: "信息科技教学",
    advice: "信息科技教学中可把人工智能作为演示对象，和学生一起讨论它的原理与局限。",
  },
  {
    match: /艺术|音乐|美术|体育/,
    label: "艺体教学",
    advice: "艺体教学中可让人工智能协助整理素材或活动方案，示范和动作要领仍由教师把关。",
  },
  {
    match: /班主任|班级|家校|家长/,
    label: "班主任工作",
    advice: "班主任工作中可让人工智能起草通知或谈话提纲，涉及学生信息的内容不要输入工具。",
  },
  {
    match: /备课|命题|出题|组卷|阅卷/,
    label: "备课与命题",
    advice: "备课与命题中可让人工智能起草初稿，答案、难度和区分度须由教师逐题核对。",
  },
  {
    match: /课题|教研|论文/,
    label: "教研写作",
    advice: "教研写作中可让人工智能帮助梳理结构和表达，观点、数据和引用须由教师本人负责。",
  },
];

const RESOURCES = [
  "培训课程：学校或教研部门组织的数字化与人工智能专题培训。",
  "教研活动：教研组或备课组内的公开课、案例分享和集体研讨。",
  "平台手册：所用教学平台和工具自带的操作说明与常见问题。",
  "校本研修：学校安排的同伴互助、师徒结对和专题工作坊。",
  "自主学习：教育技术类书籍、期刊和线上学习资源。",
];

function demo(payload: TeacherAiLiteracyInput): TeacherAiLiteracyDraft {
  const p = (payload ?? {}) as TeacherAiLiteracyInput;
  const topic = asString(p.topic, "本次自评").trim() || "本次自评";
  const record = recordLines(asString(p.notes));

  const buckets: string[][] = DIMENSIONS.map(() => []);
  const unmatched: string[] = [];
  for (const line of record) {
    const index = PRIORITY.find((position) => DIMENSIONS[position].keys.test(line));
    if (index === undefined) unmatched.push(line);
    else buckets[index].push(line);
  }

  const scene = SCENES.find((entry) => entry.match.test(topic));
  const dimensions = DIMENSIONS.map((entry, index) => ({
    dimension: entry.dimension,
    current: buckets[index].length > 0 ? joinLines(buckets[index]) : "备注中未提及",
    advice:
      scene && entry.dimension === "数字化应用" ? `${entry.advice}${scene.advice}` : entry.advice,
  }));

  const silent = DIMENSIONS.filter((_, index) => buckets[index].length === 0).map((entry) => entry.dimension);

  return {
    title: `教师AI素养自评：${topic}`,
    dimensions,
    path: [
      note(
        "第一步：结合本次自评，确定本学期重点提升的一个维度",
        silent.length > 0 ? `（备注中未涉及的${silent.slice(0, 2).join("、")}可优先考虑）` : "",
        "。",
      ),
      "第二步：围绕该维度完成一次小规模的尝试，记录使用过程和遇到的问题。",
      "第三步：在教研活动中交流尝试的结果，听取同事意见后调整做法。",
      "第四步：把有效的做法固定下来，形成可复用的流程，并定期复盘。",
    ],
    resources: RESOURCES,
    checkNote: note(
      "维度名称依据《教师数字素养》标准（2022 年）列出，请对照标准原文核对名称和表述。",
      "“现状”一栏只写备注中写到的内容，备注未涉及的维度已注明，请补充后再用。",
      record.length > 0 ? "离线提供方只能按关键词把备注归入各维度，无法理解内容，请逐条核对归类。" : "备注为空，各维度均注明未提及。",
      unmatched.length > 0 ? `备注中有 ${unmatched.length} 条内容未能归入任何维度，请自行补充。` : "",
      scene ? `“数字化应用”的建议已按“${scene.label}”的常见做法补充，请结合本校实际取舍。` : "离线提供方没有该学科或工作场景的常见做法，建议为通用写法。",
      "资源一栏只写资源种类，不写具体网址和链接。",
      DRAFT_NOTE,
    ),
  };
}

export const cnTeacherAiLiteracy = defineCnFeature("cn_teacher_ai_literacy", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份教师人工智能素养自评，输入是任教学科或工作场景，以及本人目前使用数字工具和人工智能工具的情况。用简体中文，语言平实。dimensions 按数字化意识、数字技术知识与技能、数字化应用、数字社会责任、专业发展五个维度写现状和建议，current 只能写输入中写到的内容，输入中没有提到的维度写“备注中未提及”，不得替教师编造现状；path 写分步的提升路径；resources 只写资源种类（如培训课程、教研活动、平台手册、校本研修、自主学习），不得写网址和链接。不得引用标准的条目编号和原文。checkNote 提醒对照标准原文核对维度名称，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "小学语文教学",
    notes: [
      "平时用平台布置和批改作业，作文批改会先让 AI 起草意见，再逐篇修改。",
      "会做课件和简单的表格统计，但视频剪辑和数据分析工具不熟。",
      "担心 AI 生成的评价不够准确，给学生的反馈会先自己核对一遍。",
      "在使用工具时不输入学生姓名和家庭情况，AI 生成的内容会标注。",
      "参加过学校组织的一次数字化培训，还没有形成固定的研修计划。",
      "想学习如何用 AI 辅助备课和命题，但不知道从哪里入手。",
    ].join("\n"),
  },
});
