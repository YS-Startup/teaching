/**
 * The bank the offline answers of this area draw on: the homework topics a
 * primary or junior teacher most often types, in Chinese or in English. A
 * topic tool looks its topic up here; when nothing matches it composes a
 * general answer from the topic itself and says so in the check note.
 *
 * Everything here is plain data. The tasks, the numbers and the answers are
 * the ordinary content of a Chinese classroom, written to be checked by the
 * teacher who uses the draft: nothing about a poem, a custom or a scientific
 * principle is offered as settled.
 */

export interface BankVariant {
  prompt: string;
  /** What was changed from the question the teacher typed. */
  change: string;
  answer: string;
  steps: string[];
  /** 基础, 提高 or 拓展. */
  level: string;
}

export interface BankCause {
  /** One of the kinds 错题归因 names. */
  kind: string;
  /** What this kind of error looks like in a student's work. */
  sign: string;
  /** What to look for in the working to confirm it. */
  look: string;
}

export interface HomeworkTopic {
  /** What the teacher types, in Chinese or in English. */
  match: RegExp;
  /** What a question on this topic looks like when the topic's name is not in it. */
  question: RegExp;
  /** True for the entry whose question pattern holds words that belong to many subjects ("多少", "一共"). */
  generic?: boolean;
  /** The knowledge point, in Chinese. */
  name: string;
  /** Tasks every student does. */
  basic: string[];
  /** Tasks most students do. */
  intermediate: string[];
  /** Optional tasks. */
  extension: string[];
  /** How the three sets of tasks are assessed. */
  assessment: string;
  /** One line of homework for each day, Monday to Friday. */
  week: { content: string; minutes: number }[];
  /** Varied versions of a question on this topic, with answers and steps. */
  variants: BankVariant[];
  /** What to teach again when wrong answers are common. */
  reteach: string[];
  /** What to do after the correction. */
  followUp: string[];
  /** The error this topic most often produces. */
  commonError: BankCause;
}

export const HOMEWORK_TOPICS: HomeworkTopic[] = [
  {
    match: /分数|fraction/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /\d\s*\/\s*\d/,
    name: "分数的通分与加减",
    basic: [
      "把 1/2、1/3、1/4 分别化成分母是 12 的分数，写出过程。",
      "计算 1/2 + 1/4，写出通分和相加的每一步。",
      "计算 3/4 − 1/4，并把结果化成最简分数。",
    ],
    intermediate: [
      "计算 2/3 + 1/4，写出通分、相加和化简的过程。",
      "比较 1/2 + 1/3 与 2/3 的大小，先算再说明理由。",
      "一根绳子长 1 米，先用去 1/4 米，再用去 1/2 米，还剩多少米？写出列式和过程。",
    ],
    extension: [
      "自己编一道异分母分数加法题和一道减法题，交换给同学做，并帮同学批改。",
      "用画图或折纸说明为什么 1/2 + 1/3 不等于 2/5。",
    ],
    assessment: "基础题看通分是否正确、过程是否写全；提高题看能否把结果化简到最简分数、列式是否正确；拓展题看能否把道理说清楚。",
    week: [
      { content: "通分练习：把几组异分母分数化成同分母分数。", minutes: 10 },
      { content: "异分母分数加法 3 道，写出过程。", minutes: 12 },
      { content: "异分母分数减法 3 道，结果化简。", minutes: 12 },
      { content: "一道分数应用题，画图并写出列式。", minutes: 15 },
      { content: "订正本周错题，并把一道题讲给家人听。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "计算 1/3 + 1/6，写出过程。",
        change: "换成公分母更小的一组数据",
        answer: "1/2",
        steps: ["1/3 = 2/6。", "2/6 + 1/6 = 3/6 = 1/2。"],
        level: "基础",
      },
      {
        prompt: "计算 2/3 + 1/4，写出过程。",
        change: "把分母换成互质的两个数，需要重新找公分母",
        answer: "11/12",
        steps: ["3 和 4 的最小公倍数是 12。", "2/3 = 8/12，1/4 = 3/12。", "8/12 + 3/12 = 11/12。"],
        level: "提高",
      },
      {
        prompt: "一杯水有 3/4 升，喝掉 1/3 升，还剩多少升？写出列式和过程。",
        change: "把计算题换成需要列式的应用题，并要求写出单位",
        answer: "5/12 升",
        steps: ["3/4 = 9/12，1/3 = 4/12。", "9/12 − 4/12 = 5/12（升）。", "答：还剩 5/12 升。"],
        level: "提高",
      },
    ],
    reteach: [
      "再讲一遍通分：先找两个分母的最小公倍数，再把两个分数化成同分母。",
      "用画图或折纸演示 1/2 + 1/4，让学生看到分数单位相同才能相加。",
    ],
    followUp: ["订正后再做两道同类型的题。", "下节课用两道题当堂检查，看通分是否过关。"],
    commonError: {
      kind: "知识性错误",
      sign: "没有把异分母分数化成同分母分数，把分子和分母分别相加",
      look: "看草稿里有没有先通分；如果直接写成（分子相加）/（分母相加），就属于这一类",
    },
  },
  {
    match: /小数|decimal/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /\d+\.\d+/,
    name: "小数的意义与四则运算",
    basic: [
      "写出 0.7、0.35、1.2 的读法，并说明每个数位表示什么。",
      "计算 3.6 + 2.48，写出竖式并对齐小数点。",
      "计算 4.5 − 1.8，写出竖式。",
    ],
    intermediate: [
      "计算 2.5 × 0.4，写出过程，并说明积有几位小数。",
      "计算 7.2 ÷ 0.9，并说明除数是小数时怎样把它变成整数。",
      "一根彩带长 2.4 米，平均剪成 6 段，每段长多少米？写出列式和答案。",
    ],
    extension: [
      "记录三种商品的单价和数量，算出哪种最划算，并说明比较的方法。",
      "自己编一道需要进位或退位的小数加减题，给出答案并说明易错点。",
    ],
    assessment: "基础题看小数点是否对齐、读法是否正确；提高题看算理是否说得出、列式是否正确；拓展题看能否把方法讲清楚。",
    week: [
      { content: "小数的读写：说出每个数位表示什么。", minutes: 10 },
      { content: "小数加减法 4 道，列竖式。", minutes: 12 },
      { content: "小数乘法 3 道，写出过程。", minutes: 12 },
      { content: "小数除法 2 道，并验算。", minutes: 15 },
      { content: "订正本周错题，讲一道题给家人听。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "计算 3.6 + 2.48。",
        change: "把数据换成需要进位的一组",
        answer: "6.08",
        steps: ["小数点对齐：3.60 + 2.48。", "百分位 0 + 8 = 8；十分位 6 + 4 = 10，写 0 进 1；个位 3 + 2 + 1 = 6。", "结果是 6.08。"],
        level: "基础",
      },
      {
        prompt: "计算 4.5 − 1.8。",
        change: "把加法换成需要退位的减法",
        answer: "2.7",
        steps: ["小数点对齐：4.5 − 1.8。", "十分位 5 − 8 不够减，向个位借 1：15 − 8 = 7。", "个位 3 − 1 = 2，结果是 2.7。"],
        level: "基础",
      },
      {
        prompt: "计算 2.5 × 0.4。",
        change: "把加减法换成乘法，考查积的小数位数",
        answer: "1",
        steps: ["先按整数算：25 × 4 = 100。", "两个因数一共有两位小数，积也是两位小数：1.00。", "化简后是 1。"],
        level: "提高",
      },
    ],
    reteach: [
      "再讲一遍小数点对齐：加减法要把相同数位对齐。",
      "用元、角、分或米、分米做单位，帮学生看清每个数位表示多少。",
    ],
    followUp: ["订正后做两道同类题，重点检查小数点的位置。", "下节课用一道竖式题当堂检查。"],
    commonError: {
      kind: "计算失误",
      sign: "小数点没有对齐，或忘记点小数点",
      look: "看竖式里的小数点是否对齐、积的小数位数是否数对",
    },
  },
  {
    match: /方程|equation/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /方程|(?<![A-Za-z])[xX]\s*[+\-=×÷]|(?<![A-Za-z])[xX]\s*\d/,
    name: "简易方程",
    basic: [
      "解方程 2x + 3 = 11，写出每一步。",
      "解方程 3x = 21，写出过程。",
      "把“比 a 多 5 的数是 12”写成方程，并解出来。",
    ],
    intermediate: [
      "解方程 4x − 2 = 10，写出移项和合并同类项的过程。",
      "列方程解应用题：果园里有苹果树 x 棵，梨树比苹果树多 12 棵，两种树共 48 棵，求 x。",
      "检验 x = 5 是不是方程 2x + 4 = 14 的解，并写出检验过程。",
    ],
    extension: [
      "自己编一道两步方程的应用题，交换给同学做，并批改。",
      "说明为什么解方程时两边要同时做同样的运算，用天平或例子说明。",
    ],
    assessment: "基础题看每一步是否写全、是否两边同时做同样的运算；提高题看设未知数和等量关系是否写清楚；拓展题看能否把道理说清楚。",
    week: [
      { content: "解一步方程 4 道，写出过程。", minutes: 10 },
      { content: "解两步方程 3 道，写出移项过程。", minutes: 12 },
      { content: "列方程解一道应用题，写出等量关系。", minutes: 15 },
      { content: "方程的检验练习 2 道。", minutes: 10 },
      { content: "订正本周错题，讲一道题给家人听。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "解方程 2x + 3 = 11。",
        change: "把常数换成需要先减再除的一组",
        answer: "x = 4",
        steps: ["两边同时减 3：2x = 8。", "两边同时除以 2：x = 4。", "检验：2 × 4 + 3 = 11，成立。"],
        level: "基础",
      },
      {
        prompt: "解方程 5x − 4 = 21。",
        change: "把加法换成减法，考查先移项的顺序",
        answer: "x = 5",
        steps: ["两边同时加 4：5x = 25。", "两边同时除以 5：x = 5。", "检验：5 × 5 − 4 = 21，成立。"],
        level: "基础",
      },
      {
        prompt: "解方程 3(x + 2) = 21，并检验。",
        change: "加上括号，考查去括号的顺序",
        answer: "x = 5",
        steps: ["去括号：3x + 6 = 21。", "两边同时减 6：3x = 15。", "两边同时除以 3：x = 5。检验：3 × (5 + 2) = 21，成立。"],
        level: "拓展",
      },
    ],
    reteach: [
      "再讲一遍等式的性质：两边同时加、减、乘、除同一个数（除数不为 0），等式仍然成立。",
      "用天平演示移项，让学生说出每一步为什么这样做。",
    ],
    followUp: ["订正时要求写出每一步，并做一次检验。", "下节课用一道两步方程当堂检查。"],
    commonError: {
      kind: "方法性错误",
      sign: "移项时忘记变号，或没有先把常数项处理掉",
      look: "看每一步是否两边同时做同样的运算、移项是否变号",
    },
  },
  {
    match: /面积|周长|几何|图形|长方形|正方形|三角形|圆|area|perimeter|geometry|rectangle|triangle|circle/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /周长|面积|长方形|正方形|三角形|平方/,
    name: "平面图形的周长与面积",
    basic: [
      "量出数学书封面的长和宽，计算它的周长和面积。",
      "一个长方形长 6 厘米、宽 4 厘米，求它的周长和面积。",
      "画一个边长 3 厘米的正方形，并写出它的面积。",
    ],
    intermediate: [
      "一个长方形花坛的周长是 24 米，长是 8 米，求它的面积。",
      "把一个长 10 厘米、宽 6 厘米的长方形剪成两个完全相同的三角形，每个三角形的面积是多少？",
      "在方格纸上画一个面积是 12 平方厘米的图形（每格 1 平方厘米），并写出计算过程。",
    ],
    extension: [
      "用一根 24 厘米长的铁丝围成长方形，围出面积最大的一种，并说明是怎么找的。",
      "测量家里一个房间的长和宽，估算它的面积，并说明估算的方法。",
    ],
    assessment: "基础题看公式是否用对、单位是否写全；提高题看能否由周长倒推边长、是否画图说明；拓展题看能否说出思路。",
    week: [
      { content: "长方形和正方形的周长练习 3 道。", minutes: 10 },
      { content: "面积计算 3 道，写出公式和单位。", minutes: 12 },
      { content: "由周长求面积的应用题 1 道。", minutes: 15 },
      { content: "在方格纸上画图形并求面积。", minutes: 12 },
      { content: "订正本周错题，讲一道题给家人听。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "一个长方形长 6 厘米、宽 4 厘米，求它的面积。",
        change: "把已知的长和宽换一组数据",
        answer: "24 平方厘米",
        steps: ["长方形的面积 = 长 × 宽。", "6 × 4 = 24（平方厘米）。", "答：面积是 24 平方厘米。"],
        level: "基础",
      },
      {
        prompt: "一个长方形的周长是 24 厘米，长是 8 厘米，求它的面积。",
        change: "把已知面积改成已知周长，需要先倒推宽",
        answer: "32 平方厘米",
        steps: ["长 + 宽 = 24 ÷ 2 = 12（厘米）。", "宽 = 12 − 8 = 4（厘米）。", "面积 = 8 × 4 = 32（平方厘米）。"],
        level: "提高",
      },
      {
        prompt: "一个正方形的周长是 20 厘米，求它的面积。",
        change: "把长方形换成正方形，考查先求边长",
        answer: "25 平方厘米",
        steps: ["正方形的边长 = 20 ÷ 4 = 5（厘米）。", "面积 = 5 × 5 = 25（平方厘米）。", "答：面积是 25 平方厘米。"],
        level: "提高",
      },
    ],
    reteach: [
      "再讲一遍周长和面积的区别：周长是绕一圈的长度，面积是面的大小。",
      "让学生在方格纸上数格子，把数出来的结果和“面积 = 长 × 宽”对上。",
    ],
    followUp: ["订正时要求写出公式和单位。", "下节课用一道由周长求面积的题当堂检查。"],
    commonError: {
      kind: "知识性错误",
      sign: "把周长公式和面积公式混用，或漏写面积单位",
      look: "看列式用的是哪个公式、结果有没有写“平方厘米”这类单位",
    },
  },
  {
    match: /应用题|解决问题|word problem/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /应用题|一共|还剩|多少|几倍/,
    generic: true,
    name: "解决问题（应用题）",
    basic: [
      "读题后先圈出已知条件和问题，再写出数量关系。",
      "小明有 24 张贴纸，送给弟弟 8 张，还剩多少张？写出列式和答案。",
      "一辆车每小时行 60 千米，3 小时行多少千米？写出列式和答案。",
    ],
    intermediate: [
      "学校买来 4 箱粉笔，每箱 25 盒，用去 60 盒，还剩多少盒？写出分步列式。",
      "用线段图表示“比…多”或“比…少”的数量关系，再列式解答。",
      "一道题有多种解法时，写出两种解法，并说明它们为什么相等。",
    ],
    extension: [
      "自己编一道两步计算的应用题，并写出解答过程和检验方法。",
      "把一道应用题的条件改一改，使它变成另一道题，并解出来。",
    ],
    assessment: "基础题看是否读清条件、列式和单位是否正确；提高题看数量关系是否画清或写清；拓展题看能否自己编题并检验。",
    week: [
      { content: "读题训练：圈条件、找问题，写出数量关系。", minutes: 10 },
      { content: "一步应用题 3 道，写出列式和答案。", minutes: 12 },
      { content: "两步应用题 2 道，画线段图。", minutes: 15 },
      { content: "一题多解 1 道，写出两种解法。", minutes: 12 },
      { content: "订正本周错题，讲一道题给家人听。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "小明有 24 张贴纸，又买来 8 张，现在有多少张？",
        change: "把“送给”换成“又买来”，数量关系由减法变成加法",
        answer: "32 张",
        steps: ["数量关系：原有的 + 又买来的 = 现在的。", "24 + 8 = 32（张）。", "答：现在有 32 张。"],
        level: "基础",
      },
      {
        prompt: "一辆车每小时行 60 千米，要行 240 千米需要几小时？",
        change: "把求路程改成求时间，条件里补上总路程",
        answer: "4 小时",
        steps: ["路程 = 速度 × 时间，所以时间 = 路程 ÷ 速度。", "240 ÷ 60 = 4（小时）。", "答：需要 4 小时。"],
        level: "提高",
      },
      {
        prompt: "一根绳子长 20 米，第一次用去一半，第二次用去 4 米，还剩多少米？",
        change: "加上“一半”这样的隐含条件，考查是否读清题意",
        answer: "6 米",
        steps: ["第一次用去：20 ÷ 2 = 10（米）。", "两次共用去：10 + 4 = 14（米）。", "还剩：20 − 14 = 6（米）。"],
        level: "拓展",
      },
    ],
    reteach: [
      "教学生读题三步：圈出已知条件、找到问题、写出数量关系，再动笔列式。",
      "用线段图把“比…多”“比…少”“一半”这类条件画出来。",
    ],
    followUp: ["订正时要求先画图或写出数量关系，再列式。", "下节课用一道两步应用题当堂检查。"],
    commonError: {
      kind: "审题失误",
      sign: "漏看条件或看错问题，把“比…多”看成“比…少”",
      look: "看学生有没有圈出条件、画线段图，列式里的数量关系是否与题意一致",
    },
  },
  {
    match: /生态系统|食物链|生态|ecosystem|food chain/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /食物链|生产者|消费者|分解者|生态系统|食物网/,
    name: "生态系统与食物链",
    basic: [
      "把“草→兔→鹰”这条食物链写完整，并说出谁是生产者。",
      "写出一条自己知道的食物链，并标出每个环节。",
      "说出什么是分解者，并举一个例子。",
    ],
    intermediate: [
      "画出一条食物网（至少三条食物链），用箭头表示能量流动的方向。",
      "如果生产者大量减少，食物链上其他生物会怎样？写出判断和理由。",
      "举例说明人类活动对生态系统的影响，并提出一条保护建议。",
    ],
    extension: [
      "调查学校或家附近的一小块绿地，记录其中的生物和它们之间的关系，写成一份小报告。",
      "设计一个“保护校园生物多样性”的行动方案，写出三条具体措施。",
    ],
    assessment: "基础题看食物链是否写对、箭头方向是否正确；提高题看能否说出理由；拓展题看观察记录是否真实、建议是否具体。",
    week: [
      { content: "复习食物链的组成，写出两条食物链。", minutes: 10 },
      { content: "画食物网，标出箭头方向。", minutes: 15 },
      { content: "阅读一段关于生态系统的材料，回答两个问题。", minutes: 15 },
      { content: "写一条保护生态环境的建议。", minutes: 10 },
      { content: "订正本周错题，把一条食物链讲给家人听。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "在“水稻→蝗虫→青蛙→蛇”这条食物链中，谁是生产者？",
        change: "把食物链换成环节更多的另一条",
        answer: "水稻",
        steps: ["生产者是能自己制造有机物的生物。", "在这条食物链中，水稻是生产者。"],
        level: "基础",
      },
      {
        prompt: "如果生产者消失，食物链上其他生物会怎样？说明理由。",
        change: "把“减少”改成“消失”，要求说明原因",
        answer: "其他生物会因缺少能量来源而减少，食物链会遭到破坏",
        steps: ["其他生物直接或间接以生产者为食。", "生产者消失后，能量来源中断。", "所以消费者会减少，食物链被破坏。"],
        level: "提高",
      },
      {
        prompt: "写出一条包含四个环节的食物链，并说明箭头表示什么。",
        change: "把三个环节改成四个环节，并要求解释箭头方向",
        answer: "如：草→蝗虫→青蛙→蛇；箭头指向捕食者，表示能量流动的方向",
        steps: ["食物链从生产者开始。", "箭头从被吃的一方指向吃它的一方。", "所以能量沿着食物链逐级流动。"],
        level: "拓展",
      },
    ],
    reteach: [
      "再讲一遍食物链的写法：箭头从被吃的生物指向吃它的生物。",
      "用校园或公园里的例子说明生产者、消费者和分解者。",
    ],
    followUp: ["订正后让学生重画一条食物链，并说出箭头方向的理由。", "下节课用一道食物网题当堂检查。"],
    commonError: {
      kind: "知识性错误",
      sign: "食物链的箭头方向写反，或把分解者写进了食物链",
      look: "看箭头是否从被吃的生物指向吃它的生物，分解者有没有被写进食物链",
    },
  },
  {
    match: /物态|三态|熔化|凝固|汽化|液化|蒸发|凝结|state of matter|melting|evaporat/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /熔化|凝固|汽化|液化|蒸发|水蒸气|结冰|融化/,
    name: "物质的三态与物态变化",
    basic: [
      "说出冰、水、水蒸气分别是什么状态，并各举一个例子。",
      "把“熔化、凝固、汽化、液化”和对应的现象连起来。",
      "写出水结冰和冰融化时温度的变化情况。",
    ],
    intermediate: [
      "解释为什么夏天从冰箱里拿出的饮料瓶外壁会出现水珠。",
      "比较蒸发和沸腾的相同点和不同点，写成一张小表。",
      "举例说明物态变化在生活中的应用，至少两例。",
    ],
    extension: [
      "设计一个让水更快蒸发的小实验，写出实验步骤、改变的条件和观察记录。",
      "查阅资料，说明云和雨是怎样形成的，并用物态变化解释。",
    ],
    assessment: "基础题看概念是否记清、例子是否恰当；提高题看能否用物态变化解释生活现象；拓展题看实验是否只改变一个条件、记录是否真实。",
    week: [
      { content: "复习三态和几个物态变化的名称。", minutes: 10 },
      { content: "生活现象解释 2 题，写出物态变化名称。", minutes: 12 },
      { content: "蒸发和沸腾的比较表。", minutes: 12 },
      { content: "阅读一段物态变化的材料，回答两个问题。", minutes: 15 },
      { content: "订正本周错题，讲一个生活现象给家人听。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "水结成冰属于什么物态变化？",
        change: "把“融化”换成“凝固”，考查相反的过程",
        answer: "凝固",
        steps: ["物质从液态变成固态。", "水结成冰属于凝固。"],
        level: "基础",
      },
      {
        prompt: "夏天从冰箱里拿出的饮料瓶外壁为什么会出现水珠？",
        change: "把现象解释改成需要写出物态变化名称和原因",
        answer: "空气中的水蒸气遇冷液化成小水珠",
        steps: ["瓶壁温度低。", "空气中的水蒸气遇到冷的瓶壁。", "水蒸气液化成小水珠，附在瓶壁上。"],
        level: "提高",
      },
      {
        prompt: "设计一个让水更快蒸发的小实验，写出步骤和观察记录。",
        change: "把解释题改成实验设计题，要求只改变一个条件",
        answer: "例如：把同样多的水分别放在敞口盘和带盖的杯子里，放在同一处，记录哪一份先干",
        steps: ["取两个相同的容器，装同样多的水。", "一个敞口、一个盖上盖子，其他条件相同。", "每天同一时间观察并记录。"],
        level: "拓展",
      },
    ],
    reteach: [
      "再讲一遍几个物态变化：熔化、凝固、汽化、液化、升华、凝华，并各配一个生活例子。",
      "用水的三态循环图帮助学生把现象和名称对上。",
    ],
    followUp: ["订正时要求写出物态变化名称和判断理由。", "下节课用两个生活现象当堂检查。"],
    commonError: {
      kind: "知识性错误",
      sign: "把汽化和液化、熔化和凝固弄混",
      look: "看学生写的物态变化名称与现象的方向是否一致（从什么态变成什么态）",
    },
  },
  {
    match: /电路|电流|电压|串联|并联|circuit|current|voltage/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /电路|灯泡|开关|电源|串联|并联|电流|电压/,
    name: "电路与电流",
    basic: [
      "画出一个简单电路图，标出电源、开关、灯泡和导线。",
      "说出串联电路和并联电路的区别。",
      "判断通路、断路和短路中哪种能让灯泡发光，并说明理由。",
    ],
    intermediate: [
      "一个开关控制两盏灯，画出两种不同的接法，并说明各自的特点。",
      "如果电路中有一盏灯坏了，串联和并联时其他灯会怎样？写出判断和理由。",
      "用电流表测电流时应该怎样连接？写出操作要点。",
    ],
    extension: [
      "设计一个“楼道灯”电路（两个开关都能控制同一盏灯），画出电路图并说明原理。",
      "调查家里一个用电器的额定功率，估算它每天的耗电量，并说明估算方法。",
    ],
    assessment: "基础题看电路图是否规范、判断是否正确；提高题看能否说明理由；拓展题看设计是否可行、是否注意安全。",
    week: [
      { content: "复习电路的组成，画一个简单电路图。", minutes: 10 },
      { content: "串联和并联的比较，列表说明。", minutes: 12 },
      { content: "通路、断路、短路的判断 3 题。", minutes: 12 },
      { content: "设计一个两开关控制一盏灯的电路。", minutes: 15 },
      { content: "订正本周错题，讲一个安全用电常识给家人听。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "把导线直接连在电源两端，灯泡会怎样？说明理由。",
        change: "把现象判断改成短路判断，并要求说明理由",
        answer: "灯泡不亮，电源可能被损坏",
        steps: ["电流会走电阻最小的路径。", "导线直接连在电源两端，电流不经过灯泡。", "这就是短路，灯泡不亮，还可能损坏电源。"],
        level: "基础",
      },
      {
        prompt: "两盏灯并联时，如果其中一盏坏了，另一盏会怎样？",
        change: "把串联改成并联，考查两种接法的区别",
        answer: "另一盏仍然亮",
        steps: ["并联电路中各支路互不影响。", "一盏灯坏了，只影响它所在的支路。", "所以另一盏灯仍然亮。"],
        level: "提高",
      },
      {
        prompt: "设计一个两个开关都能控制同一盏灯的电路（楼道灯），画出电路图。",
        change: "把单开关控制改成双开关控制，考查迁移",
        answer: "两只单刀双掷开关分别接在灯的两端，两条导线交叉相连",
        steps: ["把两只开关分别装在灯的两侧。", "每只开关的两个接线柱分别连到另一只开关的两个接线柱。", "拨动任一开关都能改变电路的通断。"],
        level: "拓展",
      },
    ],
    reteach: [
      "再讲一遍通路、断路和短路的区别，用实物或动画演示。",
      "让学生自己连一次串联和并联电路，观察一盏灯坏了以后的情况。",
    ],
    followUp: ["订正时要求重画电路图并说明理由。", "下节课用一道电路判断题当堂检查。"],
    commonError: {
      kind: "知识性错误",
      sign: "把短路和断路弄混，或电路图中的电流路径画错",
      look: "看电路图里有没有一条不经过用电器、直接回到电源的路径",
    },
  },
  {
    match: /中心思想|主要内容|概括|阅读理解|main idea|comprehension/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /中心思想|主要内容|概括|这段话|短文|中心句/,
    name: "把握文章的主要内容",
    basic: [
      "读一段话，用一句话说出这段话主要写了什么。",
      "给一段话拟一个标题，并说出理由。",
      "找出段落中的中心句，并抄下来。",
    ],
    intermediate: [
      "读一篇短文，用“谁 + 做了什么 + 结果怎样”的方法概括主要内容。",
      "比较两段话的中心句，说明它们在文中的位置有什么不同。",
      "读一篇短文后，写出两个细节分别说明了什么。",
    ],
    extension: [
      "读一篇短文，写出主要内容，并提出一个值得讨论的问题。",
      "把一篇短文的主要内容缩写成三句话，并说明取舍了哪些内容。",
    ],
    assessment: "基础题看能否用一句话说出主要意思；提高题看概括是否完整、有没有超出原文；拓展题看问题是否有价值、取舍是否合理。",
    week: [
      { content: "读一段话，写出一句话概括。", minutes: 10 },
      { content: "给短文拟标题，并说明理由。", minutes: 10 },
      { content: "用“谁 + 做了什么 + 结果怎样”概括一篇短文。", minutes: 15 },
      { content: "找出中心句，并说明它在文中的作用。", minutes: 12 },
      { content: "订正本周错题，把一篇短文的主要内容讲给家人听。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "读下面这段话，给它拟一个标题，并说明理由。",
        change: "把“概括”换成“拟标题”，考查能否抓住中心",
        answer: "标题要能概括全段的主要意思",
        steps: ["先找出中心句。", "再看中心句说的是谁、做了什么。", "用简短的词组作标题。"],
        level: "基础",
      },
      {
        prompt: "读一篇短文，用“谁 + 做了什么 + 结果怎样”概括主要内容。",
        change: "把自由概括换成有固定句式的概括，降低难度",
        answer: "一句话里包含人物、事情和结果",
        steps: ["找出主要人物。", "找出他做了什么。", "补上结果，合成一句话。"],
        level: "提高",
      },
      {
        prompt: "把一篇短文的主要内容缩写成三句话，并说明取舍了哪些内容。",
        change: "把概括改成缩写，并要求说明取舍",
        answer: "三句话分别写起因、经过和结果，删去次要细节",
        steps: ["先列出主要事件。", "把细节合并或删去。", "用三句话连起来，并说明删去了什么。"],
        level: "拓展",
      },
    ],
    reteach: [
      "教学生找中心句：看段首、段尾和反复出现的词。",
      "用“谁 + 做了什么 + 结果怎样”的句式练习概括。",
    ],
    followUp: ["订正时要求在原文上画出中心句。", "下节课用一段新的话当堂检查概括。"],
    commonError: {
      kind: "审题失误",
      sign: "把概括写成了复述细节，或把问题要求的范围看错",
      look: "看学生的答案是否只写了某一句细节，而没有概括全段",
    },
  },
  {
    match: /字词|词语|生字|近义词|反义词|多音字|词汇|vocabulary|spelling/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /近义词|反义词|多音字|注音|组词|造句|词语/,
    name: "字词积累",
    basic: [
      "给本课生字注音，并各组一个词。",
      "写出 5 个近义词和 5 个反义词。",
      "把词语补充完整，并用其中一个词造句。",
    ],
    intermediate: [
      "辨析一组近义词（如“忽然”和“突然”），各造一个句子。",
      "找出本课的多音字，写出不同读音和对应的词语。",
      "用“有的…有的…有的…”写一句话，描写一种景物。",
    ],
    extension: [
      "从本课中选 5 个好词，写一段话把它们连起来。",
      "整理一份“易错字”小卡片，写出字形、读音和易错点。",
    ],
    assessment: "基础题看读音、字形是否正确；提高题看近义词辨析和多音字是否用对；拓展题看词语是否用得恰当。",
    week: [
      { content: "生字注音和组词。", minutes: 10 },
      { content: "近义词、反义词各 5 个。", minutes: 10 },
      { content: "多音字辨析 3 组。", minutes: 12 },
      { content: "用一组词语写一段话。", minutes: 15 },
      { content: "订正本周错字，每个错字写两遍。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "给“假”注音，并各组一个词。",
        change: "把多音字换成另一个常见多音字",
        answer: "jiǎ（假如）、jià（放假）",
        steps: ["“假”在“假如”里读 jiǎ。", "“假”在“放假”里读 jià。", "同一个字在不同词里读音不同。"],
        level: "基础",
      },
      {
        prompt: "辨析“忽然”和“突然”，各造一个句子。",
        change: "把近义词辨析换成另一组",
        answer: "“忽然”侧重来得快，“突然”侧重出乎意料",
        steps: ["先看两个词的意思差别。", "再各写一个句子。", "读一读，检查是否通顺。"],
        level: "提高",
      },
      {
        prompt: "从本课中选 5 个好词，写一段话把它们连起来。",
        change: "把单句练习改成段落练习，考查词语运用",
        answer: "一段话中 5 个词都用得恰当、意思连贯",
        steps: ["先选词，想好要写什么。", "把词连成一段话。", "读一遍，检查词语是否用得自然。"],
        level: "拓展",
      },
    ],
    reteach: [
      "把易错字按形近字、多音字、同音字分类再练一次。",
      "用“读准、看清、写对”三步检查字词。",
    ],
    followUp: ["订正时要求把错字在田字格里写两遍并组词。", "下节课用听写检查易错字。"],
    commonError: {
      kind: "习惯性错误",
      sign: "同音字、形近字写错，或多音字读错",
      look: "看错字是否属于形近字或同音字混淆，听写时是否漏写笔画",
    },
  },
  {
    match: /古诗|诗词|诗歌|poetry|poem|classical/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /古诗|诗句|诗人|这首诗/,
    name: "古诗词的朗读与理解",
    basic: [
      "把古诗朗读三遍，读准字音，注意停顿。",
      "借助注释，用自己的话说出诗句的意思。",
      "抄写古诗，注意字形和标点。",
    ],
    intermediate: [
      "找出诗中写到的景物，用自己的话描述画面。",
      "说说你从诗中体会到的情感，并说明是从哪一句读出来的。",
      "把古诗改写成一段话，注意不改变原意。",
    ],
    extension: [
      "收集同一诗人的另一首诗，比较两首诗写法上的不同。",
      "给古诗配一幅画或一段朗读录音，并写一句说明。",
    ],
    assessment: "基础题看读音、停顿和字形；提高题看是否借助注释说清意思、体会情感；拓展题看比较或改写是否恰当。",
    week: [
      { content: "朗读古诗，标出停顿。", minutes: 10 },
      { content: "借助注释说出诗句的意思。", minutes: 12 },
      { content: "找出诗中景物，描述画面。", minutes: 12 },
      { content: "体会情感，说出依据。", minutes: 12 },
      { content: "订正本周错题，把古诗背给家人听。", minutes: 8 },
    ],
    variants: [
      {
        prompt: "默写这首古诗，注意字形和标点。",
        change: "把朗读改成默写，考查字形",
        answer: "默写全诗，字形和标点正确",
        steps: ["先读熟。", "默写时注意易错字。", "写完对照原文检查一遍。"],
        level: "基础",
      },
      {
        prompt: "找出诗中写到的景物，用自己的话描述画面。",
        change: "把说诗句意思改成描述画面",
        answer: "用自己的话写出诗中景物的样子，不添加原文没有的内容",
        steps: ["先找出诗中写到的景物。", "想象它们的样子。", "连成一段话。"],
        level: "提高",
      },
      {
        prompt: "收集同一诗人的另一首诗，比较两首诗写法上的不同。",
        change: "把单首诗的学习改成比较阅读",
        answer: "写出两首诗在写景或抒情上的不同，并各举一句为例",
        steps: ["先读两首诗。", "分别找出写景或抒情的句子。", "比较异同并举例。"],
        level: "拓展",
      },
    ],
    reteach: [
      "教学生借助注释理解诗句，不确定的字词查字典。",
      "通过反复朗读体会情感，不要求学生背记赏析结论。",
    ],
    followUp: ["订正时要求把字词的意思查清楚并写在书上。", "下节课用朗读和默写检查。"],
    commonError: {
      kind: "知识性错误",
      sign: "字音、字义理解错误，或把注释里的意思记错",
      look: "看学生对关键字词的理解有没有注释或字典的依据",
    },
  },
  {
    match: /作文|写作|习作|essay|writing|composition/i,
    /** What a question on this topic looks like when the topic's name is not in it. */
    question: /习作|作文|写一段话|提纲|段落/,
    name: "习作",
    basic: [
      "把题目读两遍，写出这次习作要写什么、写给谁看。",
      "列出三个要写的内容，每个内容写一句话。",
      "写一段话，用上一两处学过的修辞或好词。",
    ],
    intermediate: [
      "把列出的内容连成一段话，注意句子通顺、标点正确。",
      "写完后自己读一遍，修改两处不通顺或重复的地方。",
      "给一段话加上开头和结尾，使它成为一篇完整的短文。",
    ],
    extension: [
      "把写好的内容誊写清楚，并给文章起一个题目。",
      "和同学交换习作，互相提出两条具体的修改建议。",
    ],
    assessment: "基础题看是否读清题目要求、内容是否切题；提高题看句子是否通顺、修改是否到位；拓展题看能否提出具体建议。",
    week: [
      { content: "读题，列出习作提纲。", minutes: 10 },
      { content: "写一段话（开头）。", minutes: 15 },
      { content: "写一段话（经过）。", minutes: 15 },
      { content: "写结尾，并通读修改。", minutes: 15 },
      { content: "誊写或朗读习作，请家人提一条建议。", minutes: 10 },
    ],
    variants: [
      {
        prompt: "读题目，列出这次习作的提纲。",
        change: "把审题换成列提纲，考查内容是否切题",
        answer: "写出三个要写的内容，每个内容一句话",
        steps: ["先看题目里的关键词。", "想好写什么事。", "按顺序列出三个内容。"],
        level: "基础",
      },
      {
        prompt: "读下面这段话，修改两处不通顺或重复的地方。",
        change: "把写一段话改成修改一段话",
        answer: "修改后句子通顺、标点正确，重复的词已经删去",
        steps: ["通读一遍。", "找出不通顺或重复的地方。", "改后再读一遍。"],
        level: "提高",
      },
      {
        prompt: "和同学交换习作，互相提出两条具体的修改建议。",
        change: "把自我修改改成同伴互评",
        answer: "两条建议都指出具体位置和改法",
        steps: ["先读同学的习作。", "找出写得好的地方和需要改的地方。", "用“第几段哪里可以怎么改”的方式写建议。"],
        level: "拓展",
      },
    ],
    reteach: [
      "教学生审题：圈出题目里的关键词，确定写什么、写给谁。",
      "用“先写什么、再写什么、最后写什么”的提纲帮助组织内容。",
    ],
    followUp: ["订正时要求先改后誊，保留修改痕迹。", "下节课用一段话练习修改。"],
    commonError: {
      kind: "审题失误",
      sign: "没有看清题目要求，写的内容偏离题目",
      look: "看习作内容与题目要求是否一致，有没有写出题目要求的人或事",
    },
  },
];

/** The bank entry a topic belongs to, or nothing when the bank does not hold it. */
export function findTopic(text: string): HomeworkTopic | undefined {
  return HOMEWORK_TOPICS.find((topic) => topic.match.test(text));
}

/**
 * The bank entry a question belongs to. A question rarely names its topic, so
 * this looks at what is printed in it: two fractions, a decimal, an unknown
 * in an equation, a word that belongs to the subject.
 */
export function findQuestion(text: string): HomeworkTopic | undefined {
  // A word that only one topic uses decides first. "多少" and "一共" belong to every word
  // problem and to many other questions, so the word-problem entry is the last resort.
  const specific = HOMEWORK_TOPICS.find((topic) => !topic.generic && (topic.match.test(text) || topic.question.test(text)));
  return specific ?? HOMEWORK_TOPICS.find((topic) => topic.match.test(text) || topic.question.test(text));
}
