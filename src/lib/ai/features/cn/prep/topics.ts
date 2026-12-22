/**
 * The topics the offline answers of the lesson-preparation tools know about.
 *
 * The offline provider writes from templates over the facts it is given, so
 * for it to sound like a teacher it needs something to say about the topic.
 * This file holds that: the common primary and junior topics across subjects,
 * each with the key points, difficulties, typical errors, a real-life
 * situation and a task chain a Chinese teacher would recognise. The tools
 * match the topic text against the keywords, in Chinese or English, and
 * compose their answer from the entry. When nothing matches, a tool builds a
 * general answer from the topic and says so in its check note.
 *
 * Nothing here is a statement about a poem, a historical figure or a
 * scientific principle that a teacher may rely on unchecked: every draft
 * that uses an entry says in its check note to verify against the textbook.
 */
import { DRAFT_NOTE, asNumber, asString, note } from "../shared";

export interface TopicDifficulty {
  /** 难点, as a noun phrase. */
  difficulty: string;
  /** The way through it. */
  strategy: string;
  /** What the class does. */
  activity: string;
}

export interface TopicTask {
  task: string;
  product: string;
}

export interface TopicLink {
  /** The other subject. */
  subject: string;
  /** What that subject contributes, as a clause. */
  angle: string;
}

export interface TopicLab {
  question: string;
  hypothesis: string;
  materials: string[];
  steps: string[];
  recordTable: { item: string; observation: string }[];
  safety: string[];
  errorAnalysis: string;
  extension: string;
}

export interface PrepTopic {
  id: string;
  /** The subject a Chinese school files the topic under. */
  subject: string;
  /** Words in the topic text that show it is this topic, in Chinese or English. */
  keywords: string[];
  /** What the bank calls the topic. */
  name: string;
  /** What the topic is about, as a clause without a full stop. */
  about: string;
  /** 重点, as noun phrases. */
  keyPoints: string[];
  difficulties: TopicDifficulty[];
  /** The errors to expect, as clauses without a full stop. */
  errors: string[];
  /** A real-life situation to open a lesson with. */
  situation: string;
  drivingQuestion: string;
  taskChain: TopicTask[];
  scaffolds: string[];
  /** The lessons of a unit on this topic. */
  lessonTitles: string[];
  /** The other subjects a topic like this connects to. */
  links: TopicLink[];
  /** An inquiry, for the topics that are taught in a laboratory. */
  lab?: TopicLab;
}

const TOPICS: PrepTopic[] = [
  {
    id: "fractions",
    subject: "数学",
    keywords: ["分数", "通分", "约分", "异分母", "同分母", "fraction", "numerator", "denominator"],
    name: "分数",
    about: "把一个整体平均分成若干份，用分数表示其中的一份或几份，并进行大小比较和加减运算",
    keyPoints: [
      "分数的含义（把一个整体平均分成若干份，表示这样的一份或几份）",
      "分数大小的比较方法（同分母比分子，同分子比分母，异分母先通分）",
      "异分母分数加减法的算理（先通分，再按同分母分数加减）",
    ],
    difficulties: [
      {
        difficulty: "理解“平均分”是分数的前提",
        strategy: "用折纸和涂色让学生自己分一分，强调每一份必须一样大",
        activity: "每人一张长方形纸，折出并涂出 1/2、1/4、3/4，再与同桌比较折法是否一样",
      },
      {
        difficulty: "异分母分数不能直接把分子相加减",
        strategy: "借助图形把两个分数化成同分母，再现“单位不同不能直接相加”",
        activity: "在同一个圆上分别涂出 1/2 和 1/4，合并后看出是 3/4 而不是 2/6",
      },
    ],
    errors: ["通分时把分子相加而分母不变，或把分母也相加", "比较大小时只看分子，忽略分母不同", "计算结果没有化成最简分数"],
    situation: "分生日蛋糕：把一个蛋糕平均分给 4 个人和 6 个人，两种分法下每人各得多少？合起来是多少？",
    drivingQuestion: "同样一块蛋糕，分的人越多，每人得到的越少，怎样用一个数把“几分之几”说清楚？",
    taskChain: [
      { task: "用圆形纸片折出并涂出指定的分数", product: "一张分数涂色作品和一句说明" },
      { task: "解决“两种分法各得多少、合起来多少”的实际问题", product: "解题过程和图示" },
      { task: "自己编一道异分母分数加减法的题并解答", product: "一道自编题和参考答案" },
    ],
    scaffolds: ["分数条或圆形分数盘", "“先通分、再加减”的步骤提示卡"],
    lessonTitles: ["分数的含义", "分数的大小比较", "分数的加减法", "分数的整理与运用"],
    links: [
      { subject: "科学", angle: "用分数表示实验数据中“几分之几”的部分" },
      { subject: "语文", angle: "用准确的数学语言描述生活中的数量关系" },
    ],
  },
  {
    id: "decimals",
    subject: "数学",
    keywords: ["小数", "decimal"],
    name: "小数",
    about: "用十进位制把不足一个单位的量表示出来，掌握小数的意义、大小比较和加减运算",
    keyPoints: [
      "小数的意义（十分之几、百分之几、千分之几分别用一位、两位、三位小数表示）",
      "小数大小的比较方法（先看整数部分，再依次比较十分位、百分位）",
      "小数加减法的法则（小数点对齐，再按整数加减法的法则计算）",
    ],
    difficulties: [
      {
        difficulty: "理解小数点右边每一位表示什么",
        strategy: "借助米尺和价签，把小数与分数、计量单位对应起来",
        activity: "在米尺上找出 0.1 米和 0.01 米，说说它们分别是几分之几米",
      },
      {
        difficulty: "把“末位对齐”当成“数位对齐”",
        strategy: "用元角分的情境说明必须小数点对齐",
        activity: "比较 3.5＋0.75 的两种竖式写法，说说哪一种对、为什么",
      },
    ],
    errors: ["计算加减法时把末位对齐而不是小数点对齐", "小数点位置点错", "比较小数大小时认为 0.25 比 0.3 大"],
    situation: "文具店里一支铅笔 1.5 元，一块橡皮 0.75 元，买这两样一共要付多少钱？",
    drivingQuestion: "同样是“几元几角”，为什么写成小数后对齐的是小数点，而不是最后一位？",
    taskChain: [
      { task: "在米尺和价签上找出小数，说出每一位表示的意思", product: "一张小数记录表" },
      { task: "解决购物中的小数加减问题", product: "算式和答案" },
      { task: "测量教室里的物体并用小数记录，再比较大小", product: "测量记录单" },
    ],
    scaffolds: ["米尺和价签", "数位顺序表"],
    lessonTitles: ["小数的意义", "小数的大小比较", "小数的加减法", "小数的整理与运用"],
    links: [
      { subject: "科学", angle: "用小数记录测量结果，体会估读和单位" },
      { subject: "劳动", angle: "在购物和记账中核对金额" },
    ],
  },
  {
    id: "equations",
    subject: "数学",
    keywords: ["方程", "等式", "解方程", "equation", "algebra"],
    name: "方程",
    about: "用字母表示数，找出等量关系，列出方程并求解",
    keyPoints: [
      "用字母表示数的方法（字母可以表示任意的数，也可以表示数量关系）",
      "方程的意义（含有未知数的等式叫做方程）",
      "等式的基本性质（等式两边同时加、减、乘或除以同一个不为 0 的数，左右两边仍然相等）",
    ],
    difficulties: [
      {
        difficulty: "从情境中找出等量关系",
        strategy: "让学生先画线段图或列表，再用等式把关系写出来",
        activity: "把“买 3 支笔比买 2 支笔多 4 元”画成线段图，再写出等式",
      },
      {
        difficulty: "利用等式性质解方程时两边不同步",
        strategy: "每一步都让学生说出“对等式两边做了什么”，并对照天平演示",
        activity: "用天平模型解 2x＋3＝11，边操作边写出每一步的依据",
      },
    ],
    errors: ["解方程时只对一边做运算", "列方程时把未知数直接当成已知数参与计算", "求出解后忘记检验"],
    situation: "学校图书角原来有 48 本书，借出一部分后还剩 30 本，借出了多少本？",
    drivingQuestion: "不用倒着推算，能不能把未知的数当作一个代号，直接列出等式来解决？",
    taskChain: [
      { task: "用字母表示情境中的数量，写出等量关系", product: "等量关系式" },
      { task: "解方程并检验", product: "解题过程和检验" },
      { task: "自编一道方程应用题并请同桌解答", product: "自编题和解答" },
    ],
    scaffolds: ["天平模型", "线段图模板"],
    lessonTitles: ["用字母表示数", "方程的意义", "解方程", "列方程解决问题"],
    links: [
      { subject: "科学", angle: "用公式表示数量关系，如路程、时间和速度" },
      { subject: "信息科技", angle: "体会用一个变量代替未知数的思想" },
    ],
  },
  {
    id: "history",
    subject: "历史",
    keywords: ["历史", "辛亥革命", "抗日战争", "工业革命", "改革开放", "朝代", "圆明园", "history", "historical", "revolution", "war", "dynasty"],
    name: "历史事件",
    about: "了解一个历史事件的背景、经过和影响，学习用时间和空间的眼光看待历史",
    keyPoints: [
      "事件的背景（事件发生前的社会状况和直接原因）",
      "事件的经过（按时间顺序梳理关键节点）",
      "事件的影响（从多个角度看待结果，不简单下结论）",
    ],
    difficulties: [
      {
        difficulty: "区分背景、原因和影响",
        strategy: "用时间轴把“之前、当时、之后”的内容分开",
        activity: "把事件的相关材料按“之前／当时／之后”分类，贴在时间轴上",
      },
      {
        difficulty: "用史料支持自己的判断",
        strategy: "要求每句话都能指出依据来自哪则材料",
        activity: "阅读两则材料，说说它们分别说明了什么、能支持哪个结论",
      },
    ],
    errors: ["把事件的背景和影响混在一起", "只记结论，不看材料", "用今天的看法代替当时的条件"],
    situation: "学校要办一次“身边的家国记忆”主题展览，班级负责一个历史事件的展板",
    drivingQuestion: "一个历史事件是怎样发生的，又给后来的人带来了什么？",
    taskChain: [
      { task: "收集与事件有关的材料，注明出处", product: "材料清单" },
      { task: "在时间轴上标出事件的关键节点", product: "时间轴" },
      { task: "为展板写一段说明，区分背景、经过和影响", product: "展板说明稿" },
    ],
    scaffolds: ["时间轴模板", "材料出处记录表"],
    lessonTitles: ["了解背景", "梳理经过", "分析影响", "表达与交流"],
    links: [
      { subject: "语文", angle: "用准确、简洁的语言叙述历史" },
      { subject: "地理", angle: "在地图上标出事件发生的地点" },
    ],
  },
  {
    id: "geometry",
    subject: "数学",
    keywords: [
      "长方形",
      "正方形",
      "三角形",
      "平行四边形",
      "梯形",
      "圆",
      "面积",
      "周长",
      "体积",
      "几何",
      "图形",
      "角的",
      "认识角",
      "勾股",
      "geometry",
      "area",
      "perimeter",
      "volume",
      "angle",
      "triangle",
      "rectangle",
      "circle",
      "polygon",
    ],
    name: "几何图形",
    about: "认识常见平面图形的特征，理解周长和面积的含义，会用公式计算并解决实际问题",
    keyPoints: [
      "常见平面图形的特征（边和角的关系是认识、分类和命名的依据）",
      "周长与面积的区别（周长是一周边线的长度，面积是面的大小）",
      "面积公式的推导方法（通过剪拼、割补把新图形转化成学过的图形）",
    ],
    difficulties: [
      {
        difficulty: "区分周长和面积",
        strategy: "让学生用手描一周边线、用方格纸铺一铺面",
        activity: "在方格纸上画一个长方形，描出周长、数出面积，再说说两者用的单位有什么不同",
      },
      {
        difficulty: "理解面积公式是转化出来的，不是背下来的",
        strategy: "用剪拼把新图形转化成学过的图形，演示底和高不变",
        activity: "小组合作把平行四边形剪拼成长方形，贴出转化前后的对应关系",
      },
    ],
    errors: ["求面积时用了周长公式", "计算三角形或梯形面积时忘记除以 2", "底和高不对应，用了另一条边上的高"],
    situation: "学校要给一块长方形菜地围上篱笆并铺上草皮，篱笆要多少米，草皮要多少平方米？",
    drivingQuestion: "同样一块地，围一圈和铺满面，用到的量为什么不一样？",
    taskChain: [
      { task: "在方格纸上画出图形，描出周长、数出面积", product: "方格纸作品" },
      { task: "推导并验证面积公式", product: "剪拼作品和推导记录" },
      { task: "测量并计算校园里一块地的周长和面积", product: "测量与计算报告" },
    ],
    scaffolds: ["方格纸和剪刀", "图形转化对应关系表"],
    lessonTitles: ["图形的认识", "周长与面积", "面积公式的推导", "测量与实际应用"],
    links: [
      { subject: "劳动", angle: "在种植、布置教室等任务中测量和计算" },
      { subject: "艺术", angle: "用图形拼贴图案，体会对称与美感" },
    ],
  },
  {
    id: "ecosystems",
    subject: "科学",
    keywords: ["生态系统", "食物链", "食物网", "生物圈", "生产者", "消费者", "分解者", "光合作用", "生态", "ecosystem", "food chain", "food web", "photosynthesis"],
    name: "生态系统与食物链",
    about: "认识生物与环境之间相互依存的关系，理解食物链和食物网，以及生态系统的自我调节能力",
    keyPoints: [
      "生态系统的组成（非生物部分和生物部分：生产者、消费者、分解者）",
      "食物链的书写（从生产者开始，箭头指向吃它的一方）",
      "生态系统自我调节能力的限度（超过限度就会遭到破坏）",
    ],
    difficulties: [
      {
        difficulty: "食物链的起点和箭头方向",
        strategy: "从“谁被谁吃”出发，强调箭头指向吃的一方",
        activity: "用卡片摆出“草→兔→鹰”，再把箭头反过来摆一摆，说说错在哪里",
      },
      {
        difficulty: "理解自我调节能力是有限的",
        strategy: "用数量的变化让学生自己推演，不直接给结论",
        activity: "假设大量捕杀鹰，推演兔和草的数量变化，交流后果",
      },
    ],
    errors: ["食物链从消费者写起", "箭头方向画反", "把分解者或非生物部分写进食物链"],
    situation: "校园池塘里的水变绿了，鱼虾少了，生物兴趣小组想弄清池塘里发生了什么",
    drivingQuestion: "池塘里少了一种生物，为什么其他生物也会跟着变化？",
    taskChain: [
      { task: "观察校园池塘或花坛，记录其中的生物和非生物", product: "观察记录表" },
      { task: "用卡片摆出食物链和食物网", product: "食物网图" },
      { task: "分析一种人为干扰带来的影响并提出保护建议", product: "一份保护建议" },
    ],
    scaffolds: ["生物卡片", "食物链书写模板“…→…→…”"],
    lessonTitles: ["生态系统的组成", "食物链和食物网", "生态系统的自我调节", "保护生物与环境"],
    links: [
      { subject: "道德与法治", angle: "讨论人与自然的关系和生态责任" },
      { subject: "数学", angle: "用图表表示种群数量的变化" },
    ],
    lab: {
      question: "水草在光照下会放出气体吗？",
      hypothesis: "水草在光照下会放出气体；遮光后放出的气体会明显减少。",
      materials: ["水草若干", "透明烧杯 2 个", "漏斗和试管", "清水", "遮光纸", "台灯"],
      steps: [
        "在两个烧杯中加入等量的清水，放入同样多的水草",
        "在每个烧杯上倒扣漏斗，漏斗口上套一支装满水的试管",
        "第一杯放在台灯下，第二杯用遮光纸包住，放在同一张桌子上",
        "每隔 5 分钟数一次试管中收集到的气泡，连续观察 20 分钟并记录",
      ],
      recordTable: [
        { item: "光照下的水草", observation: "（记录每 5 分钟的气泡数）" },
        { item: "遮光的水草", observation: "（记录每 5 分钟的气泡数）" },
        { item: "水温", observation: "（记录两杯的水温，确认没有明显差别）" },
      ],
      safety: [
        "玻璃器皿轻拿轻放，放在桌子中间，防止打碎划伤",
        "台灯的电线和插头要远离水，沾水的手不要碰电源",
        "试管口不要对着眼睛",
        "实验后把水草和器材收好，洗手",
      ],
      errorAnalysis: "两杯的水量、水草数量和水温应尽量相同；如果气泡太少难以计数，可以改用小漏斗或延长观察时间。",
      extension: "把水草换成其他水生植物，或改变台灯的距离，看看结果是否相同。",
    },
  },
  {
    id: "states-of-matter",
    subject: "科学",
    keywords: ["物态", "三态", "蒸发", "凝固", "熔化", "汽化", "液化", "升华", "凝华", "states of matter", "evaporation", "melting", "condensation", "boiling", "freezing"],
    name: "物态变化",
    about: "认识物质的三种状态及其转化，理解熔化、凝固、汽化、液化、升华和凝华",
    keyPoints: [
      "物质的三种状态及其微观解释（状态不同是因为分子的排列和运动方式不同）",
      "三对物态变化（熔化和凝固、汽化和液化、升华和凝华）",
      "物态变化中的吸热和放热（晶体熔化时温度保持不变）",
    ],
    difficulties: [
      {
        difficulty: "区分汽化的两种方式：蒸发和沸腾",
        strategy: "对比“任何温度都能发生、只在液体表面”和“达到一定温度、内部和表面同时发生”",
        activity: "观察一杯水慢慢变少和烧开水时的翻滚，列表比较两者的不同",
      },
      {
        difficulty: "理解熔化过程继续吸热但温度不变",
        strategy: "记录温度随时间的变化，画出曲线，找出温度不变的那一段",
        activity: "分组测量晶体熔化时的温度，画出温度—时间曲线并交流",
      },
    ],
    errors: ["把蒸发和沸腾当成同一种变化", "认为物体吸热温度一定升高", "把看得见的“白气”当成水蒸气"],
    situation: "夏天从冰箱里拿出的饮料瓶，外壁很快出现水珠，这些水珠是从哪里来的？",
    drivingQuestion: "水在什么条件下会变成看不见的气体，又在什么条件下重新变成水？",
    taskChain: [
      { task: "观察并记录生活中的物态变化现象", product: "现象记录单" },
      { task: "完成熔化或蒸发实验，记录数据", product: "实验记录表" },
      { task: "用物态变化解释“瓶子外壁的水珠”等现象", product: "解释和图示" },
    ],
    scaffolds: ["物态变化关系图", "实验记录表"],
    lessonTitles: ["物质的三种状态", "熔化和凝固", "汽化和液化", "升华和凝华及生活应用"],
    links: [
      { subject: "地理", angle: "用水的三态变化解释天气现象" },
      { subject: "劳动", angle: "在烹饪、晾晒等家务中运用物态变化知识" },
    ],
    lab: {
      question: "水温升高时，水蒸发得更快吗？",
      hypothesis: "水温越高，水蒸发得越快；水温相同时，水面越大蒸发也越快。",
      materials: ["烧杯 3 个", "清水", "温水（教师准备，不超过 60℃）", "温度计", "记号笔", "计时器", "更大的浅盘"],
      steps: [
        "在三个容器中分别加入等量的水，用记号笔在杯壁标出水面",
        "第一杯用温水，第二杯用常温水，第三杯把常温水倒进更大的浅盘",
        "把三个容器放在同一张桌子上，每隔 10 分钟观察一次水面下降的情况",
        "记录数据，比较三者的蒸发快慢",
      ],
      recordTable: [
        { item: "温水", observation: "（记录水面下降的高度）" },
        { item: "常温水", observation: "（记录水面下降的高度）" },
        { item: "常温水、水面更大", observation: "（记录水面下降的高度）" },
      ],
      safety: [
        "温水由教师统一准备和分发，水温不超过 60℃，防止烫伤",
        "玻璃器皿轻拿轻放，放在桌子中间",
        "温度计不要碰到杯底和杯壁，读数时视线与液面齐平",
        "实验后把水倒入水槽，不在教室内泼洒",
      ],
      errorAnalysis: "三个容器的水量、放置位置和观察时间应相同；如果水溅出或标记被擦掉，这次测量就不准。",
      extension: "再放一杯水在通风处，验证空气流动越快蒸发是否越快。",
    },
  },
  {
    id: "circuits",
    subject: "科学",
    keywords: ["电路", "串联", "并联", "电流", "电压", "电阻", "导体", "绝缘体", "灯泡", "circuit", "current", "voltage", "conductor", "insulator", "series", "parallel", "battery"],
    name: "电路",
    about: "认识电路的组成，理解电流、电压和电阻的意义，会连接串联电路和并联电路并分析其特点",
    keyPoints: [
      "电路的组成和各部分的作用（电源、用电器、开关和导线）",
      "串联和并联电路的特点（串联只有一条路径、各处电流相等；并联有多条路径、各支路互不影响）",
      "导体、绝缘体和电阻（电阻表示导体对电流的阻碍作用）",
    ],
    difficulties: [
      {
        difficulty: "区分串联和并联的电流路径",
        strategy: "让学生先画电路图再连接实物，用不同颜色的笔标出电流路径",
        activity: "用两节电池和两个小灯泡分别连成串联和并联，标出各自的电流路径",
      },
      {
        difficulty: "理解电压是形成电流的原因",
        strategy: "对比有电源和没有电源时灯泡的亮度，类比水压形成水流",
        activity: "用一节和两节电池分别点亮同一个小灯泡，记录亮度的变化",
      },
    ],
    errors: ["连接电路时开关没有断开", "把电流方向和电子移动的方向混淆", "认为并联电路中干路的电流等于各支路的电流"],
    situation: "教室里的一盏灯坏了，另一盏还亮着，这两盏灯是串联还是并联？",
    drivingQuestion: "为什么一个开关能控制一盏灯，却控制不了另一盏？",
    taskChain: [
      { task: "用电池、导线和小灯泡连成一个简单电路", product: "连好的电路和电路图" },
      { task: "分别连接串联和并联电路，比较两者的特点", product: "两种电路的记录表" },
      { task: "设计一个让两盏灯独立工作的电路并检验", product: "设计图和检验记录" },
    ],
    scaffolds: ["电路图符号卡片", "电流路径描线的方法提示"],
    lessonTitles: ["电路的组成", "串联电路", "并联电路", "电路故障与生活应用"],
    links: [
      { subject: "劳动", angle: "认识家庭电路和用电安全，不湿手触碰插座" },
      { subject: "数学", angle: "用图表整理实验数据，比较亮度与电流" },
    ],
    lab: {
      question: "串联电路中各处的电流相等吗？",
      hypothesis: "串联电路只有一条路径，各处的电流相等。",
      materials: ["干电池 2 节", "小灯泡 2 个", "小灯座 2 个", "开关 1 个", "导线若干", "电流表 1 个"],
      steps: [
        "按电路图连接串联电路，连接时开关保持断开",
        "把电流表分别接在灯泡 L1 前、L1 与 L2 之间、L2 后三个位置，读出电流",
        "记录三处的电流读数",
        "把电池改为 1 节，重复上面的测量，比较三处电流是否仍然相等",
      ],
      recordTable: [
        { item: "L1 前的电流", observation: "（记录读数）" },
        { item: "L1 与 L2 之间的电流", observation: "（记录读数）" },
        { item: "L2 后的电流", observation: "（记录读数）" },
      ],
      safety: [
        "连接和拆改电路时必须先断开开关",
        "电流表要串联接入，正负接线柱不能接反，不能直接连在电源两端",
        "不用导线把电池的正负极直接相连，实验后把电池和导线收好",
        "实验后洗手，不把电池、导线带出实验室",
      ],
      errorAnalysis: "电流表量程选择不当或正负接线柱接反会造成读数错误；三次测量时灯泡和电池应保持不变。",
      extension: "把两个灯泡改成并联，再测各支路和干路的电流，看看关系是否不同。",
    },
  },
  {
    id: "light",
    subject: "科学",
    keywords: ["光的", "光线", "光学", "反射", "折射", "透镜", "影子", "小孔成像", "彩虹", "平面镜", "light", "reflection", "refraction", "lens", "shadow", "mirror", "optics"],
    name: "光的传播",
    about: "认识光的直线传播、反射和折射的规律，理解影子的形成和透镜对光的作用",
    keyPoints: [
      "光的直线传播（同种均匀介质中沿直线传播，影子和小孔成像是它的表现）",
      "光的反射规律（反射光线、入射光线和法线在同一平面内，反射角等于入射角）",
      "光的折射规律（光从空气斜射入水或玻璃时折射角小于入射角；凸透镜对光有会聚作用）",
    ],
    difficulties: [
      {
        difficulty: "理解反射角和入射角都是与法线的夹角",
        strategy: "先画法线再标角，强调不是与镜面的夹角",
        activity: "用激光笔和平面镜做反射实验，在纸上画出法线和两个角并测量",
      },
      {
        difficulty: "解释折射时光线偏折的方向",
        strategy: "先记住“光从空气进入水”这一条规律，再迁移到水进入空气",
        activity: "把筷子斜插进水中观察弯折，再画出光路图",
      },
    ],
    errors: ["把入射角画成入射光线与镜面的夹角", "认为小孔成像的像是正立的", "认为影子的大小只与物体大小有关"],
    situation: "操场上旗杆的影子一天中长短不断变化，正午时最短，这是为什么？",
    drivingQuestion: "光是怎样“走”的？为什么会有影子，又为什么影子会变长变短？",
    taskChain: [
      { task: "观察影子在一天中的变化并记录", product: "影子观察记录" },
      { task: "完成反射或折射实验，画出光路图", product: "光路图和实验记录" },
      { task: "用光的传播解释一种生活现象", product: "解释和一段说明" },
    ],
    scaffolds: ["光路图作图步骤提示", "激光笔使用记录表"],
    lessonTitles: ["光的直线传播", "光的反射", "光的折射", "透镜及其应用"],
    links: [
      { subject: "数学", angle: "测量角度，用图形表示光路" },
      { subject: "艺术", angle: "观察光影变化，进行绘画或摄影表达" },
    ],
    lab: {
      question: "光在空气中是沿直线传播的吗？",
      hypothesis: "光在空气中沿直线传播；被不透明物体挡住时，在物体后面形成影子。",
      materials: ["手电筒或激光笔（教师操作）", "带孔的硬纸板 3 张", "光屏", "橡皮泥", "直尺"],
      steps: [
        "把三张带孔的硬纸板用橡皮泥竖直固定在桌面上，调整使三个孔在一条直线上",
        "用手电筒从一侧照射，观察光屏上是否出现光斑",
        "把中间的硬纸板向左或向右移动一段距离，再观察光屏上是否还有光斑",
        "记录两次观察的结果，得出结论",
      ],
      recordTable: [
        { item: "三孔在同一直线上", observation: "（记录光屏上是否出现光斑）" },
        { item: "中间纸板移开后", observation: "（记录光屏上是否出现光斑）" },
        { item: "移动的距离", observation: "（记录移动了多少厘米）" },
      ],
      safety: [
        "激光笔只能由教师操作，严禁把光束指向眼睛或他人的面部",
        "使用手电筒时不要长时间连续照射，不要照到同学",
        "硬纸板的边缘可能划手，取放时小心",
        "实验结束后把器材收好，洗手",
      ],
      errorAnalysis: "三个孔的位置和光源的高度应保持一致；如果孔的大小差别太大或纸板没有竖直，光斑可能不清晰。",
      extension: "把中间的纸板换成透明玻璃片，再观察光屏上的光斑是否出现，思考原因。",
    },
  },
  {
    id: "earth-and-weather",
    subject: "科学",
    keywords: ["天气", "气候", "地球", "降水", "气温", "季风", "季节", "昼夜", "weather", "climate", "earth", "season", "rain", "temperature"],
    name: "地球与天气",
    about: "认识地球的运动与昼夜、四季的关系，以及气温、降水和天气的变化规律",
    keyPoints: [
      "地球自转与昼夜更替（方向自西向东，周期约为一天）",
      "地球公转与四季变化（四季变化和昼夜长短的变化）",
      "天气与气候的区别（天气是短时间的大气状况，气候是长时间的平均状况；气温和降水是描述气候的两大要素）",
    ],
    difficulties: [
      {
        difficulty: "区分天气和气候",
        strategy: "用“今天下雨”和“这里夏季多雨”两个例子对比时间尺度",
        activity: "收集一周的天气预报和当地近三十年的气候资料，列表比较",
      },
      {
        difficulty: "理解昼夜更替和四季分别由什么运动产生",
        strategy: "用地球仪和手电筒演示自转，再用地轴倾斜的地球仪演示公转",
        activity: "两人合作，一人拿手电筒，一人转动地球仪，观察中国所在位置昼夜的变化",
      },
    ],
    errors: ["把“今天晴”说成气候特征", "认为四季变化是地球离太阳远近造成的", "把地球自转方向说成自东向西"],
    situation: "学校要组织春季运动会，体育组想提前一周知道会不会下雨",
    drivingQuestion: "我们怎样描述和预测一个地方的天气？天气和气候有什么不同？",
    taskChain: [
      { task: "连续一周记录气温、降水和天气现象", product: "天气记录表" },
      { task: "阅读气温曲线和降水量柱状图，描述一个地方的气候", product: "读图结论" },
      { task: "为学校活动做一份天气方面的准备建议", product: "活动准备建议" },
    ],
    scaffolds: ["天气符号卡片", "气温曲线和降水量柱状图的读图步骤"],
    lessonTitles: ["地球的自转与昼夜", "地球的公转与四季", "气温与降水", "天气与气候"],
    links: [
      { subject: "数学", angle: "整理气温和降水数据，绘制统计图" },
      { subject: "道德与法治", angle: "讨论气候变化与每个人的责任" },
    ],
    lab: {
      question: "一天中气温是怎样变化的？",
      hypothesis: "一天中气温先升后降，午后最高，清晨最低。",
      materials: ["气温计", "记录表", "计时器", "遮阳板"],
      steps: [
        "在校园内选择一处阳光不能直射、通风的地方，固定好气温计",
        "从早上 8 时到下午 6 时，每隔 2 小时读一次气温并记录",
        "读数时视线与液面齐平，不要触碰气温计",
        "把数据画成折线图，找出一天中气温最高和最低的时刻",
      ],
      recordTable: [
        { item: "8 时", observation: "（记录气温）" },
        { item: "14 时", observation: "（记录气温）" },
        { item: "18 时", observation: "（记录气温）" },
      ],
      safety: [
        "气温计要固定好，防止掉落摔碎；玻璃温度计破碎后不要用手直接触碰",
        "不要把气温计放在阳光直射或靠近热源的地方，以免读数失真",
        "在校园内观测时注意周围来往同学，不在危险区域停留",
        "观测后把器材收回，洗手",
      ],
      errorAnalysis: "读数时间和地点必须固定；如果某次读数时气温计被阳光直射或被手碰到，这次数据应作废重测。",
      extension: "连续观测一周，比较晴天和阴天的气温变化有什么不同。",
    },
  },
  {
    id: "main-idea",
    subject: "语文",
    keywords: ["主要内容", "中心思想", "概括", "阅读", "段意", "main idea", "reading", "summarize", "summary", "summarise", "comprehension", "gist"],
    name: "概括文章的主要内容",
    about: "读懂一篇文章讲了什么、怎么讲的，并用自己的话概括主要内容",
    keyPoints: [
      "记叙文的六要素（时间、地点、人物，以及事情的起因、经过和结果）",
      "梳理文章结构的方法（抓住段首句、过渡句和结尾句）",
      "概括主要内容的句式（谁做了什么、结果怎样，不加自己的评论）",
    ],
    difficulties: [
      {
        difficulty: "把概括写成复述或评论",
        strategy: "给出正反两个例子对比，明确概括只写事实、不写感受",
        activity: "比较两段文字，找出哪一段是概括、哪一段是评论，并说明理由",
      },
      {
        difficulty: "长文章抓不住重点",
        strategy: "先列小标题，再把小标题连成一句话",
        activity: "给课文每个部分拟一个小标题，再用“主要人物＋主要事件”的句式连起来",
      },
    ],
    errors: ["概括时把细节全部写进去，篇幅过长", "概括时加入自己的评价和感受", "只概括开头和结尾，漏掉中间的主要事件"],
    situation: "学校读书节要出一期“读后推荐”展板，每位同学要向别人介绍一篇文章讲了什么",
    drivingQuestion: "一篇文章那么长，怎样用几句话把最主要的内容说清楚？",
    taskChain: [
      { task: "给课文的每个部分拟小标题", product: "小标题清单" },
      { task: "用六要素法写出一句话概括", product: "一句话概括" },
      { task: "向同桌口头介绍文章的主要内容，同桌按标准评价", product: "口头介绍和评价记录" },
    ],
    scaffolds: ["六要素记录表", "“谁＋做了什么＋结果怎样”句式卡"],
    lessonTitles: ["整体感知课文", "梳理文章结构", "概括主要内容的方法", "迁移运用与交流"],
    links: [
      { subject: "历史", angle: "用概括的方法梳理历史事件的经过" },
      { subject: "英语", angle: "用同样的方法概括英文短文的大意" },
    ],
  },
  {
    id: "poetry",
    subject: "语文",
    keywords: ["古诗", "诗词", "唐诗", "宋词", "绝句", "律诗", "poem", "poetry", "classical"],
    name: "古诗词",
    about: "读懂一首古诗或词的意思，体会其中的意象和情感，并背诵、默写",
    keyPoints: [
      "疏通诗意的方法（借助注释和工具书理解字词，把诗句连成通顺的话）",
      "诗中的意象与情感（抓住景物，体会诗人借景抒发的情感）",
      "古今异义、词类活用和特殊句式（理解诗意时不死译）",
    ],
    difficulties: [
      {
        difficulty: "体会意象与情感的关系",
        strategy: "先找出诗中的景物，再追问“诗人为什么写这些景物”",
        activity: "圈出诗中的景物，联系诗人的处境，说说这些景物让人感受到怎样的心情",
      },
      {
        difficulty: "古诗中的字词和现代汉语意思不同",
        strategy: "用注释和字典逐字核对，不凭现代汉语的意思想当然",
        activity: "把诗句中的关键字换成现代汉语的说法，比较哪一种更贴切",
      },
    ],
    errors: ["把古诗中的字词直接按现代汉语意思理解", "背诵时漏字、错字，默写时写错别字", "只翻译诗句，不体会情感"],
    situation: "学校经典诵读比赛前，班级要选一首诗排练朗诵",
    drivingQuestion: "诗人写下的景物和情感，今天的我们为什么还会被打动？",
    taskChain: [
      { task: "借助注释疏通诗意，写出诗句的大意", product: "诗意笔记" },
      { task: "找出诗中的意象，体会情感", product: "意象与情感记录" },
      { task: "为班级朗诵设计语气和节奏，并说明理由", product: "朗诵设计稿" },
    ],
    scaffolds: ["古诗注释和工具书", "意象—情感对应表"],
    lessonTitles: ["初读古诗", "疏通诗意", "品味意象与情感", "诵读与积累"],
    links: [
      { subject: "艺术", angle: "为古诗配画或配乐，体会诗画相通" },
      { subject: "历史", angle: "了解诗人所处的时代背景" },
    ],
  },
  {
    id: "essay",
    subject: "语文",
    keywords: ["作文", "习作", "写作", "记叙文", "essay", "writing", "composition"],
    name: "习作",
    about: "围绕一个题目选材、构思，写成一篇条理清楚的记叙文，并学会修改",
    keyPoints: [
      "审题的方法（看清题目要求，确定写什么、怎么写）",
      "选材的要求（选亲身经历、印象最深的事，写出真情实感）",
      "习作的结构（开头点题，中间把重点部分写具体，结尾点明感受）",
    ],
    difficulties: [
      {
        difficulty: "把重点部分写具体",
        strategy: "用“分解动作＋细节描写”的方法，把一件事拆成几个镜头",
        activity: "把“我很感动”改写成一段有动作、语言和心理描写的文字",
      },
      {
        difficulty: "选材不典型、无话可写",
        strategy: "先列素材清单，再按“是否真实、是否具体、是否有感受”筛选",
        activity: "列出三件与题目有关的事，和同桌讨论哪一件最适合写",
      },
    ],
    errors: ["审题不清，写偏了题目", "重点部分一笔带过，写成流水账", "结尾空喊口号，没有真实的感受"],
    situation: "班级要出一本《我们的校园故事》习作集，每位同学写一篇",
    drivingQuestion: "怎样把一件普通的小事，写得让别人读了也有感触？",
    taskChain: [
      { task: "审题并列出素材清单", product: "素材清单" },
      { task: "写提纲，确定开头、重点和结尾", product: "习作提纲" },
      { task: "完成初稿并对照标准修改", product: "初稿和修改稿" },
    ],
    scaffolds: ["习作提纲模板", "细节描写提示卡（动作、语言、神态、心理）"],
    lessonTitles: ["审题与选材", "构思与列提纲", "把重点写具体", "修改与誊写"],
    links: [
      { subject: "道德与法治", angle: "从生活中发现真善美，写出真实的感受" },
      { subject: "艺术", angle: "用图画或照片作为习作素材" },
    ],
  },
  {
    id: "speaking",
    subject: "语文",
    keywords: ["口语", "交际", "说话", "演讲", "辩论", "朗诵", "听说", "speaking", "oral", "discussion", "presentation", "communication"],
    name: "口语交际",
    about: "在具体情境中学会倾听、表达和应对，把话说清楚、说完整、说得有礼貌",
    keyPoints: [
      "对象和场合意识（说话要看对象和场合，注意礼貌用语）",
      "表达清楚、完整、有条理的方法（先说结论，再说理由）",
      "倾听的要求（认真听、不打断，听完后能复述或提出问题）",
    ],
    difficulties: [
      {
        difficulty: "表达时条理不清，想到哪说到哪",
        strategy: "用“先说…再说…最后…”的句式帮助组织语言",
        activity: "用“先说结论，再说两个理由”的句式，向同桌介绍一本书",
      },
      {
        difficulty: "倾听时只等自己说，不听别人",
        strategy: "要求听完后先复述对方的意思，再发表自己的看法",
        activity: "两人一组，一人介绍一个想法，另一人先复述再回应",
      },
    ],
    errors: ["说话时缺少礼貌用语，语气生硬", "表达不完整，缺少必要的说明", "打断别人说话，或只顾自己说"],
    situation: "班级要推选一名代表参加学校的“校园建议”演讲比赛",
    drivingQuestion: "同样一个想法，怎样说才能让别人愿意听、听得懂？",
    taskChain: [
      { task: "围绕一个话题列出自己的观点和理由", product: "发言提纲" },
      { task: "在小组内发言并倾听同伴的意见", product: "小组记录" },
      { task: "根据同伴的建议修改发言稿并当众表达", product: "修改后的发言稿" },
    ],
    scaffolds: ["“先说…再说…最后…”句式卡", "倾听复述提示：你的意思是…，我还想说…"],
    lessonTitles: ["准备发言", "学会倾听", "有条理地表达", "在情境中运用"],
    links: [
      { subject: "道德与法治", angle: "在交往中尊重他人、礼貌待人" },
      { subject: "英语", angle: "把同样的交际策略用到英语对话中" },
    ],
  },
  {
    id: "maps",
    subject: "地理",
    keywords: ["地图", "比例尺", "经纬", "等高线", "图例", "map", "scale", "latitude", "longitude", "atlas", "contour"],
    name: "地图的阅读",
    about: "认识地图的方向、比例尺、图例和注记，会用地图读出位置、距离和地形",
    keyPoints: [
      "地图的三要素（方向、比例尺、图例和注记）",
      "比例尺的换算（图上距离与实地距离的比，先统一单位）",
      "经纬网定位（经线指示南北方向，纬线指示东西方向）",
    ],
    difficulties: [
      {
        difficulty: "比例尺的换算",
        strategy: "先统一单位，再列比例式，一步一步写出换算过程",
        activity: "量出图上两地的距离，按比例尺算出实地距离并相互核对",
      },
      {
        difficulty: "在经纬网图上判断方向和位置",
        strategy: "先找经纬线，再按“上北下南、左西右东”判断",
        activity: "在经纬网图上标出两地的相对方向和经纬度",
      },
    ],
    errors: ["比例尺换算时单位不统一", "把经线和纬线指示的方向弄反", "读图时忽略图例，把符号看错"],
    situation: "班级要到博物馆参观，同学们要自己查地图规划路线",
    drivingQuestion: "一张小小的地图，怎样告诉我们很远的地方在哪里、有多远？",
    taskChain: [
      { task: "在地图上找出图例、比例尺和方向标", product: "读图记录" },
      { task: "量出图上距离并换算实地距离", product: "换算过程和结果" },
      { task: "规划一条从学校到目的地的路线", product: "路线图和说明" },
    ],
    scaffolds: ["图例对照表", "比例尺换算步骤卡"],
    lessonTitles: ["地图的三要素", "比例尺及其换算", "经纬网定位", "读图解决实际问题"],
    links: [
      { subject: "数学", angle: "用比例和单位换算解决实际问题" },
      { subject: "历史", angle: "在历史地图上读出事件的地点和范围" },
    ],
  },
  {
    id: "rules",
    subject: "道德与法治",
    keywords: ["规则", "责任", "权利", "义务", "公民", "纪律", "法律", "rule", "responsibility", "rights", "duty", "citizen", "law"],
    name: "规则与责任",
    about: "理解规则和法律的来源与作用，知道每个人既有权利也有义务，学会承担责任",
    keyPoints: [
      "规则的来源和作用（来自共同生活的需要，让每个人都安全、有序）",
      "权利和义务的统一（享有权利的同时要履行相应的义务）",
      "承担责任的要求（无人监督时也按规则去做，对自己的行为负责）",
    ],
    difficulties: [
      {
        difficulty: "理解权利和义务的统一",
        strategy: "用班级生活中的具体事例说明两者同时存在",
        activity: "列举班级里的一项权利和与之对应的义务，说说如果只想要权利会怎样",
      },
      {
        difficulty: "从“他律”到“自律”",
        strategy: "让学生自己制定规则并说明理由，再讨论无人监督时怎么做",
        activity: "小组制定一条班级公约，并说明违反了要怎样承担后果",
      },
    ],
    errors: ["把规则看成是对自己的限制", "只讲权利不讲义务", "把责任推给别人，不从自己身上找原因"],
    situation: "班级图书角的书总是有去无回，班委会想制定一个借阅规则",
    drivingQuestion: "规则是谁定的？为什么要遵守？遵守规则是不是只对别人有好处？",
    taskChain: [
      { task: "调查班级图书角存在的问题", product: "问题清单" },
      { task: "讨论并制定借阅规则，写明违反的后果", product: "图书角公约" },
      { task: "试行一周后评估规则的效果并修订", product: "评估记录和修订稿" },
    ],
    scaffolds: ["公约制定模板：规则＋理由＋违反的后果", "权利—义务对应表"],
    lessonTitles: ["规则从哪里来", "权利与义务", "承担责任", "制定并遵守班级公约"],
    links: [
      { subject: "语文", angle: "把讨论的结果写成条理清楚的公约文本" },
      { subject: "历史", angle: "了解规则的演变和法治的进程" },
    ],
  },
];

/** Does the topic text hold this keyword? A Chinese word matches anywhere; an English one only as a whole word. */
function holds(text: string, keyword: string): boolean {
  const word = keyword.toLowerCase();
  if (/^[a-z0-9][a-z0-9 -]*$/.test(word)) return new RegExp(`(^|[^a-z0-9])${word}([^a-z0-9]|$)`).test(text);
  return text.includes(word);
}

/** The bank entry whose keywords the topic text holds, or nothing when no entry fits. */
export function findPrepTopic(topic: string, subjectZh = ""): PrepTopic | undefined {
  const text = topic.trim().toLowerCase();
  if (!text) return undefined;
  const held = TOPICS.filter((entry) => entry.keywords.some((keyword) => holds(text, keyword)));
  // A topic worded the same in two subjects ("Reading comprehension") belongs to the class's own
  // subject. An entry filed under another subject is not this class's topic, so the tool composes
  // a general answer from the topic instead. With no subject given, the first match is used.
  return subjectZh ? held.find((entry) => entry.subject === subjectZh) : held[0];
}

/** What an offline answer is composed from: the topic, the class's subject and stage, and what the bank holds. */
export interface PrepFacts {
  topic: string;
  subjectZh: string;
  stage: string;
  gradeLevel: number;
  notes: string;
  entry?: PrepTopic;
}

/** Read the parts of a payload every prep tool is given, so that a malformed one cannot throw. */
export function prepFacts(p: {
  topic?: unknown;
  subjectZh?: unknown;
  stage?: unknown;
  gradeLevel?: unknown;
  notes?: unknown;
}): PrepFacts {
  const topic = asString(p.topic, "本课主题").trim() || "本课主题";
  return {
    topic,
    subjectZh: asString(p.subjectZh, "本学科").trim() || "本学科",
    stage: asString(p.stage, "小学").trim() || "小学",
    gradeLevel: Math.max(1, Math.round(asNumber(p.gradeLevel, 5))),
    notes: asString(p.notes).trim(),
    entry: findPrepTopic(topic, asString(p.subjectZh, "本学科").trim()),
  };
}

/**
 * The tail of a prep draft's check note: what the offline provider could and
 * could not do, and the sentence every draft carries.
 */
export function prepNote(facts: PrepFacts, what: string): string {
  return note(
    what,
    facts.entry
      ? `离线提供方按“${facts.entry.name}”这一主题的常见内容生成，请对照本班教材调整。`
      : `离线提供方没有收录“${facts.topic}”这个主题，草案是按主题名称拟的通用内容，请结合教材和本班实际修改。`,
    facts.notes ? "离线提供方无法使用您填写的备注。" : "",
    DRAFT_NOTE,
  );
}

/** The other subjects a topic connects to when the bank does not hold the topic. */
const SUBJECT_LINKS: Record<string, TopicLink[]> = {
  语文: [
    { subject: "历史", angle: "了解作品和作家的时代背景" },
    { subject: "艺术", angle: "用图画、音乐或表演表达读到的内容" },
  ],
  数学: [
    { subject: "科学", angle: "用数量关系描述观察到的现象" },
    { subject: "劳动", angle: "在真实任务中测量、估算和核算" },
  ],
  英语: [
    { subject: "语文", angle: "比较中英文表达方式的异同" },
    { subject: "道德与法治", angle: "理解不同文化背景下的交往方式" },
  ],
  科学: [
    { subject: "数学", angle: "测量、记录和分析数据" },
    { subject: "道德与法治", angle: "讨论技术与环境、他人生活的关系" },
  ],
  物理: [
    { subject: "数学", angle: "用图像和公式表达规律" },
    { subject: "劳动", angle: "认识日常工具和设备中的原理" },
  ],
  化学: [
    { subject: "生物学", angle: "物质变化与生命活动" },
    { subject: "劳动", angle: "材料、清洁与安全使用" },
  ],
  生物学: [
    { subject: "化学", angle: "物质与能量的变化" },
    { subject: "道德与法治", angle: "健康生活与生态责任" },
  ],
  历史: [
    { subject: "语文", angle: "阅读史料和叙述历史" },
    { subject: "地理", angle: "在地图上把事件放回具体的时空" },
  ],
  地理: [
    { subject: "历史", angle: "人地关系的变化" },
    { subject: "科学", angle: "自然现象的成因" },
  ],
  道德与法治: [
    { subject: "历史", angle: "用事实理解规则的形成" },
    { subject: "语文", angle: "讨论、辩论与表达观点" },
  ],
  信息科技: [
    { subject: "数学", angle: "算法与逻辑" },
    { subject: "道德与法治", angle: "信息社会责任" },
  ],
  艺术: [
    { subject: "语文", angle: "文学与图像的互相表达" },
    { subject: "历史", angle: "作品的时代背景" },
  ],
  体育与健康: [
    { subject: "生物学", angle: "身体如何工作" },
    { subject: "道德与法治", angle: "规则、团队与公平" },
  ],
  劳动: [
    { subject: "科学", angle: "工具和材料的原理" },
    { subject: "道德与法治", angle: "劳动中的责任与尊重" },
  ],
};

const DEFAULT_LINKS: TopicLink[] = [
  { subject: "信息科技", angle: "检索、辨别和整理资料" },
  { subject: "劳动", angle: "把所学用在真实任务中" },
];

/**
 * Two other subjects a topic connects to, neither of them the class's own.
 * When the topic's own list names the class's subject, the links of that
 * subject fill the gap.
 */
export function prepLinks(facts: PrepFacts): TopicLink[] {
  const own = facts.subjectZh;
  const links = (facts.entry?.links ?? SUBJECT_LINKS[own] ?? DEFAULT_LINKS).filter((link) => link.subject !== own);
  for (const link of [...(SUBJECT_LINKS[own] ?? []), ...DEFAULT_LINKS]) {
    if (links.length >= 2) break;
    if (link.subject !== own && !links.some((chosen) => chosen.subject === link.subject)) links.push(link);
  }
  return links;
}

/** A sentence, with a full stop when it does not already end in one. */
export function sentence(text: string): string {
  return /[。？！…”]$/.test(text) ? text : `${text}。`;
}

/** How many words of a length a text shares with the topic. */
function shared(topic: string, text: string, length: number): number {
  const words = new Set<string>();
  for (let i = 0; i + length <= topic.length; i += 1) words.add(topic.slice(i, i + length));
  let count = 0;
  for (const word of words) if (text.includes(word)) count += 1;
  return count;
}

/**
 * The items of a list that mention the topic, closest first, so that a tool
 * about one lesson leads with what that lesson is about. A longer word in
 * common wins: a lesson on the reflection of light takes the point about
 * reflection and leaves out the one about refraction, which shares only
 * "light". When no item mentions the topic the whole list is returned in
 * its own order.
 */
export function aboutTopic<T>(topic: string, items: readonly T[], text: (item: T) => string): T[] {
  for (const length of [3, 2]) {
    const scored = items.map((item, index) => ({ item, index, score: shared(topic, text(item), length) }));
    const matched = scored.filter((entry) => entry.score > 0);
    if (matched.length > 0) {
      return matched.sort((a, b) => b.score - a.score || a.index - b.index).map((entry) => entry.item);
    }
  }
  return [...items];
}

/** A task chain for a topic the bank does not hold. */
export function generalTaskChain(topic: string): TopicTask[] {
  return [
    { task: `观察和举例，初步认识${topic}`, product: "观察记录" },
    { task: `围绕${topic}完成针对性练习并订正`, product: "练习和订正" },
    { task: `把${topic}用到一个新的情境中`, product: "一份作品或解题过程" },
  ];
}

/** The difficulties of a topic the bank does not hold. */
export function generalDifficulties(topic: string): TopicDifficulty[] {
  return [
    {
      difficulty: `理解“${topic}”的核心概念`,
      strategy: "用直观例子和反例对比，让概念落在具体事物上",
      activity: `让学生举出两个属于“${topic}”和不属于“${topic}”的例子，并说明理由`,
    },
    {
      difficulty: `把“${topic}”用到新的情境中`,
      strategy: "先示范一道，再放手让学生独立完成并说明思路",
      activity: `出示一道与“${topic}”有关的新问题，要求学生先说思路再动笔`,
    },
  ];
}
