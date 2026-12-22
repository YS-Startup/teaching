import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { NOTES_UNUSED, pick, topicOf } from "./offline";

/**
 * 中华优秀传统文化教育: a theme of traditional Chinese culture, with the
 * works or kinds of works to look for, the activities and the values the
 * theme carries. The offline answer never writes a quotation: it names a
 * work or a kind of work and says to look it up, and its check note asks
 * the teacher to verify every quotation and attribution against an
 * authoritative edition.
 */

const SHAPE = record({
  title: s(),
  theme: s(),
  /** 经典: works or kinds of works to look for. Names and attributions, never a quotation. */
  classics: list(),
  /** 环节: each stage of the activity and what happens in it. */
  activities: list(record({ stage: s(), content: s() })),
  values: list(),
  checkNote: s(),
});

export type CultureEducationDraft = Infer<typeof SHAPE>;

export interface CultureEducationInput {
  topic: string;
  /** The class's subject as the school stores it. */
  subject: string;
  /** The subject's name in Chinese, worked out by rule. */
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  /** The subject's core competencies, worked out by rule. Empty when the subject is not in the table. */
  competencies: string[];
  notes: string;
}

interface Theme {
  keys: string[];
  /** What the theme is about, in one sentence. */
  theme: string;
  classics: string[];
  values: string[];
  /** The activity the class takes part in. */
  activity: string;
}

const THEMES: Theme[] = [
  {
    keys: ["春节", "过年", "新年", "元宵", "春联", "除夕"],
    theme: "春节的来历、习俗，以及其中辞旧迎新、阖家团圆的心愿。",
    classics: [
      "查找描写春节的诗作，如王安石《元日》",
      "找一找本地过年时的民谣或童谣",
      "收集几副春联，留意上下联和横批的写法",
      "查一查“年”的传说和春节习俗的来历（民间传说与史料记载可能不同，以资料为准）",
    ],
    values: ["团圆：一家人在一起，是节日最重要的意义。", "辞旧迎新：总结过去的一年，带着希望开始新的一年。", "尊重传统：了解习俗背后的来历，不盲目照搬。"],
    activity: "请同学带来家里过年时的一张照片或一件物件（春联、窗花、年画），说说它的来历和家里的做法。",
  },
  {
    keys: ["中秋", "月亮", "月饼", "月圆"],
    theme: "中秋节的月亮、团圆和思念之情。",
    classics: [
      "查找写月亮的词作，如苏轼的《水调歌头》",
      "查找与月亮有关的民谣或儿歌",
      "找一找各地中秋的习俗（赏月、吃月饼、观潮等），留意各地的说法不同",
    ],
    values: ["团圆与思念", "对自然和时令的敬畏", "对家人的牵挂"],
    activity: "请同学说说家里中秋怎么过，再一起品尝月饼或制作一张中秋贺卡，写下对家人的祝福。",
  },
  {
    keys: ["端午", "粽子", "龙舟", "屈原", "艾草"],
    theme: "端午节的习俗，以及它所承载的家国情怀。",
    classics: [
      "查找屈原的生平和作品资料（如《离骚》《九歌》）",
      "查找写端午的诗作，如苏轼《浣溪沙·轻汗微微透碧纨》",
      "查一查端午习俗（赛龙舟、吃粽子、挂艾草）的来历，留意不同地区的说法",
    ],
    values: ["爱国精神", "对先贤的敬重", "民间驱虫避疫、讲究卫生的生活智慧"],
    activity: "请同学说说家里端午的习俗，再一起包一次粽子或做一只纸龙舟，体会其中的讲究。",
  },
  {
    keys: ["重阳", "登高", "敬老", "菊花", "茱萸"],
    theme: "重阳节登高、赏菊和敬老的传统。",
    classics: [
      "查找写重阳的诗作，如王维《九月九日忆山东兄弟》",
      "查找与菊花有关的诗文",
      "找一找各地重阳的习俗（登高、插茱萸、赏菊、吃重阳糕）",
    ],
    values: ["敬老孝亲", "亲近自然", "对故乡和亲人的思念"],
    activity: "请同学说说家里有没有重阳节敬老或登高的做法，再一起为长辈做一件小事或写一句问候。",
  },
  {
    keys: ["节气", "二十四节气", "清明", "冬至", "立春", "惊蛰", "霜降"],
    theme: "二十四节气与农事、生活的关系。",
    classics: [
      "查找便于记诵的节气歌诀（如《二十四节气歌》）",
      "查找与节气有关的诗作，如杜甫《春夜喜雨》、杜牧《清明》",
      "找一找本地与节气有关的农谚",
    ],
    values: ["顺应自然", "尊重劳动和农事", "观察和记录的习惯"],
    activity: "请同学连续一周观察天气和物候，记录在班级的节气表上，再对照节气歌诀说说变化。",
  },
  {
    keys: ["书法", "毛笔", "楷书", "行书", "隶书", "汉字"],
    theme: "汉字书写的美，以及书法家的故事。",
    classics: [
      "查找王羲之《兰亭集序》等名作的介绍",
      "查找颜真卿、柳公权、欧阳询等楷书大家的作品图片",
      "找一找“颜筋柳骨”等说法的出处",
    ],
    values: ["静心与专注", "对汉字的尊重", "持之以恒"],
    activity: "请同学临写一个字或一句诗，再对照字帖说说自己的字和字帖有什么不同。",
  },
  {
    keys: ["剪纸", "窗花", "民间艺术", "非遗", "民间工艺"],
    theme: "剪纸的纹样和其中的吉祥寓意。",
    classics: [
      "查找民间剪纸常见纹样（窗花、生肖、喜字等）的图片",
      "找一找本地剪纸艺人的介绍或非遗名录",
      "查一查春节贴窗花等习俗的来历",
    ],
    values: ["对民间艺人的尊重", "动手与创造", "对美好生活的祝愿"],
    activity: "请同学用纸剪一个对称的窗花或生肖，贴在教室的窗户上，并说说它的寓意。",
  },
  {
    keys: ["京剧", "戏曲", "脸谱", "唱腔", "昆曲", "地方戏"],
    theme: "京剧的唱念做打、脸谱和剧目。",
    classics: [
      "查找京剧传统剧目的介绍，如《霸王别姬》《四郎探母》《贵妃醉酒》",
      "查找脸谱的颜色和人物性格的关系（如红脸关羽、黑脸包拯）",
      "找一找京剧唱腔流派和代表人物的介绍",
    ],
    values: ["对传统艺术的欣赏", "忠奸善恶的朴素判断", "传承与创新"],
    activity: "观看一段京剧片段，请同学模仿一两个动作或画一张脸谱，并说说它代表什么样的人物。",
  },
  {
    keys: ["经典诵读", "诵读", "国学", "论语", "诗经", "弟子规", "三字经", "千字文", "孟子"],
    theme: "诵读经典，体会古人的智慧和文字之美。",
    classics: [
      "查找《论语》《孟子》中适合本学段诵读的章节",
      "查找《诗经》中的篇目",
      "查找《千字文》《三字经》《弟子规》等蒙学读物",
      "选一首古诗词，查找它的写作背景和注释",
    ],
    values: ["语言之美", "修身做人", "对经典的敬畏"],
    activity: "全班齐声诵读一段经典，再分组说说读懂了什么、哪些地方还不懂。",
  },
  {
    keys: ["四大名著", "三国", "水浒", "西游记", "红楼梦", "名著"],
    theme: "四大名著的故事、人物和它们所承载的文化。",
    classics: [
      "查找《三国演义》《水浒传》《西游记》《红楼梦》的成书和作者资料",
      "选一个自己感兴趣的章节读一读（如“草船借箭”“武松打虎”“三打白骨精”）",
      "找一找这些故事被改编成戏曲、影视的版本，比较它们的不同",
    ],
    values: ["对经典的阅读兴趣", "理解历史和人性", "辨别改编与原著"],
    activity: "请同学讲一个自己读过的名著片段，再分组讨论：改编的影视和原著有什么不同。",
  },
  {
    keys: ["丝绸之路", "一带一路", "张骞", "西域", "敦煌"],
    theme: "丝绸之路上的交流，以及它对今天的影响。",
    classics: [
      "查找张骞出使西域的史料记载",
      "查找敦煌莫高窟的介绍",
      "查找陆上丝绸之路和海上丝绸之路的路线图",
      "找一找通过丝绸之路传入或传出的物产和技术的资料",
    ],
    values: ["开放与交流", "对不同文化的尊重", "对历史事实的实证态度"],
    activity: "请同学在地图上找出一条丝绸之路的路线，再说说路上可能交流了哪些物产。",
  },
  {
    keys: ["四大发明", "造纸", "印刷", "火药", "指南针", "发明"],
    theme: "四大发明的原理、传播和影响。",
    classics: [
      "查找造纸术、印刷术、火药、指南针的发明者和改进者的资料",
      "查找这些发明后来传播到哪些地方的记载",
      "找一找相关的博物馆或遗址的介绍",
    ],
    values: ["创新精神", "对古代劳动人民智慧的敬意", "科技改变生活的意识"],
    activity: "分组用简单的材料模拟一项发明（如用纸浆做一张纸），再说说它的原理。",
  },
  {
    keys: ["茶", "茶文化", "茶艺", "茶叶"],
    theme: "茶的种类、冲泡和以茶待客的礼仪。",
    classics: ["查找陆羽《茶经》的介绍", "查找与茶有关的诗作", "找一找中国主要茶类的产地和特点"],
    values: ["以茶待客的礼仪", "耐心与专注", "对自然的感恩"],
    activity: "请同学观察茶叶在水里的变化，学习正确的冲泡方法，并说说以茶待客的规矩。",
  },
  {
    keys: ["瓷器", "陶瓷", "青花", "景德镇"],
    theme: "瓷器的制作、纹样和它所体现的工艺之美。",
    classics: ["查找景德镇等瓷都的介绍", "查找青花瓷等常见瓷器品种的图片", "找一找瓷器纹样（缠枝莲、婴戏、云龙等）的寓意"],
    values: ["精益求精的工匠精神", "对生活之美的追求", "对技艺传承的尊重"],
    activity: "请同学观察一件瓷器或一张图片，说说它的纹样和造型，再用彩笔设计一个自己的纹样。",
  },
  {
    keys: ["诗词", "古诗", "唐诗", "宋词", "诗歌", "诗人"],
    theme: "古诗词的意象、情感和语言之美。",
    classics: [
      "选几首描写同一主题（山水、边塞、送别、田园）的诗词",
      "查找诗人的生平和写作背景",
      "找一找权威的注释和赏析，读后自己再体会",
    ],
    values: ["对语言之美的感受", "对诗人情感的理解", "不盲从赏析，要有自己的体会"],
    activity: "分组朗诵同一主题的两首诗，说说两首诗给人的感受有什么不同。",
  },
  {
    keys: ["礼仪", "礼", "礼貌", "拱手", "作揖", "传统礼仪"],
    theme: "传统礼仪中的尊重之意，以及今天可以借鉴的做法。",
    classics: [
      "查找《礼记》《论语》中关于礼的论述（选适合本学段的）",
      "查找古代见面礼（拱手、作揖）的资料",
      "找一找传统节日中的礼仪习俗",
    ],
    values: ["尊重他人", "长幼有序中的关爱", "在现代生活中恰当运用传统礼仪"],
    activity: "请同学学一学拱手礼，并讨论：今天在哪些场合可以用它，哪些场合不必用。",
  },
  {
    keys: ["十二生肖", "生肖", "属相", "天干地支"],
    theme: "十二生肖的来历，以及它与民俗的关系。",
    classics: [
      "查找十二生肖的民间传说（各地说法不一）",
      "查找与生肖有关的剪纸、绘画和邮票",
      "找一找古代纪年法（天干地支）的资料",
    ],
    values: ["对民俗的了解", "对生命的尊重", "不迷信"],
    activity: "请同学说说自己的生肖和家里关于生肖的说法，再一起查一查它的来历。",
  },
  {
    keys: ["武术", "太极", "功夫", "拳", "少林"],
    theme: "武术中的礼仪、修身和健身作用。",
    classics: ["查找太极拳、少林拳等流派的介绍", "查找武术中抱拳礼等礼仪的资料", "找一找武术与戏曲、舞蹈的关系"],
    values: ["强身健体", "以礼相待", "坚持与自律"],
    activity: "请同学学一学抱拳礼和几个基本动作，再说说练武时要注意什么。",
  },
  {
    keys: ["中医", "中药", "草药", "养生", "本草"],
    theme: "中医药的基本知识和它所体现的养生智慧。",
    classics: [
      "查找《本草纲目》和李时珍的介绍",
      "查找常见的药食同源食材（红枣、枸杞、生姜等）的资料",
      "找一找中医“治未病”和养生的基本说法",
    ],
    values: ["健康生活的意识", "对传统医学的尊重", "不轻信偏方，生病要及时就医"],
    activity: "请同学认识几种常见的药食同源食材，再说说哪些说法不能代替看医生。",
  },
  {
    keys: ["长城", "故宫", "兵马俑", "敦煌", "运河", "遗产", "文物"],
    theme: "文化遗产的价值，以及保护和传承的意义。",
    classics: [
      "查找长城、故宫、敦煌莫高窟、大运河等世界遗产的介绍",
      "查找这些遗产的建造年代和用途",
      "找一找我国在文化遗产保护方面的做法",
    ],
    values: ["对历史和先人的敬意", "保护文化遗产的责任", "传承与合理利用"],
    activity: "请同学介绍一处自己去过或了解的文化遗产，说说它为什么值得保护。",
  },
];

function demo(p: CultureEducationInput): CultureEducationDraft {
  const topic = topicOf(p.topic);
  const stage = asString(p.stage).trim() || "小学";
  const notes = asString(p.notes).trim();
  const found = pick(topic, THEMES);
  const older = stage === "初中" || stage === "高中";

  return {
    title: /传统文化|文化/.test(topic) ? topic : `“${topic}”传统文化教育`,
    theme: found ? found.theme : `了解“${topic}”的来历、习俗和其中蕴含的文化意味。`,
    classics: found
      ? found.classics
      : [
          `查找与“${topic}”有关的诗作、故事或介绍资料`,
          `找一找本地与“${topic}”有关的习俗或民间说法`,
          "选一件相关的文物或图片，查一查它的年代和用途",
        ],
    activities: [
      {
        stage: "导入",
        content: `从同学熟悉的生活经验说起：提到“${topic}”，你想到什么？家里或身边有没有相关的习俗、物件或故事？`,
      },
      {
        stage: "查找资料",
        content: older
          ? "分小组从课本、图书馆或权威网站查找资料，把作品或资料的名称和出处记在卡片上；没有核对过的原文不要抄录。"
          : "由教师提供两三份可靠的资料（课本、绘本、博物馆或文化部门的介绍），同学分组阅读，把作品或资料的名称和出处记在卡片上；没有核对过的原文不要抄录。",
      },
      {
        stage: "体验",
        content: found
          ? found.activity
          : `围绕“${topic}”开展一次分享或体验活动：请同学带来相关的物件、图片或故事，说说它的来历和意义。`,
      },
      {
        stage: "交流与行动",
        content: "各组汇报：找到了什么、它和今天的生活有什么关系。全班共同归纳几条在生活中可以做到的小事。",
      },
    ],
    values: found ? found.values : ["对传统文化的了解与尊重", "在生活中传承和践行", "不盲目照搬，取其精华"],
    checkNote: note(
      "请核对每一处作品名称、作者和出处；引用原文前必须对照权威版本逐字核对，不要凭记忆引用。涉及历史人物、事件和习俗来历的表述，请以教材和可靠的史料为准。",
      found ? "" : `离线提供方没有收录“${topic}”的专门内容，以上是通用框架，请按教材和可靠资料补充。`,
      notes ? NOTES_UNUSED : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnCultureEducation = defineCnFeature("cn_culture_education", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一份中华优秀传统文化教育活动设计，主题、班级学科和学段由输入给出。用简体中文，内容准确、朴实。theme 用一两句话写这个主题讲什么；classics 写三到四条要查找的作品或资料，只写作品名称、作者或资料的种类，不要写出任何原文；activities 按顺序写四个环节，每个环节写明名称和具体做什么；values 写两三条这个主题所蕴含的价值。不得凭记忆引用或编造任何诗文原文，不得把传说当作史实，不得引用或编造文件原文和条目编号；checkNote 必须提醒教师核对每一处作品名称、作者、出处和引文，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "中秋节",
    subject: "Math",
    subjectZh: "数学",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["数感", "量感", "符号意识", "运算能力"],
    notes: "下周五是中秋节，想在班会前加一节传统文化课。",
  },
}
);
