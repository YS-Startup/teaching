/**
 * The holidays and themes a 假期实践作业 is usually set for, for the offline
 * answer of that tool. A task here is practice a child can do away from a
 * desk: it names a product and what good work looks like, and the safety
 * notes are the ordinary ones a Chinese school sends home. Nothing about a
 * custom is offered as settled; the check note says to verify it.
 */

export interface HolidayTask {
  task: string;
  product: string;
  criteria: string[];
  minutes: number;
}

export interface HolidayTheme {
  /** What the teacher types, in Chinese or in English. */
  match: RegExp;
  /** The holiday or theme, in Chinese. */
  name: string;
  tasks: HolidayTask[];
  safety: string[];
  familyNote: string;
}

export const HOLIDAY_THEMES: HolidayTheme[] = [
  {
    match: /春节|寒假|过年|spring festival|lunar new year|winter holiday/i,
    name: "春节与寒假",
    tasks: [
      {
        task: "和家人一起做一道年夜饭的菜，记录买菜、洗菜、做菜的步骤。",
        product: "一份步骤记录，或几张照片",
        criteria: ["步骤按顺序写清楚", "能说出这道菜是怎么做的", "用火、用刀时有家长在场"],
        minutes: 40,
      },
      {
        task: "采访一位长辈，请他讲一件过年的往事，写成一段话。",
        product: "一段采访记录",
        criteria: ["写清时间、人物和事情", "用自己的话转述，不添油加醋", "不写长辈的隐私"],
        minutes: 30,
      },
      {
        task: "用学过的数学给家里算一笔年货账：记录三种年货的单价和数量，算出总价。",
        product: "一张账单和算式",
        criteria: ["单价、数量和总价一一对应", "计算正确", "单位写全"],
        minutes: 25,
      },
    ],
    safety: [
      "用火、用刀、用电器时要有家长在场。",
      "燃放烟花爆竹要遵守当地规定，并请家长陪同。",
      "外出走亲访友时和家人同行，不去没有人的地方。",
    ],
    familyNote: "请家长帮孩子安排时间，不要把实践作业变成额外的书面负担；孩子做完后，请让他讲给您听。",
  },
  {
    match: /暑假|暑期|summer holiday|summer vacation/i,
    name: "暑假",
    tasks: [
      {
        task: "连续一周记录天气（晴、雨、气温），画成一张统计表或统计图。",
        product: "一张天气记录表或统计图",
        criteria: ["每天记录，不间断", "图表清楚，标明日期", "能说出这一周天气的特点"],
        minutes: 30,
      },
      {
        task: "学会一项家务（如做饭、洗衣、整理房间），连续做一周，并写下感受。",
        product: "一份家务记录和一段感受",
        criteria: ["连续做满一周", "做法写清楚", "感受真实，不抄别人的话"],
        minutes: 40,
      },
      {
        task: "读一本书，写出书中你最喜欢的一个情节，并说明理由。",
        product: "一段读书笔记",
        criteria: ["情节概括准确", "理由说得出来", "不整段抄原文"],
        minutes: 30,
      },
    ],
    safety: [
      "不要独自下河、下塘游泳；游泳要有家长陪同，并到正规场所。",
      "不要在无人看管的地方玩水、玩火。",
      "高温天气注意防暑，户外活动避开中午。",
      "用电、用气要有家长在场。",
    ],
    familyNote: "请和孩子一起定一个每天的实践时间；任务完成后请孩子讲给您听，不要替他做。",
  },
  {
    match: /国庆|national day/i,
    name: "国庆节",
    tasks: [
      {
        task: "和家人一起看一次升旗，或参观一处本地场馆，记录印象最深的一个细节。",
        product: "一段参观记录",
        criteria: ["写清时间、地点和看到的内容", "细节具体", "有自己的感受"],
        minutes: 40,
      },
      {
        task: "记录一次出行的路程和时间，算出平均速度或总用时。",
        product: "一张出行记录和算式",
        criteria: ["数据真实", "计算正确", "单位写全"],
        minutes: 25,
      },
    ],
    safety: ["外出注意交通安全，遵守交通规则。", "不去人群过于拥挤的地方，不与家人走散。", "参观场馆时遵守秩序，不触摸展品。"],
    familyNote: "出行时注意安全；回来后请孩子把记录讲给您听。",
  },
  {
    match: /劳动节|五一|labou?r day/i,
    name: "劳动节",
    tasks: [
      {
        task: "整理自己的书桌和书包，把物品分类放好，并保持一周。",
        product: "整理前后的照片或一段记录",
        criteria: ["物品分类清楚", "连续保持一周", "能说出整理的方法"],
        minutes: 30,
      },
      {
        task: "和家人一起完成一次家庭劳动（如擦地、洗碗、浇花），写出劳动步骤。",
        product: "一份劳动步骤记录",
        criteria: ["步骤写清楚", "注意安全", "能说出劳动中的收获"],
        minutes: 30,
      },
    ],
    safety: ["使用清洁剂、刀具、电器时要有家长在场。", "不要搬动过重的物品。", "劳动后洗手。"],
    familyNote: "请和孩子一起定劳动内容，注意安全；不要把劳动当成惩罚。",
  },
  {
    match: /元旦|new year/i,
    name: "元旦",
    tasks: [
      {
        task: "定一份新年计划：写出最想改掉的一个习惯和三条具体做法。",
        product: "一份新年计划",
        criteria: ["目标具体", "做法可以做到", "写明怎么检查"],
        minutes: 20,
      },
      {
        task: "和家人一起做一张新年贺卡，写上祝福语。",
        product: "一张贺卡",
        criteria: ["祝福语得体", "书写工整", "有自己的设计"],
        minutes: 20,
      },
    ],
    safety: ["使用剪刀、胶水时注意安全。", "外出参加活动时和家人同行。"],
    familyNote: "请帮孩子把计划贴在书桌前，每周一起看一次。",
  },
  {
    match: /清明|qingming/i,
    name: "清明节",
    tasks: [
      {
        task: "和家人一起了解一个清明节的习俗，用自己的话记录下来。",
        product: "一段习俗记录",
        criteria: ["写清习俗的名称和做法", "用自己的话写", "不写没有根据的内容"],
        minutes: 25,
      },
      {
        task: "观察春天的植物变化，画一幅写生或写一段观察记录。",
        product: "一幅写生或一段观察记录",
        criteria: ["观察细致", "记录真实", "标明日期"],
        minutes: 30,
      },
    ],
    safety: ["祭扫时注意用火安全，遵守当地规定。", "户外活动注意天气变化和交通安全。"],
    familyNote: "习俗内容请帮孩子核对；没有把握的细节不必写。",
  },
  {
    match: /端午|duanwu|dragon boat/i,
    name: "端午节",
    tasks: [
      {
        task: "和家人一起包一次粽子（或做一次手工），记录步骤。",
        product: "一份步骤记录或照片",
        criteria: ["步骤写清楚", "用火、用刀时有家长在场", "能说出端午节的习俗"],
        minutes: 40,
      },
      {
        task: "记录粽子的数量和用料，算出平均每个用多少米。",
        product: "一张记录和算式",
        criteria: ["数据真实", "计算正确", "单位写全"],
        minutes: 20,
      },
    ],
    safety: ["用火、用刀时要有家长在场。", "注意食品安全，不吃变质的食物。"],
    familyNote: "习俗内容请帮孩子核对；孩子做完后请让他讲给您听。",
  },
  {
    match: /中秋|mid-autumn|moon festival/i,
    name: "中秋节",
    tasks: [
      {
        task: "和家人一起赏月或做一次月饼，记录月亮的样子或制作步骤。",
        product: "一段观察记录或步骤记录",
        criteria: ["记录真实", "步骤清楚", "有自己的感受"],
        minutes: 30,
      },
      {
        task: "给远方的亲人写一封信或一张贺卡，说说最近的生活。",
        product: "一封信或一张贺卡",
        criteria: ["内容具体", "格式正确", "不写自己和家人的隐私信息"],
        minutes: 30,
      },
    ],
    safety: ["使用烤箱等电器时要有家长在场。", "注意食品安全。"],
    familyNote: "习俗内容请帮孩子核对；寄信前一起检查有没有写不该写的个人信息。",
  },
  {
    match: /环保|垃圾分类|环境|environment|recycl/i,
    name: "环保主题",
    tasks: [
      {
        task: "记录家里一周的垃圾，按可回收物、有害垃圾、厨余垃圾和其他垃圾四类分类，统计每类的数量。",
        product: "一张分类统计表",
        criteria: ["分类正确", "数据真实", "能说出哪一类最多"],
        minutes: 30,
      },
      {
        task: "为班级或家里提出两条减少浪费的做法，并试着做一周。",
        product: "两条做法和一周的记录",
        criteria: ["做法具体可行", "连续做满一周", "能说出效果"],
        minutes: 30,
      },
    ],
    safety: ["不要接触尖锐或有害的垃圾，分类时请家长帮忙。", "户外活动注意交通安全。"],
    familyNote: "请和孩子一起做，不要替孩子完成记录。",
  },
  {
    match: /阅读|读书|整本书|reading|book/i,
    name: "阅读主题",
    tasks: [
      {
        task: "读一本喜欢的书，每天读 20 分钟，连续读一周。",
        product: "一份阅读记录（每天的页数或章节）",
        criteria: ["连续读满一周", "记录真实", "能说出书名和作者"],
        minutes: 20,
      },
      {
        task: "把书中一个最喜欢的人物介绍给家人，说说他做了什么、为什么喜欢。",
        product: "一段口头介绍或一段话",
        criteria: ["介绍清楚人物", "理由说得出来", "不抄原文"],
        minutes: 20,
      },
    ],
    safety: ["阅读时注意光线和坐姿，每 30 分钟休息一次。", "不要在昏暗的地方或躺着看书。"],
    familyNote: "请每天和孩子聊几句书里的内容；孩子说完后，请不要急着纠正。",
  },
  {
    match: /运动|体育|锻炼|exercise|sport/i,
    name: "运动主题",
    tasks: [
      {
        task: "每天坚持一项运动 20 分钟（跳绳、跑步、打球都可以），连续一周。",
        product: "一份运动记录（项目和时长）",
        criteria: ["连续做满一周", "记录真实", "能说出运动后的感受"],
        minutes: 20,
      },
      {
        task: "和家人一起设计一个家庭小比赛（如一分钟跳绳），并记录成绩。",
        product: "一张比赛成绩记录",
        criteria: ["规则写清楚", "成绩真实", "能说出怎么提高"],
        minutes: 20,
      },
    ],
    safety: ["运动前先热身，运动后放松。", "身体不适时停止运动，并告诉家长或老师。", "不在马路上或没有人的地方运动。"],
    familyNote: "请和孩子一起运动，注意安全；不要拿成绩和别的孩子比较。",
  },
];

/** The holiday or theme a topic names, or nothing when the bank does not hold it. */
export function findHoliday(text: string): HolidayTheme | undefined {
  return HOLIDAY_THEMES.find((theme) => theme.match.test(text));
}
