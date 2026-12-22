import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { clip, pick, type BankEntry } from "./bank";

/**
 * 数学建模与综合实践: a project in which a class takes a real problem,
 * measures or collects what it needs, builds the quantity relation, works it
 * out, checks it against the real thing and shows the result.
 *
 * The offline provider holds the projects a Chinese primary or junior class
 * actually does. It states no measured figure of its own: every number in
 * the draft comes from what the class measures, so nothing in it can be
 * wrong before the class starts.
 */

const SHAPE = record({
  title: s(),
  /** The real problem the class takes on. */
  problem: s(),
  /** 建模步骤: each step and what to do in it. */
  steps: list(record({ step: s(), content: s() })),
  /** What the class makes and shows. */
  product: s(),
  /** 评价要点: what is looked at when the work is assessed. */
  criteria: list(),
  /** What the class needs. */
  materials: list(),
  checkNote: s(),
});

export type MathModelingDraft = Infer<typeof SHAPE>;

export interface MathModelingInput {
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  competencies: string[];
  notes: string;
}

interface Modeling {
  title: string;
  problem: string;
  steps: { step: string; content: string }[];
  product: string;
  criteria: string[];
  materials: string[];
}

const BANK: BankEntry<Modeling>[] = [
  {
    keys: ["菜园", "花坛", "绿地", "绿化", "种植", "种菜", "树苗", "花园"],
    value: {
      title: "校园种植区的规划与面积核算",
      problem: "学校准备把一块空地改造成种植区：这块地有多大，能分成几块，每块种什么，需要多少种子或树苗？",
      steps: [
        { step: "提出问题", content: "把任务拆成几个小问题：面积是多少、怎样分块、每块能种多少株。" },
        { step: "收集数据", content: "分组测量空地的长和宽，记录数据并统一单位；查资料了解各种植物的株距。" },
        { step: "建立模型", content: "用长方形面积公式计算面积；用“每块面积 ÷ 每株占地面积”估算株数。" },
        { step: "求解与验证", content: "算出各块面积和总株数，再到实地走一走、量一量，看估算是否合理。" },
        { step: "成果展示", content: "画出种植区平面图，标注尺寸和植物种类，并说明估算的依据。" },
      ],
      product: "一张种植区平面图和一份用种（苗）数量估算表。",
      criteria: ["测量有记录，单位统一。", "面积和株数的计算过程完整。", "平面图标注清楚，能说出估算依据。", "能说出估算与实际可能相差的原因。"],
      materials: ["卷尺或米尺", "记录表和铅笔", "方格纸", "植物株距的资料"],
    },
  },
  {
    keys: ["教室", "课桌", "桌椅", "墙面", "地面", "布置", "黑板"],
    value: {
      title: "教室空间的测量与布置方案",
      problem: "怎样测量教室，并设计一个座位或物品摆放方案，使走道够宽、桌椅摆得下？",
      steps: [
        { step: "提出问题", content: "明确要解决的问题：教室面积多大，桌椅之间留多少距离，走道要多宽。" },
        { step: "收集数据", content: "测量教室的长、宽和门窗的位置，量出一张课桌的长和宽。" },
        { step: "建立模型", content: "用面积公式求面积；用“可用长度 ÷ 每组占的长度”估算能摆多少组。" },
        { step: "求解与验证", content: "在方格纸上按比例画出方案，检查走道宽度是否合适。" },
        { step: "成果展示", content: "展示平面图，说明方案的理由和需要调整的地方。" },
      ],
      product: "一张按比例画的教室平面图和一份摆放方案说明。",
      criteria: ["测量数据完整，单位统一。", "图与实际的比例正确。", "方案能说明理由。", "能发现并改正不合适的地方。"],
      materials: ["卷尺", "方格纸", "记录表", "桌椅尺寸的记录"],
    },
  },
  {
    keys: ["节水", "用水", "水龙头", "水资源", "水表"],
    value: {
      title: "校园与家庭用水调查",
      problem: "一个没关紧的水龙头一天会浪费多少水？怎样估算，并提出可行的节水办法？",
      steps: [
        { step: "提出问题", content: "把问题说清楚：滴水量有多大、一天滴多久、合计多少水。" },
        { step: "收集数据", content: "用有刻度的容器接水，记录一段时间内接到的水量和所用时间；必要时查水表读数。" },
        { step: "建立模型", content: "用“单位时间滴水量 × 时间”推算一天、一周和一个月的水量。" },
        { step: "求解与验证", content: "再实际接一次水测量，对照估算结果，分析相差的原因。" },
        { step: "成果展示", content: "制作一张节水建议卡，写清估算过程和建议。" },
      ],
      product: "一份用水估算表和一张节水建议卡。",
      criteria: ["测量方法写清楚，数据有记录。", "推算过程完整，单位统一。", "建议具体、可执行。", "能说明估算与实测的差别。"],
      materials: ["有刻度的容器", "秒表或计时器", "记录表", "水龙头"],
    },
  },
  {
    keys: ["用电", "电费", "节能", "节电", "电器", "电灯"],
    value: {
      title: "家庭用电估算与节能建议",
      problem: "家里的电器一天用多少电？怎样估算一个月的电费，并找出最耗电的一样？",
      steps: [
        { step: "提出问题", content: "明确要算的是用电量还是电费，以及统计哪几样电器。" },
        { step: "收集数据", content: "从电器铭牌或说明书上读出功率，记录每天使用的时间；查清电费单价。" },
        { step: "建立模型", content: "用电量 = 功率 × 使用时间；电费 = 用电量 × 单价，注意单位换算。" },
        { step: "求解与验证", content: "算出各样电器的用电量和总电费，与家中上一个月的电费单对照。" },
        { step: "成果展示", content: "列一张用电估算表，并针对最耗电的电器提出节能建议。" },
      ],
      product: "一份用电估算表和节能建议。",
      criteria: ["功率和时间的记录完整。", "计算过程清楚，单位换算正确。", "能找出最耗电的电器。", "建议针对具体电器。"],
      materials: ["电器铭牌或说明书", "记录表", "上一个月的电费单", "计算器"],
    },
  },
  {
    keys: ["运动会", "比赛", "赛程", "跑道", "接力", "编排"],
    value: {
      title: "班级运动会项目与时间安排",
      problem: "怎样为一次班级运动会安排项目和先后顺序，使时间合适、每个同学都能参加？",
      steps: [
        { step: "提出问题", content: "确定运动会的时长、场地和参加人数，明确要排哪些项目。" },
        { step: "收集数据", content: "了解每个项目的规则、每项人数和大致用时，量出场地尺寸。" },
        { step: "建立模型", content: "总时间 = 各项目用时之和 + 换场时间；参赛人数与项目数、每项人数之间要对应。" },
        { step: "求解与验证", content: "排出一张时间表，检查同一时间有没有两个项目冲突、场地够不够。" },
        { step: "成果展示", content: "完成一份秩序册，写明项目、时间、场地和负责人。" },
      ],
      product: "一份运动会秩序册（项目、时间、场地、负责人）。",
      criteria: ["时间表没有冲突。", "每个项目的人数和用时估算合理。", "分工明确。", "考虑了安全和天气等实际情况。"],
      materials: ["秒表", "记录表", "场地示意图", "项目规则资料"],
    },
  },
  {
    keys: ["购物", "超市", "促销", "打折", "方案", "最省", "省钱", "买"],
    value: {
      title: "购物方案比较",
      problem: "同样的商品有几种购买方式，哪一种更省钱？",
      steps: [
        { step: "提出问题", content: "明确要买的是什么、要买多少，以及比较的是总价还是单价。" },
        { step: "收集数据", content: "记录各种规格的单价、促销规则和购买数量的限制。" },
        { step: "建立模型", content: "分别写出每种方案的总价：总价 = 单价 × 数量 − 优惠。" },
        { step: "求解与验证", content: "算出每种方案的总价并比较，再核对是否满足了购买数量。" },
        { step: "成果展示", content: "列一张方案比较表，写出推荐哪一种和理由。" },
      ],
      product: "一份购物方案比较表和推荐理由。",
      criteria: ["每种方案的计算过程完整。", "比较的标准一致（同样数量、同样规格）。", "推荐理由清楚。", "能说出便宜方案的不足。"],
      materials: ["商品价签或促销信息", "记录表", "计算器"],
    },
  },
  {
    keys: ["垃圾", "回收", "分类", "环保", "废品"],
    value: {
      title: "班级垃圾分类与回收调查",
      problem: "班级一天产生多少垃圾？各类垃圾各占多少？怎样减少？",
      steps: [
        { step: "提出问题", content: "确定调查的范围、分类标准和统计的时长。" },
        { step: "收集数据", content: "连续几天按类别称重或计数，记录在统计表里。" },
        { step: "建立模型", content: "用表格和百分比表示各类垃圾的占比，估算一周的总量。" },
        { step: "求解与验证", content: "画出统计图，核对各类数量之和与总数是否一致。" },
        { step: "成果展示", content: "写一份简短的调查报告，并提出减量建议。" },
      ],
      product: "一份垃圾分类统计图和减量建议。",
      criteria: ["数据记录连续、完整。", "百分比计算正确。", "统计图规范。", "建议具体可行。"],
      materials: ["分类垃圾袋", "电子秤或计数表", "记录表", "方格纸"],
    },
  },
  {
    keys: ["图书角", "图书", "读书", "借阅", "图书馆", "阅读"],
    value: {
      title: "班级图书角的管理与借阅统计",
      problem: "怎样给班级图书角分类编号，并统计同学们最常借哪一类书？",
      steps: [
        { step: "提出问题", content: "明确要解决的两件事：怎样编号便于查找，怎样统计借阅情况。" },
        { step: "收集数据", content: "清点图书的数量和类别，记录一段时间内每一本书的借阅次数。" },
        { step: "建立模型", content: "设计编号规则（类别 + 序号）；用统计表和条形统计图表示各类借阅次数。" },
        { step: "求解与验证", content: "核对图书总数与各类之和，核对借阅次数的合计。" },
        { step: "成果展示", content: "展示编号表和统计图，并提出图书角的借阅办法。" },
      ],
      product: "一份图书分类编号表和一张借阅统计图。",
      criteria: ["编号规则清楚，便于查找。", "统计数据准确。", "统计图规范。", "管理办法可执行。"],
      materials: ["图书清单", "记录表", "标签纸", "方格纸"],
    },
  },
  {
    keys: ["出行", "路线", "旅游", "乘车", "地铁", "车程"],
    value: {
      title: "出行路线与时间费用估算",
      problem: "从家到学校（或某个地方）有几条路线？哪一条更省时间或更省钱？",
      steps: [
        { step: "提出问题", content: "确定出行的起点、终点和比较的标准（时间、费用还是换乘次数）。" },
        { step: "收集数据", content: "查地图或线路图，记录每条路线的距离、速度、换乘次数和票价。" },
        { step: "建立模型", content: "时间 = 路程 ÷ 速度 + 等待和换乘时间；费用 = 各段票价之和。" },
        { step: "求解与验证", content: "算出每条路线的时间和费用，并实地走一次核对估算。" },
        { step: "成果展示", content: "列一张路线比较表，写出推荐路线和理由。" },
      ],
      product: "一份路线比较表和推荐理由。",
      criteria: ["数据来源写清楚。", "时间和费用的计算正确。", "比较的标准一致。", "能说明估算的局限。"],
      materials: ["地图或线路图", "记录表", "计算器"],
    },
  },
  {
    keys: ["压岁钱", "零花钱", "储蓄", "理财", "记账", "存钱"],
    value: {
      title: "零花钱（压岁钱）的使用与储蓄计划",
      problem: "一笔零花钱或压岁钱怎样分配使用和储蓄？",
      steps: [
        { step: "提出问题", content: "先弄清这笔钱有多少、要用来做什么。" },
        { step: "收集数据", content: "记录收入和必要的支出，了解自己平时的花销。" },
        { step: "建立模型", content: "按比例分配：储蓄、日常使用、学习用品、帮助他人，用百分比表示各项。" },
        { step: "求解与验证", content: "算出各项金额，核对各项之和是否等于总数。" },
        { step: "成果展示", content: "完成一份分配计划表，说明每项的理由。" },
      ],
      product: "一份零花钱分配计划表。",
      criteria: ["各项金额之和等于总数。", "比例有理由。", "计划可执行。", "能说出储蓄的作用。"],
      materials: ["记录表", "计算器", "家庭收支记录"],
    },
  },
  {
    keys: ["调查", "统计", "问卷", "身高", "体重", "视力", "数据"],
    value: {
      title: "班级数据调查与统计分析",
      problem: "怎样收集并整理全班同学的一项数据，用统计图表说明发现？",
      steps: [
        { step: "提出问题", content: "确定调查的项目、对象和要回答的问题。" },
        { step: "收集数据", content: "设计记录表，如实记录每一个数据，不遗漏、不重复。" },
        { step: "建立模型", content: "整理成统计表，画出条形或折线统计图，计算平均数。" },
        { step: "求解与验证", content: "核对数据个数与人数是否一致，复核平均数的计算。" },
        { step: "成果展示", content: "展示统计图表，写出三条有数据支持的发现。" },
      ],
      product: "一份统计表、统计图和三条发现。",
      criteria: ["数据真实完整。", "图表规范，标注清楚。", "平均数计算正确。", "结论有数据支持。"],
      materials: ["记录表", "卷尺或身高尺", "方格纸", "计算器"],
    },
  },
  {
    keys: ["测量", "步长", "估测", "距离", "估"],
    value: {
      title: "用步长估测距离",
      problem: "没有卷尺时，怎样用步长估测一段较长的距离？",
      steps: [
        { step: "提出问题", content: "明确要估测的是哪一段距离，以及允许的误差有多大。" },
        { step: "收集数据", content: "在平地上走若干步，量出总长度，求出自己的平均步长。" },
        { step: "建立模型", content: "距离 ≈ 平均步长 × 步数。" },
        { step: "求解与验证", content: "走完要估测的路段，再用工具实际测量一次，比较两者的差别。" },
        { step: "成果展示", content: "写出估测方法，并分析误差从哪里来。" },
      ],
      product: "一份估测方法说明和误差分析。",
      criteria: ["平均步长的测法合理。", "计算过程清楚。", "误差分析有依据。", "能提出改进办法。"],
      materials: ["卷尺", "记录表", "标记物"],
    },
  },
  {
    keys: ["义卖", "活动", "节日", "班会", "筹款"],
    value: {
      title: "班级义卖活动方案",
      problem: "怎样设计一次班级义卖，使活动有序、账目清楚？",
      steps: [
        { step: "提出问题", content: "确定活动的目的、时间和地点，明确要解决的问题。" },
        { step: "收集数据", content: "清点物品，了解每件物品的成本和大致售价。" },
        { step: "建立模型", content: "总收入 = 各物品售价 × 数量；结余 = 总收入 − 成本。" },
        { step: "求解与验证", content: "算出预计收入和结余，活动结束后再核对实际账目。" },
        { step: "成果展示", content: "展示活动方案和收支账目表。" },
      ],
      product: "一份义卖活动方案和收支账目表。",
      criteria: ["定价有依据。", "账目计算正确。", "分工明确。", "安全安排到位。"],
      materials: ["物品清单", "记录表", "标价签", "计算器"],
    },
  },
  {
    keys: ["植物", "生长", "天气", "气温", "降水量", "观察记录"],
    value: {
      title: "植物生长（天气）观察记录",
      problem: "怎样连续观察并记录植物生长或天气变化，用数据说明其中的规律？",
      steps: [
        { step: "提出问题", content: "确定观察的对象、指标和时长，提出一个想回答的问题。" },
        { step: "收集数据", content: "每天同一时间、用同一种方法测量并记录，保持条件一致。" },
        { step: "建立模型", content: "用折线统计图表示变化，计算平均数和变化幅度。" },
        { step: "求解与验证", content: "核对记录，对明显异常的数据说明原因，不随意涂改。" },
        { step: "成果展示", content: "完成观察记录册、统计图和结论。" },
      ],
      product: "一份观察记录册、折线统计图和结论。",
      criteria: ["记录连续、方法一致。", "图表正确。", "结论有数据支持。", "能说出观察中的不足。"],
      materials: ["直尺", "温度计", "记录表", "方格纸"],
    },
  },
  {
    keys: ["做饭", "食谱", "营养", "配餐", "饮食"],
    value: {
      title: "一周食谱与开支估算",
      problem: "怎样搭配一周的食谱，使各类食物都有、总开支又在预算之内？",
      steps: [
        { step: "提出问题", content: "明确人数、预算和要搭配的食物类别。" },
        { step: "收集数据", content: "了解各类食物的价格和家人的口味，记录常见菜价。" },
        { step: "建立模型", content: "按类别搭配每天的菜，计算每天和一周的开支。" },
        { step: "求解与验证", content: "检查每天是否包含各类食物，核对总开支是否在预算内。" },
        { step: "成果展示", content: "完成一周食谱表和开支估算。" },
      ],
      product: "一份一周食谱表和开支估算。",
      criteria: ["食物类别搭配合理。", "开支计算正确。", "考虑了家庭实际情况。", "能说明调整的理由。"],
      materials: ["食物类别资料", "价格记录", "记录表"],
    },
  },
];

/** The steps any modelling project takes, when the bank does not hold the topic. */
function general(topic: string): Modeling {
  return {
    title: `“${topic}”的数学建模与综合实践`,
    problem: `围绕“${topic}”，提出一个能用数量关系解决的实际问题，并估算出结果。`,
    steps: [
      { step: "提出问题", content: `把“${topic}”拆成几个可以用数量回答的小问题。` },
      { step: "收集数据", content: "设计记录表，通过测量、调查或查资料取得数据，统一单位。" },
      { step: "建立模型", content: "找出数量之间的关系，写出算式或关系式，说明每个量代表什么。" },
      { step: "求解与验证", content: "算出结果，再用实际测量或另一来源的数据核对，分析误差。" },
      { step: "成果展示", content: "用图表和简短文字展示结论，说清估算的依据和局限。" },
    ],
    product: `一份关于“${topic}”的调查报告：问题、数据、算式、结论和误差说明。`,
    criteria: ["问题明确，可以用数量回答。", "数据有记录，单位统一。", "算式与数据对应。", "结论有依据，并说出误差来源。"],
    materials: ["记录表", "测量工具", "方格纸", "计算器"],
  };
}

function demo(p: MathModelingInput): MathModelingDraft {
  const topic = asString(p.topic, "本主题").trim() || "本主题";
  const notes = asString(p.notes).trim();
  const held = pick(BANK, topic);
  const project = held ?? general(topic);

  return {
    title: project.title,
    problem: project.problem,
    steps: project.steps.map((step) => ({ step: step.step, content: step.content })),
    product: project.product,
    criteria: [...project.criteria],
    materials: [...project.materials],
    checkNote: note(
      "请核对活动是否适合本班学生的年龄和安全要求（工具、场地、用电、过敏），确认所需材料学校可以提供，再决定是否开展。",
      held ? "草稿中的数量关系要结合本班实际测量或调查的数据使用。" : `本工具没有收录“${clip(topic, 40)}”的现成方案，以上是通用的建模步骤，请结合实际调整。`,
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnMathModeling = defineCnFeature("cn_math_modeling", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份数学建模或综合实践活动方案，主题由输入给出。用简体中文。title 给活动起一个清楚的名字；problem 用一两句话写出要解决的实际问题；steps 按“提出问题、收集数据、建立模型、求解与验证、成果展示”的顺序写五步，每步的 content 要具体、可操作；product 写学生最终要完成并展示的作品；criteria 写三到四条评价要点；materials 列出所需材料。不要编造测量数据或结论，所有数量都来自学生自己的测量和调查；涉及工具、场地和用电的地方要提醒注意安全。不得引用或编造课标、教材的原文和条目编号。checkNote 提醒教师核对活动的安全性和可行性，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "校园菜园规划",
    subject: "Math",
    subjectZh: "数学",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["数感", "量感", "运算能力", "几何直观", "模型意识", "应用意识"],
    notes: "学校给了一块 6 米 × 4 米的空地。",
  },
});
