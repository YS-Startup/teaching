import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { joinLines, recordLines } from "./notes";

/**
 * 小课题研究方案: the plan a teaching-research group writes for a small
 * classroom research topic. The notes are what the teacher has noticed and
 * what the group already knows; the draft turns them into a question, the
 * reason it matters, the methods, the stages and the outcomes. It is a plan
 * to be discussed and approved by the group, not a settled piece of research.
 */

const SHAPE = record({
  title: s(),
  /** 研究问题 */
  question: s(),
  /** 研究意义 */
  significance: s(),
  /** 研究方法 */
  methods: list(),
  /** 研究步骤: each stage, its task and what it produces. */
  steps: list(record({ stage: s(), task: s(), outcome: s() })),
  /** 预期成果 */
  outcomes: list(),
  /** 可行性 */
  feasibility: s(),
  checkNote: s(),
});

export type ResearchTopicDraft = Infer<typeof SHAPE>;

export interface ResearchTopicInput {
  /** 课题名称。 */
  topic: string;
  /** 课题提出的背景：教学中观察到的现象、已有做法和困惑。 */
  notes: string;
}

interface Theme {
  match: RegExp;
  label: string;
  question: string;
  significance: string;
  methods: string[];
  outcomes: string[];
}

/** The classroom research topics a school most often chooses, and the usual way each is framed. */
const THEMES: Theme[] = [
  {
    match: /作业|练习设计|分层作业/,
    label: "作业设计",
    question: "怎样的作业设计能让不同层次的学生都有所得，同时让教师的批改负担可控？",
    significance: "作业是课堂教学的延伸。作业设计既影响学生巩固的效果和课余时间，也关系到教师批改和反馈的工作量。",
    methods: [
      "文献研究法：梳理作业设计的已有做法和常见问题。",
      "行动研究法：在班级中开展两到三轮作业设计尝试，每轮记录调整。",
      "案例研究法：收集典型作业样例和学生完成情况，分析差异。",
    ],
    outcomes: ["作业设计样例和调整记录", "学生完成情况与反馈的汇总", "研究报告或教学论文"],
  },
  {
    match: /提问|设问|问题链/,
    label: "课堂提问",
    question: "怎样的课堂提问能让学生真正思考，而不是只记住答案？",
    significance: "提问是课堂上最常用的教学手段。问题的层次、等待时间和追问方式，直接影响学生思维的深度。",
    methods: [
      "课堂观察法：记录一段时间内提问的类型、对象和等待时间。",
      "行动研究法：围绕提问方式开展两到三轮尝试，每轮调整。",
      "案例研究法：整理典型提问片段，分析学生的回应。",
    ],
    outcomes: ["课堂提问记录与分类表", "典型提问案例集", "研究报告或教学论文"],
  },
  {
    match: /合作|小组|同伴/,
    label: "小组合作",
    question: "怎样组织小组合作，才能让每个成员都参与，而不是少数人代替全组？",
    significance: "小组合作是课堂常用的学习方式。分工、规则和评价方式是否清楚，决定了合作能否真正发生。",
    methods: [
      "课堂观察法：记录小组分工、发言和参与情况。",
      "行动研究法：调整合作规则后开展两到三轮尝试。",
      "访谈法：与学生和听课教师交流合作中的感受和建议。",
    ],
    outcomes: ["小组合作规则与分工样例", "课堂观察记录", "研究报告或教学论文"],
  },
  {
    match: /分层|学困|后进|转化|辅导/,
    label: "分层教学与学困生转化",
    question: "在日常教学中怎样为学习困难的学生提供合适的支持，并让进步看得见？",
    significance: "同一个班级里学生的学习基础差异明显。分层的目标、任务和评价，是让每个学生都有所得的基础。",
    methods: [
      "学情分析法：梳理学生已有的基础和主要困难。",
      "行动研究法：设计分层任务并开展两到三轮尝试。",
      "案例研究法：跟踪几名学生的变化，记录具体做法。",
    ],
    outcomes: ["分层任务与辅导记录", "学生变化的过程性材料", "研究报告或教育叙事"],
  },
  {
    match: /识字|写字|汉字/,
    label: "识字写字教学",
    question: "怎样提高识字写字教学的效率，让学生记得牢、写得好？",
    significance: "识字写字是语文学习的基础。识字的方法、写字的指导和巩固方式，直接影响学生后续的阅读和表达。",
    methods: [
      "文献研究法：梳理识字写字教学的常见做法。",
      "行动研究法：在班级中尝试不同的识字和写字指导方式。",
      "作品分析法：收集学生的写字作业，比较一段时间的变化。",
    ],
    outcomes: ["识字写字教学设计样例", "学生写字作品对比", "研究报告或教学论文"],
  },
  {
    match: /阅读|整本书|名著|古诗|文言|朗读/,
    label: "阅读教学",
    question: "怎样在阅读教学中让学生读进去、读出自己的理解？",
    significance: "阅读教学既要教方法，也要留出学生自己读、说、议的时间。读什么、怎么读、读后怎么交流，是可以研究的问题。",
    methods: [
      "文献研究法：梳理阅读教学的已有做法。",
      "行动研究法：围绕阅读任务和交流方式开展两到三轮尝试。",
      "案例研究法：收集学生的阅读记录和交流片段。",
    ],
    outcomes: ["阅读任务与交流活动设计", "学生阅读记录样例", "研究报告或教学论文"],
  },
  {
    match: /作文|写作|习作/,
    label: "写作教学",
    question: "怎样让写作教学有真实的表达需要，并让学生在修改中提高？",
    significance: "写作是学生综合表达能力的体现。写什么、怎么评、怎么改，决定了学生是否愿意写、写得是否真实。",
    methods: [
      "文献研究法：梳理写作教学与评价的常见做法。",
      "行动研究法：围绕写作任务和修改方式开展两到三轮尝试。",
      "作品分析法：收集学生习作和修改稿，分析变化。",
    ],
    outcomes: ["写作任务与评价标准样例", "学生习作与修改稿对比", "研究报告或教学论文"],
  },
  {
    match: /计算|运算|解题|错题|纠错/,
    label: "计算与错题教学",
    question: "怎样帮助学生减少同类错误的重复出现，并形成自己的纠错方法？",
    significance: "计算和解题中的错误往往有规律可循。找到错误的原因并教会学生自己纠正，比反复练习更有效。",
    methods: [
      "错题分析法：整理一段时间内的典型错误并归类。",
      "行动研究法：针对主要错误类型开展两到三轮教学尝试。",
      "案例研究法：跟踪几名学生的纠错过程。",
    ],
    outcomes: ["错题归类表与纠错方法", "典型案例", "研究报告或教学论文"],
  },
  {
    match: /复习|总复习|试卷|讲评|命题/,
    label: "复习与讲评",
    question: "怎样让复习和试卷讲评真正解决学生的问题，而不是把题目重做一遍？",
    significance: "复习和讲评是学期末最常见的课型。范围怎么定、练习怎么选、错因怎么讲，直接影响复习的效果。",
    methods: [
      "学情分析法：梳理学生的主要问题和知识漏洞。",
      "行动研究法：围绕复习课型和讲评方式开展两到三轮尝试。",
      "案例研究法：整理典型讲评片段和学生反馈。",
    ],
    outcomes: ["复习计划与讲评设计", "学生反馈汇总", "研究报告或教学论文"],
  },
  {
    match: /AI|人工智能|信息技术|数字化|智慧|多媒体|课件/,
    label: "信息技术与学科融合",
    question: "怎样把数字工具和人工智能用在合适的教学环节，既提高效率又不替代师生的思考？",
    significance: "数字工具和人工智能已经进入日常教学。用在哪里、怎么用、谁来把关，是每个教研组都要面对的问题。",
    methods: [
      "文献研究法：梳理数字工具在学科教学中的常见用法和风险。",
      "行动研究法：选一个教学环节开展两到三轮尝试，记录效果。",
      "案例研究法：整理使用前后的教学片段和学生反馈。",
    ],
    outcomes: ["工具使用流程与注意事项", "教学案例", "研究报告或教学论文"],
  },
  {
    match: /劳动|实践|项目|综合/,
    label: "实践与项目学习",
    question: "怎样设计真实的实践任务，让学生在做中学，并保证过程安全可控？",
    significance: "实践和项目学习强调真实情境中的综合运用。任务设计、过程指导和成果评价，是这类课程能否落地的关键。",
    methods: [
      "文献研究法：梳理实践与项目学习的常见做法。",
      "行动研究法：围绕任务设计开展两到三轮尝试。",
      "案例研究法：收集学生的过程记录和成果。",
    ],
    outcomes: ["实践任务设计样例", "学生过程记录与成果", "研究报告或教学案例"],
  },
  {
    match: /心理|情绪|动机|兴趣|习惯|专注/,
    label: "学习习惯与心理",
    question: "怎样在日常教学中帮助学生形成良好的学习习惯和积极的学习状态？",
    significance: "学习习惯和情绪状态影响学生能否持续投入。日常教学中的具体做法，比专门的说教更有用。",
    methods: [
      "观察法：记录学生在课堂和作业中的具体表现。",
      "行动研究法：围绕习惯培养开展两到三轮尝试。",
      "访谈法：与学生和家长交流，了解变化。",
    ],
    outcomes: ["习惯培养的具体做法与记录", "学生变化的过程性材料", "研究报告或教育叙事"],
  },
  {
    match: /评价|考核|考试|分数/,
    label: "评价与命题",
    question: "怎样让日常评价既反映学生的真实水平，又能指导下一步的教学？",
    significance: "评价的方式决定了学生重视什么。评价标准是否清楚、反馈是否具体，影响学生的学习方向。",
    methods: [
      "文献研究法：梳理日常评价的常见方式。",
      "行动研究法：调整评价方式后开展两到三轮尝试。",
      "案例研究法：收集评价样例和学生反馈。",
    ],
    outcomes: ["评价标准与样例", "学生反馈汇总", "研究报告或教学论文"],
  },
  {
    match: /班级|纪律|管理|班风|常规/,
    label: "班级管理",
    question: "怎样建立稳定的班级常规，让学生在清楚的规则中学会自我管理？",
    significance: "班级常规是教学顺利开展的前提。规则的制定、执行和调整方式，值得在实践中研究。",
    methods: [
      "观察法：记录班级常规的执行情况和具体问题。",
      "行动研究法：调整规则和执行方式后开展两到三轮尝试。",
      "案例研究法：整理典型事件和处理过程。",
    ],
    outcomes: ["班级常规与执行记录", "典型案例", "研究报告或教育叙事"],
  },
  {
    match: /家校|家长|沟通/,
    label: "家校沟通",
    question: "怎样与家长沟通，才能让家庭和学校在教育孩子上形成合力？",
    significance: "家校沟通的质量影响教育合力的形成。沟通的内容、方式和频率，都需要结合学生实际来安排。",
    methods: [
      "文献研究法：梳理家校沟通的常见做法。",
      "行动研究法：调整沟通方式后开展两到三轮尝试。",
      "案例研究法：整理典型沟通记录和反馈。",
    ],
    outcomes: ["沟通方式与话术样例", "家长反馈汇总", "研究报告或教育叙事"],
  },
  {
    match: /实验|操作/,
    label: "实验教学",
    question: "怎样让实验课真正让学生动手，并在操作中理解科学方法？",
    significance: "实验课是科学教学的重要环节。器材准备、操作规范、记录方式和结论得出，都影响实验课的效果。",
    methods: [
      "文献研究法：梳理实验教学的常见做法。",
      "行动研究法：围绕实验环节开展两到三轮尝试。",
      "案例研究法：收集学生的实验记录和结论。",
    ],
    outcomes: ["实验教学设计样例", "学生实验记录", "研究报告或教学论文"],
  },
  {
    match: /听说|口语|英语|词汇/,
    label: "英语听说教学",
    question: "怎样让英语听说活动有真实的情境，并让大部分学生都开口？",
    significance: "听说能力需要真实情境和反复练习。活动设计、语料选择和评价方式，决定了学生开口的机会。",
    methods: [
      "文献研究法：梳理听说活动的常见做法。",
      "行动研究法：围绕活动设计开展两到三轮尝试。",
      "案例研究法：收集学生的口语表现和反馈。",
    ],
    outcomes: ["听说活动设计样例", "学生表现记录", "研究报告或教学论文"],
  },
];

const GENERAL = {
  question: "如何在日常教学中有效开展这一课题，并用可观察的证据判断其效果？",
  significance: "这是日常教学中值得研究的问题。研究它的目的在于改进教学，并为教研组留下可复用的做法。",
  methods: [
    "文献研究法：梳理与本课题相关的已有做法和常见问题。",
    "行动研究法：在日常教学中开展两到三轮尝试，每轮记录调整。",
    "案例研究法：收集典型案例和过程性材料，分析效果。",
  ],
  outcomes: ["过程性材料与典型案例", "研究报告或教学论文", "可在教研组内分享的做法"],
};

function demo(payload: ResearchTopicInput): ResearchTopicDraft {
  const p = (payload ?? {}) as ResearchTopicInput;
  const topic = asString(p.topic, "本课题").trim() || "本课题";
  const given = recordLines(asString(p.notes));
  const theme = THEMES.find((entry) => entry.match.test(topic));
  const frame = theme ?? GENERAL;

  return {
    title: `小课题研究方案：${topic}`,
    question: `围绕“${topic}”，本课题要回答的问题是：${frame.question}`,
    significance: note(frame.significance, given.length > 0 ? `本课题的提出基于以下情况：${joinLines(given)}` : ""),
    methods: frame.methods,
    steps: [
      {
        stage: "准备阶段",
        task: `围绕“${topic}”查阅已有做法，结合本校实际确定研究范围、对象和观察指标。`,
        outcome: "课题方案、开题记录和观察指标表",
      },
      {
        stage: "实施阶段",
        task: "在日常教学中按方案开展两到三轮尝试，每轮记录过程、出现的问题和调整。",
        outcome: "教学设计、课堂记录和阶段小结",
      },
      {
        stage: "总结阶段",
        task: "整理过程性材料，对照观察指标分析成效与不足，形成结论和可复用的做法。",
        outcome: "研究报告、典型案例和结题材料",
      },
    ],
    outcomes: frame.outcomes,
    feasibility: "本课题可在日常教学中开展，不额外增加课时；需要教研组统一记录方式，并保证两到三轮的实施时间。请结合本校的课时、班级和师资条件核对。",
    checkNote: note(
      "课题方案为草稿，课题名称、研究问题、方法和步骤须经教研组讨论和学校审核后确定。",
      theme
        ? `研究问题、方法和成果形式按“${theme.label}”的常见写法起草，请结合备注和本校实际改写。`
        : `离线提供方没有“${topic}”的常见写法，研究问题、方法和成果形式为通用写法，请结合备注改写。`,
      given.length > 0 ? "离线提供方无法理解备注内容，只能原样引用到研究背景中，请核对表述是否准确。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnResearchTopic = defineCnFeature("cn_research_topic", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份小课题研究方案，输入是课题名称和课题背景。用简体中文，语言平实。question 写本课题要回答的核心问题；significance 说明研究意义，并结合输入给出的背景；methods 写两到三种适合本课题的研究方法，每种用一句话说明怎么用；steps 按准备阶段、实施阶段、总结阶段写明任务和阶段成果；outcomes 写预期成果形式；feasibility 说明在日常教学中开展的可行性。不得引用政策文件、课程标准或文献的条目编号和原文，不得把尚未验证的结论写成定论。checkNote 提醒方案须经教研组讨论和学校审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "小学中段语文作业设计的分层与反馈方式",
    notes: [
      "同一份作业，基础弱的学生做不完，基础好的学生不够做。",
      "教师批改量大，反馈往往只有对错，学生不知道下一步怎么改。",
      "上学期尝试过分层作业，但分层标准和反馈方式没有固定下来。",
    ].join("\n"),
  },
});
