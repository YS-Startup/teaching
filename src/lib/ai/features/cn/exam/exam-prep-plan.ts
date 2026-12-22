import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 中高考备考计划: the plan a subject teacher draws up for the last stretch
 * before the entrance exam. The topic names the subject and the exam; the
 * bank holds the points each subject's 中考 and 高考 cover, and a subject or
 * an exam it does not hold is answered in general terms, with the check note
 * saying so. Looking after the students is part of the plan, not an extra.
 */

const SHAPE = record({
  title: s(),
  /** 复习阶段: one row per round: its name, when it runs, its goal, its tasks and how it is checked. */
  stages: list(record({ stage: s(), period: s(), goal: s(), tasks: list(), check: s() })),
  /** 考点 */
  points: list(),
  /** 复习策略 */
  strategies: list(),
  /** 身心状态 */
  wellbeing: list(),
  checkNote: s(),
});

export type ExamPrepPlanDraft = Infer<typeof SHAPE>;

export interface ExamPrepPlanInput {
  /** The subject and the exam, in the teacher's words: 数学中考, 高考英语 … */
  topic: string;
  /** The class's subject as the school stores it. */
  subject: string;
  /** The subject's name in Chinese, worked out by rule. */
  subjectZh: string;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  gradeLevel: number;
  /** The subject's core competencies, worked out by rule. */
  competencies: string[];
  notes: string;
}

interface PrepBank {
  points: string[];
  strategies: string[];
}

const GENERAL_BANK: PrepBank = {
  points: ["教材各章节的基础知识", "基本概念和基本规律", "基本方法和技能", "综合应用", "查漏补缺"],
  strategies: ["把复习任务拆成每周可以完成的小目标。", "每学完一章就做一次小结和自测。", "错题当天订正，一周后重做一遍。", "遇到不懂的问题及时向老师或同学请教。"],
};

const BANKS: Record<string, { 初中: PrepBank; 高中: PrepBank }> = {
  语文: {
    初中: {
      points: ["字音字形和词语运用", "病句和语段衔接", "古诗文默写和文言文阅读", "现代文阅读", "作文"],
      strategies: ["古诗文默写落实到每天的定量背诵和默写。", "现代文阅读按题型归纳答题思路，练习时先读题干再读文章。", "作文提前准备素材，每周限时写一篇并修改。", "书写和卷面从平时练习抓起。"],
    },
    高中: {
      points: ["语言文字运用", "文言文阅读和古代诗歌鉴赏", "现代文阅读", "名篇名句默写", "作文"],
      strategies: ["语言文字运用题在平时积累中训练语感。", "文言文和古代诗歌按题材整理常见实词、虚词和意象。", "现代文阅读按文体归纳答题角度。", "作文每周限时训练，写后对照评分标准自评。"],
    },
  },
  数学: {
    初中: {
      points: ["数与式", "方程与不等式", "函数", "三角形与四边形", "圆", "统计与概率"],
      strategies: ["重视运算的准确性和步骤书写，平时不用计算器代替手算。", "几何题先画图再推理，证明过程按规范书写。", "函数题把图象和性质联系起来，归纳常见题型。", "错题按知识点归类，每周重做一遍。"],
    },
    高中: {
      points: ["函数与导数", "三角函数与解三角形", "数列", "立体几何", "解析几何", "概率与统计"],
      strategies: ["把定义、公式和定理的适用条件弄清楚，再做综合题。", "立体几何先建立空间关系，再选择向量或几何方法。", "解析几何注意运算量，练习时总结简化运算的技巧。", "错题按方法归类，定期限时重做。"],
    },
  },
  英语: {
    初中: {
      points: ["听力", "词汇和语法", "完形填空", "阅读理解", "书面表达"],
      strategies: ["每天保持一定量的听力训练。", "词汇结合语境和句子记忆，不孤立背单词表。", "阅读理解限时训练，练习后积累生词和长难句。", "书面表达整理常用句型和连接词，限时成文。"],
    },
    高中: {
      points: ["听力", "阅读理解", "完形填空", "语法填空", "书面表达"],
      strategies: ["听力每天训练，注意捕捉关键信息。", "阅读理解按题型归纳解题方法，限时完成。", "完形填空和语法填空在语境中积累词汇和语法。", "书面表达多写多改，整理自己的句型库。"],
    },
  },
  物理: {
    初中: {
      points: ["力学", "电学", "光学", "热学", "实验探究"],
      strategies: ["重视基本概念和规律的理解，先想清楚再列式。", "计算题写出公式、代入和单位，按规范作答。", "实验题回顾教材中的实验方法和注意事项。", "错题按知识点归类，定期重做。"],
    },
    高中: {
      points: ["力学", "电磁学", "热学", "光学和近代物理", "实验"],
      strategies: ["建立物理模型，画图分析受力或过程。", "电磁学部分重视基本规律和综合应用。", "实验题注意原理、步骤和误差分析。", "计算题书写规范，单位统一。"],
    },
  },
  化学: {
    初中: {
      points: ["物质的构成和变化", "身边的化学物质", "物质的化学变化", "化学实验", "化学计算"],
      strategies: ["化学用语（化学式、方程式）做到规范书写。", "常见物质的性质按类别整理，列表对比记忆。", "实验题注意操作要点和现象描述。", "化学计算先写方程式，再代入计算。"],
    },
    高中: {
      points: ["元素及其化合物", "化学反应原理", "有机化学", "物质结构与性质", "化学实验"],
      strategies: ["元素化合物知识按物质类别和转化关系整理。", "化学反应原理重在理解，用图像和定量关系分析。", "有机化学抓住官能团和反应类型。", "实验题注意原理、装置和误差分析。"],
    },
  },
  生物学: {
    初中: {
      points: ["生物体的结构", "生物与环境", "人体生理", "生物的生殖、发育和遗传", "生物技术"],
      strategies: ["用概念图梳理各章节的知识结构。", "识图题先看清结构名称，再联系功能。", "实验探究题注意变量的控制和对照。", "重要概念结合实例理解，不死记硬背。"],
    },
    高中: {
      points: ["分子与细胞", "遗传与进化", "稳态与调节", "生物与环境", "生物技术与工程"],
      strategies: ["按模块梳理核心概念，构建知识网络。", "遗传题重在理解规律，先画图再推理。", "实验题注意原理、步骤和结果分析。", "关注教材中的思考题和拓展资料。"],
    },
  },
  历史: {
    初中: {
      points: ["中国古代史", "中国近代史", "中国现代史", "世界史", "材料解析"],
      strategies: ["按时间线梳理重大事件，注意事件之间的联系。", "材料解析题先读材料，再结合所学作答。", "重要历史人物和事件用表格对比记忆。", "答题时条理清楚，分点作答。"],
    },
    高中: {
      points: ["中外历史纲要", "国家制度与社会治理", "经济与社会生活", "文化交流与传播", "史料实证"],
      strategies: ["按专题梳理历史脉络，注意横向和纵向的联系。", "史料题区分史料类型和作者立场，论从史出。", "论述题先明确观点，再用史实支撑。", "关注时事与历史的联系。"],
    },
  },
  地理: {
    初中: {
      points: ["地球和地图", "世界地理", "中国地理", "区域地理", "读图能力"],
      strategies: ["读图题先看图名、图例和坐标，再读图。", "区域地理按位置、地形、气候、河流、经济等要素整理。", "重要数据和大致范围结合地图记忆。", "答题时注意因果联系，分点作答。"],
    },
    高中: {
      points: ["自然地理", "人文地理", "区域发展", "资源、环境与国家安全", "读图和综合分析"],
      strategies: ["自然地理重在理解原理，注意各要素的联系。", "人文地理结合案例分析，归纳区位因素。", "综合题按设问角度分点作答，条理清楚。", "读图和图表分析贯穿日常训练。"],
    },
  },
  道德与法治: {
    初中: {
      points: ["成长与法治", "法治教育", "国情教育", "道德教育", "时事"],
      strategies: ["重要概念结合生活中的事例理解。", "材料题先读材料，再联系教材观点作答。", "关注时事，学会用所学知识分析现实问题。", "答题时分点作答，先写观点再结合材料。"],
    },
    高中: {
      points: ["中国特色社会主义", "经济与社会", "政治与法治", "哲学与文化", "时事"],
      strategies: ["按模块梳理核心概念和原理。", "主观题先审设问，再调用相关原理结合材料分析。", "关注时事，练习用所学理论解释现实问题。", "答题时观点明确，逻辑清楚。"],
    },
  },
  科学: {
    初中: {
      points: ["生命科学", "物质科学", "地球和宇宙", "科学探究"],
      strategies: ["按领域梳理核心概念，注意概念之间的联系。", "实验探究题注意变量控制和数据分析。", "计算题写出公式和单位。", "错题按知识点归类，定期重做。"],
    },
    高中: {
      points: ["物质科学", "生命科学", "地球和宇宙", "科学探究"],
      strategies: ["按领域梳理核心概念，注意概念之间的联系。", "实验探究题注意变量控制和数据分析。", "计算题写出公式和单位。", "错题按知识点归类，定期重做。"],
    },
  },
};

/** Names a teacher may write for a subject the bank holds under another name. */
const ALIASES: Record<string, string> = { 生物: "生物学", 政治: "道德与法治", 道法: "道德与法治" };

/**
 * Subjects a school teaches that the bank above does not hold. A topic naming
 * one of them is not a topic naming no subject at all, so it is answered in
 * general terms and the check note says the subject was not recognised,
 * instead of quietly becoming the class's own subject.
 */
const OTHER_SUBJECTS = [
  "音乐",
  "美术",
  "艺术",
  "体育与健康",
  "体育",
  "信息科技",
  "信息技术",
  "通用技术",
  "劳动",
  "综合实践",
  "心理健康",
  "书法",
  "俄语",
  "日语",
  "法语",
  "德语",
  "西班牙语",
];

/** When each round of a 中考 or 高考 plan runs. */
const PERIODS: Record<string, string[]> = {
  中考: ["九年级上学期期末至寒假", "九年级下学期开学至一模前", "一模至二模", "二模至中考前"],
  高考: ["高三上学期至寒假", "高三下学期开学至一模前", "一模至二模", "二模至高考前"],
  general: ["复习初期", "复习中期", "复习后期", "考前"],
};

const WELLBEING = [
  "保证充足的睡眠，不以牺牲睡眠换取复习时间。",
  "安排适量运动和课间休息，避免长时间连续刷题。",
  "关注自己的情绪变化，压力大时主动和老师、家长或同学沟通。",
  "考前保持平时的作息和饮食，不临时改变习惯。",
];

function demo(p: ExamPrepPlanInput): ExamPrepPlanDraft {
  const topic = asString(p.topic, "本次考试").trim() || "本次考试";
  const classSubject = asString(p.subjectZh, "本学科").trim() || "本学科";
  const stage = asString(p.stage, "初中").trim() || "初中";
  const notes = asString(p.notes).trim();

  // The topic names the subject and the exam; the class's own subject and stage are the fallback
  // when the topic names no subject at all.
  const alias = Object.keys(ALIASES).find((name) => topic.includes(name));
  const named = Object.keys(BANKS).find((subject) => topic.includes(subject)) ?? (alias ? ALIASES[alias] : undefined);
  const unrecognised = named ? "" : (OTHER_SUBJECTS.find((subject) => topic.includes(subject)) ?? "");
  const subject = named ?? (unrecognised || classSubject);
  const exam = topic.includes("高考") ? "高考" : topic.includes("中考") ? "中考" : stage === "高中" ? "高考" : stage === "初中" ? "中考" : "";
  const own = BANKS[subject]?.[exam === "高考" ? "高中" : "初中"];
  const bank = own ?? GENERAL_BANK;
  const periods = PERIODS[exam] ?? PERIODS.general;
  const rounds = exam ? ["第一轮：基础梳理", "第二轮：专题突破", "第三轮：综合模拟", "第四轮：冲刺回归"] : ["第一阶段：基础梳理", "第二阶段：专题练习", "第三阶段：综合模拟", "第四阶段：查漏补缺"];
  const keyPoints = bank.points.slice(0, 2).join("、");

  const stages = [
    {
      stage: rounds[0],
      period: periods[0],
      goal: `把${subject}的基础知识和基本方法逐章梳理一遍，做到不留死角。`,
      tasks: [`梳理${subject}各章节的基础知识，整理成知识清单。`, "完成教材例题和基础练习，把不懂的地方标记出来。", "建立错题本，按知识点分类记录。"],
      check: "每章完成一份基础过关练习，订正后核对。",
    },
    {
      stage: rounds[1],
      period: periods[1],
      goal: `按题型和专题归纳方法，突破${keyPoints}等高频考点和薄弱环节。`,
      tasks: [`按专题归纳方法和题型，逐一突破${keyPoints}等重点。`, "每个专题做一组限时训练，训练后及时订正。", "对薄弱专题增加练习，并请老师面批。"],
      check: "每个专题完成一组限时训练，错题当天订正。",
    },
    {
      stage: rounds[2],
      period: periods[2],
      goal: "适应考试节奏，提高综合运用和答题规范。",
      tasks: ["每周完成一次限时模拟，严格按考试时间和答题要求作答。", "考后对照评分标准自评，统计失分原因并订正。", "把模拟中暴露的问题回到教材和专题中补强。"],
      check: "每周一次限时模拟，考后按评分标准自评并订正。",
    },
    {
      stage: rounds[3],
      period: periods[3],
      goal: "回归教材和错题，调整状态，不做偏题难题。",
      tasks: ["回归教材和错题本，核对基本概念、公式和背诵内容。", "每天保持适量练习，维持手感，不做偏题、难题。", "按考试时间调整作息，准备好考试用品。"],
      check: "每天回顾一组错题，核对基本概念和公式。",
    },
  ];

  return {
    title: exam ? `${subject}${exam}备考计划` : `${subject}“${topic}”备考计划`,
    stages,
    points: bank.points,
    strategies: bank.strategies,
    wellbeing: WELLBEING,
    checkNote: note(
      "各阶段的时间和任务请结合本地区考试说明和学校教学进度调整；考点以当地考试说明为准。",
      named && named !== classSubject ? `您填写的主题中的学科是${named}，与班级学科（${classSubject}）不同，请确认。` : "",
      (exam === "中考" && stage !== "初中") || (exam === "高考" && stage !== "高中") ? `您填写的是${exam}，而班级学段是${stage}，请确认。` : "",
      unrecognised
        ? `离线提供方没有收录“${unrecognised}”这个学科${unrecognised !== classSubject ? `（班级学科是${classSubject}）` : ""}，草案中的考点和复习策略是通用写法，请替换为本地考试说明中的内容。`
        : own
          ? ""
          : "离线提供方没有收录这个学科该考试的考点，草案中的考点是通用写法，请替换为本地考试说明中的考点。",
      exam ? "" : "离线提供方没有收录这个考试，使用了通用的复习阶段，请按实际考试时间调整。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnExamPrepPlan = defineCnFeature("cn_exam_prep_plan", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份“中高考备考计划”，学科和考试由输入的 topic 给出。用简体中文。stages 按复习阶段列出四轮，每一轮写阶段名称（stage）、大致时间（period）、目标（goal）、三条任务（tasks）和检查方式（check）；points 列出该学科该考试的主要考点；strategies 写四条复习策略；wellbeing 必须写出三条以上关注学生身心状态的做法，不能为空。不得引用考试说明或政策文件的条目编号，不得写出学生姓名，不得承诺成绩或升学结果；checkNote 提醒教师结合本地区考试说明和学校教学进度调整，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "数学中考",
    subject: "Math",
    subjectZh: "数学",
    stage: "初中",
    gradeLevel: 9,
    competencies: ["抽象能力", "运算能力", "几何直观", "空间观念", "推理能力", "数据观念", "模型观念", "应用意识", "创新意识"],
    notes: "本班计算题失分较多。",
  },
});
