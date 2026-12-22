import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 整本书阅读: a plan for reading one book with a class: questions to guide
 * the reading, a staged plan, note-taking tasks, discussion activities and
 * how the reading is assessed. The offline provider holds the books a
 * primary or junior class reads most, with the chapter ranges checked by
 * hand; for any other book the plan is in weeks without chapter names, and
 * the check note says so.
 */

const SHAPE = record({
  /** 书名和作者 */
  title: s(),
  /** 导读问题 */
  guideQuestions: list(),
  /** 阅读计划: each stage, the chapters it covers, and the task. */
  plan: list(record({ stage: s(), chapters: s(), task: s() })),
  /** 读书笔记 */
  notes: list(),
  /** 交流活动 */
  activities: list(),
  /** 评价方式 */
  assessment: s(),
  checkNote: s(),
});

export type WholeBookDraft = Infer<typeof SHAPE>;

export interface WholeBookInput {
  /** The book's title, as the teacher typed it. */
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  /** The subject's core competencies, worked out by rule. */
  competencies: string[];
  notes: string;
}

interface Stage {
  stage: string;
  chapters: string;
  task: string;
}

interface Book {
  match: RegExp;
  title: string;
  author: string;
  guideQuestions: string[];
  plan: Stage[];
  /** True when the book has no chapter titles, so that the plan follows the plot. */
  byPlot?: boolean;
}

const BOOKS: Book[] = [
  {
    match: /西游记|西游/,
    title: "西游记",
    author: "明·吴承恩",
    guideQuestions: [
      "孙悟空从石猴到取经人，他的性格发生了哪些变化？",
      "取经路上遇到的妖怪中，你印象最深的是哪一个？为什么？",
      "你觉得“取经”对师徒四人来说意味着什么？",
    ],
    plan: [
      { stage: "一、石猴出世", chapters: "第 1–7 回", task: "梳理孙悟空的来历和早年经历，画一张人物卡。" },
      { stage: "二、师徒聚齐", chapters: "第 8–22 回", task: "列出唐僧、悟空、八戒、沙僧和白龙马各自的特点，各举一个例子。" },
      { stage: "三、西行路上（上）", chapters: "第 23–58 回", task: "每回用一句话概括主要情节，选一个最感兴趣的故事在小组里讲。" },
      { stage: "四、西行路上（下）", chapters: "第 59–97 回", task: "继续概括情节，比较悟空和八戒处理问题的方式。" },
      { stage: "五、取经归来", chapters: "第 98–100 回", task: "读完结尾，说说“功德圆满”给你什么感受。" },
    ],
  },
  {
    match: /三国演义|三国/,
    title: "三国演义",
    author: "明·罗贯中",
    guideQuestions: [
      "诸葛亮、关羽、曹操三个人物，你最想和谁做朋友？说说理由。",
      "从“桃园三结义”到“三分归一统”，这个结局给你什么启发？",
      "书中哪一场战争让你印象最深？为什么？",
    ],
    plan: [
      { stage: "一、桃园结义与董卓乱政", chapters: "第 1–10 回", task: "梳理刘、关、张的出场和董卓乱政的经过。" },
      { stage: "二、群雄并起", chapters: "第 11–30 回", task: "用人物卡记录吕布、曹操、袁绍等人的主要事迹。" },
      { stage: "三、三顾茅庐与赤壁之战", chapters: "第 31–50 回", task: "画出“隆中对”的要点，说说赤壁之战中孙刘联盟是怎样形成的。" },
      { stage: "四、荆州之争", chapters: "第 51–80 回", task: "梳理关羽镇守荆州到败走麦城的经过，说说你的看法。" },
      { stage: "五、托孤与北伐", chapters: "第 81–100 回", task: "读“白帝城托孤”，比较诸葛亮北伐和刘备伐吴的不同。" },
      { stage: "六、三分归晋", chapters: "第 101–120 回", task: "梳理诸葛亮病逝后魏、蜀、吴的变化，说说三国归晋的原因。" },
    ],
  },
  {
    match: /水浒传|水浒/,
    title: "水浒传",
    author: "明·施耐庵",
    guideQuestions: ["鲁智深、林冲、武松、宋江，你最欣赏谁？为什么？", "“官逼民反”在书中是怎样表现出来的？", "梁山好汉的结局，你有什么看法？"],
    plan: [
      { stage: "一、英雄出场", chapters: "第 1–20 回", task: "梳理鲁智深、林冲上梁山的经过，各做一张人物卡。" },
      { stage: "二、宋江与武松", chapters: "第 21–40 回", task: "概括“武松打虎”等故事，说说宋江在江州的前后经过。" },
      { stage: "三、梁山聚义", chapters: "第 41–70 回", task: "梳理三打祝家庄和卢俊义上山的经过，画出梁山主要人物的关系图。" },
      { stage: "四、排座次", chapters: "第 71–80 回", task: "读“英雄排座次”，说说梁山好汉为什么能聚在一起。" },
      { stage: "五、招安与结局", chapters: "第 81–120 回", task: "梳理受招安、征辽、征方腊和蓼儿洼的结局，谈谈你的看法。" },
    ],
  },
  {
    match: /红楼梦|红楼/,
    title: "红楼梦",
    author: "清·曹雪芹",
    guideQuestions: ["宝玉、黛玉、宝钗三个人物，你怎样看待他们？", "大观园里的生活和今天的校园生活有什么不同？", "你觉得贾府衰败的原因是什么？"],
    plan: [
      { stage: "一、缘起与进府", chapters: "第 1–20 回", task: "梳理林黛玉进贾府和元妃省亲的经过，画一张贾府人物关系图。" },
      { stage: "二、大观园里的诗社", chapters: "第 21–40 回", task: "读“黛玉葬花”“宝玉挨打”和海棠诗社，摘抄两处打动你的描写。" },
      { stage: "三、探春理家", chapters: "第 41–60 回", task: "梳理大观园里的几次雅集，说说探春理家做了哪些事。" },
      { stage: "四、抄检大观园", chapters: "第 61–80 回", task: "梳理尤二姐之死和抄检大观园的经过，说说贾府的气氛有什么变化。" },
      { stage: "五、焚稿与抄家", chapters: "第 81–120 回", task: "读“黛玉焚稿”“宝玉成婚”和抄家，说说人物命运和贾府结局的关系。" },
    ],
  },
  {
    match: /安徒生/,
    title: "安徒生童话",
    author: "丹麦·安徒生",
    guideQuestions: [
      "《卖火柴的小女孩》和《丑小鸭》分别让你感受到了什么？",
      "安徒生童话里的人物常常遭遇不幸，作者想告诉我们什么？",
      "你最喜欢哪一篇？说说它打动你的地方。",
    ],
    plan: [
      { stage: "一、走进童话", chapters: "《卖火柴的小女孩》《拇指姑娘》《豌豆上的公主》", task: "读后说说最打动自己的一个细节。" },
      { stage: "二、成长与蜕变", chapters: "《丑小鸭》《野天鹅》", task: "比较两篇故事中主人公的经历，说说他们是怎样改变的。" },
      { stage: "三、善良与勇气", chapters: "《海的女儿》《坚定的锡兵》", task: "说说主人公的选择，摘抄一处最感人的描写。" },
      { stage: "四、讽刺与智慧", chapters: "《皇帝的新装》《夜莺》", task: "说说故事里谁最聪明、谁最可笑，明白了什么道理。" },
      { stage: "五、分享与表达", chapters: "自选一篇", task: "把最喜欢的一篇讲给同学听，或换一个结尾。" },
    ],
  },
  {
    match: /稻草人/,
    title: "稻草人",
    author: "叶圣陶",
    guideQuestions: ["稻草人看到了哪些事情？它为什么帮不上忙？", "《小白船》里的孩子和《傻子》里的傻子有什么共同点？", "读完这些童话，你对“善良”有什么新的理解？"],
    plan: [
      { stage: "一、走近稻草人", chapters: "《稻草人》", task: "说说稻草人看到了什么、想做什么却做不到。" },
      { stage: "二、童话里的孩子", chapters: "《小白船》《傻子》", task: "比较两篇故事中的人物，说说他们身上共同的地方。" },
      { stage: "三、自然的童话", chapters: "《燕子》《一粒种子》《地球》《梧桐子》", task: "摘抄两处写得生动的句子，体会作者怎样写自然。" },
      { stage: "四、梦与成长", chapters: "《芳儿的梦》《新的表》《大嗓门》", task: "说说这些故事和自己的生活有什么联系。" },
      { stage: "五、分享与表达", chapters: "自选一篇", task: "把最喜欢的一篇讲给同学听，并说说理由。" },
    ],
  },
  {
    match: /神笔马良|马良/,
    title: "神笔马良",
    author: "洪汛涛",
    guideQuestions: ["马良的神笔和财主、皇帝手里的笔有什么不同？", "马良为什么要画风？", "如果你有一支神笔，你想画什么？为什么？"],
    plan: [
      { stage: "一、马良学画", chapters: "故事开头（马良想学画画）", task: "梳理马良学画的过程，说说他是一个怎样的孩子。" },
      { stage: "二、得到神笔", chapters: "得到神笔的部分", task: "说说神笔是怎么来的，马良用它为谁画画。" },
      { stage: "三、斗财主和皇帝", chapters: "被财主、皇帝抓住的部分", task: "梳理马良脱身的经过，说说他用什么办法。" },
      { stage: "四、结局与思考", chapters: "故事结尾", task: "说说故事结尾给你什么感受，和同学讨论“神笔”象征什么。" },
    ],
    byPlot: true,
  },
  {
    match: /夏洛的网|夏洛/,
    title: "夏洛的网",
    author: "美·E·B·怀特",
    guideQuestions: ["夏洛为什么要救威尔伯？", "夏洛和威尔伯的友谊，和你见过的友谊有什么相同和不同？", "故事结尾，夏洛的孩子们出生了，你有什么感受？"],
    plan: [
      { stage: "一、弗恩和小猪", chapters: "第 1–5 章", task: "说说弗恩是怎样救下小猪威尔伯的。" },
      { stage: "二、夏洛织网", chapters: "第 6–10 章", task: "梳理夏洛为救威尔伯做的事，摘抄一处最打动你的描写。" },
      { stage: "三、集市前后", chapters: "第 11–15 章", task: "梳理集市前后发生的事，说说威尔伯的心情变化。" },
      { stage: "四、夏洛留下的卵袋", chapters: "第 16–19 章", task: "读夏洛为威尔伯做的最后一件事，说说它留下了什么。" },
      { stage: "五、春天的新生", chapters: "第 20–22 章", task: "读完结尾，写一段话说说你的感受。" },
    ],
  },
  {
    match: /格林童话|格林/,
    title: "格林童话",
    author: "德国·格林兄弟",
    guideQuestions: ["《灰姑娘》和《白雪公主》里的主人公有什么相同的地方？", "童话里的“好人”和“坏人”各有什么特点？", "你最喜欢哪一篇？说说它打动你的地方。"],
    plan: [
      { stage: "一、走进童话", chapters: "《青蛙王子》《小红帽》", task: "读后说说故事里最有趣的一个情节。" },
      { stage: "二、善良与勇敢", chapters: "《灰姑娘》《勇敢的小裁缝》", task: "比较两位主人公，说说他们身上的共同点。" },
      { stage: "三、奇遇", chapters: "《白雪公主》《不来梅的音乐家》", task: "梳理故事的起因、经过和结果，讲给同学听。" },
      { stage: "四、分享与表达", chapters: "自选一篇", task: "把最喜欢的一篇改编成小剧本，和同学分角色表演。" },
    ],
  },
  {
    match: /伊索/,
    title: "伊索寓言",
    author: "古希腊·伊索",
    guideQuestions: ["《农夫与蛇》和《狐狸和乌鸦》分别告诉我们什么道理？", "伊索寓言里的动物各有什么特点？", "你最喜欢哪一则？说说它和你的生活有什么联系。"],
    plan: [
      { stage: "一、熟悉的故事", chapters: "《农夫与蛇》《狐狸和乌鸦》《狼来了》", task: "读后用一句话说出每则寓言的道理。" },
      { stage: "二、坚持与耐心", chapters: "《龟兔赛跑》《蚂蚁和蝉》", task: "说说故事中的动物各自的特点。" },
      { stage: "三、智慧与力量", chapters: "《狐狸和葡萄》《狮子和老鼠》《北风和太阳》", task: "比较几则寓言，说说“智慧”和“力量”各有什么作用。" },
      { stage: "四、分享与表达", chapters: "自选一则", task: "把一则寓言改编成小故事，讲给同学听。" },
    ],
  },
  {
    match: /中国古代寓言|古代寓言|寓言/,
    title: "中国古代寓言",
    author: "中国古代寓言故事集",
    guideQuestions: ["《守株待兔》和《亡羊补牢》分别告诉我们什么道理？", "这些寓言里的人物为什么常常做傻事？", "你能用生活中的一件事来说明其中一则寓言的道理吗？"],
    plan: [
      { stage: "一、熟悉的故事", chapters: "《守株待兔》《亡羊补牢》《掩耳盗铃》", task: "读后用一句话说出每则寓言的道理。" },
      { stage: "二、常见的道理", chapters: "《画蛇添足》《狐假虎威》《南辕北辙》", task: "比较三则寓言中的人物，说说他们错在哪里。" },
      { stage: "三、读懂寓意", chapters: "《自相矛盾》《刻舟求剑》《井底之蛙》《拔苗助长》", task: "选一则寓言，联系生活说说它的道理。" },
      { stage: "四、分享与表达", chapters: "自选一则", task: "把一则寓言改编成小故事，讲给低年级同学听。" },
    ],
  },
  {
    match: /中国民间故事|民间故事/,
    title: "中国民间故事",
    author: "中国民间故事集",
    guideQuestions: ["《牛郎织女》和《梁山伯与祝英台》有什么相同的地方？", "民间故事里的人物为什么总是让人印象深刻？", "你最喜欢哪个故事？说说它打动你的地方。"],
    plan: [
      { stage: "一、爱情传说", chapters: "《牛郎织女》《梁山伯与祝英台》《白蛇传》", task: "梳理三个故事的主要情节，比较它们的相同和不同。" },
      { stage: "二、善良与勇敢", chapters: "《田螺姑娘》《孟姜女哭长城》", task: "说说主人公身上有什么共同的地方。" },
      { stage: "三、智慧与来历", chapters: "《鲁班学艺》《年的来历》《屈原与端午》", task: "选一个故事，说说它和今天的习俗或生活有什么关系。" },
      { stage: "四、分享与表达", chapters: "自选一个", task: "把最喜欢的一个故事讲给家人听，或改编成小剧本。" },
    ],
  },
  {
    match: /昆虫记/,
    title: "昆虫记",
    author: "法·法布尔",
    guideQuestions: ["法布尔是怎样观察昆虫的？这和我们的观察有什么不同？", "《蝉》和《蟋蟀》中，你对哪种昆虫的印象最深？为什么？", "读完这本书，你觉得昆虫的世界和人类的世界有什么相似之处？"],
    plan: [
      { stage: "一、走近昆虫", chapters: "《论祖传》《神秘的池塘》", task: "说说作者是怎样开始观察昆虫的。" },
      { stage: "二、夏日的歌手", chapters: "《蝉》《蟋蟀》", task: "梳理两种昆虫的生活习性，各摘抄一处生动的描写。" },
      { stage: "三、捕猎与自卫", chapters: "《螳螂》《黄蜂》《蜘蛛》", task: "比较几种昆虫捕食的方式，画一张示意图。" },
      { stage: "四、夜晚的灯光", chapters: "《萤火虫》《松毛虫》", task: "说说萤火虫和松毛虫的特点，提出一个你想研究的问题。" },
      { stage: "五、分享与表达", chapters: "自选一篇", task: "选一种昆虫，用自己的话向同学介绍它。" },
    ],
  },
  {
    match: /《童年》|^童年$|高尔基/,
    title: "童年",
    author: "苏联·高尔基",
    guideQuestions: ["阿廖沙在外祖父家遇到了哪些人？他们各有什么特点？", "阿廖沙为什么能在艰难的生活中保持善良？", "读完这本书，你对“童年”有什么新的理解？"],
    plan: [
      { stage: "一、父亲去世", chapters: "故事开头（父亲去世、随母亲到外祖父家）", task: "梳理阿廖沙到外祖父家的经过，画一张人物关系图。" },
      { stage: "二、外祖父家", chapters: "在外祖父家的一段生活", task: "选一个印象最深的人物，用一两件事说明他的特点。" },
      { stage: "三、母亲回来之后", chapters: "母亲回来以后的生活", task: "梳理阿廖沙和母亲、继父的关系，说说他的心情变化。" },
      { stage: "四、到人间去", chapters: "故事结尾", task: "读结尾，说说阿廖沙为什么决定到人间去。" },
    ],
    byPlot: true,
  },
  {
    match: /鲁滨逊|鲁滨孙/,
    title: "鲁滨逊漂流记",
    author: "英·笛福",
    guideQuestions: ["鲁滨逊在荒岛上是怎么解决吃、住和安全问题的？", "他和星期五的关系是怎样变化的？", "如果是你独自在荒岛上，你会先做什么？"],
    plan: [
      { stage: "一、出海与被俘", chapters: "故事开头（第一次出海、被俘、逃出）", task: "梳理鲁滨逊前几次出海的经历。" },
      { stage: "二、巴西与再次出海", chapters: "经营种植园、再次出海的部分", task: "说说鲁滨逊为什么要再次出海。" },
      { stage: "三、荒岛生活", chapters: "流落荒岛的部分", task: "列出鲁滨逊在荒岛上做的事，按时间顺序整理。" },
      { stage: "四、救下星期五", chapters: "遇到野人的部分", task: "说说鲁滨逊和星期五的关系，摘抄一处描写。" },
      { stage: "五、离开荒岛", chapters: "故事结尾", task: "读结尾，说说鲁滨逊回到英国后的感受。" },
    ],
    byPlot: true,
  },
  {
    match: /骑鹅旅行记|尼尔斯/,
    title: "骑鹅旅行记",
    author: "瑞典·塞尔玛·拉格洛芙",
    guideQuestions: ["尼尔斯变成小狐仙后，是怎样对待小动物的？", "在旅行中，尼尔斯帮助了谁？自己有什么变化？", "故事结尾，尼尔斯为什么能变回原来的样子？"],
    plan: [
      { stage: "一、变成小狐仙", chapters: "故事开头", task: "说说尼尔斯为什么被变成小狐仙。" },
      { stage: "二、随大雁飞走", chapters: "跟随家鹅和大雁出发的部分", task: "梳理尼尔斯和动物们出发的经过。" },
      { stage: "三、旅行中的帮助", chapters: "旅途中帮助动物的部分", task: "选一件尼尔斯帮助动物的事，说说他的变化。" },
      { stage: "四、回到家乡", chapters: "故事结尾", task: "读结尾，说说尼尔斯变回人形的原因。" },
    ],
    byPlot: true,
  },
  {
    match: /汤姆[·•]?索亚|汤姆索亚/,
    title: "汤姆·索亚历险记",
    author: "美·马克·吐温",
    guideQuestions: ["汤姆是一个怎样的孩子？他的哪些做法你赞同，哪些不赞同？", "汤姆和贝奇在山洞里是怎么脱险的？", "汤姆和哈克是怎样找到宝藏的？"],
    plan: [
      { stage: "一、镇上的汤姆", chapters: "故事开头（刷栅栏等）", task: "梳理汤姆在镇上的几件事，说说他的性格。" },
      { stage: "二、墓地和海盗帮", chapters: "墓地和扮海盗的部分", task: "梳理汤姆和哈克在墓地的经历。" },
      { stage: "三、山洞历险", chapters: "山洞的部分", task: "说说汤姆和贝奇是怎样脱险的。" },
      { stage: "四、找到宝藏", chapters: "故事结尾", task: "梳理找到宝藏的经过，说说汤姆和哈克的变化。" },
    ],
    byPlot: true,
  },
  {
    match: /柳林风声/,
    title: "柳林风声",
    author: "英·肯尼斯·格雷厄姆",
    guideQuestions: ["鼹鼠、河鼠、獾和癞蛤蟆各有什么特点？", "癞蛤蟆闯了哪些祸？朋友们是怎么帮它的？", "你最喜欢哪个角色？为什么？"],
    plan: [
      { stage: "一、河岸的新朋友", chapters: "第 1–4 章", task: "梳理鼹鼠和河鼠、獾认识的经过，各做一张人物卡。" },
      { stage: "二、癞蛤蟆闯祸", chapters: "第 5–8 章", task: "说说癞蛤蟆做了哪些事，朋友们怎样帮助它。" },
      { stage: "三、癞蛤蟆历险", chapters: "第 9–12 章", task: "梳理癞蛤蟆的历险和回到蟾宫的经过。" },
    ],
  },
];

/** Tasks that fit any book. */
const NOTE_TASKS = [
  "人物卡：为主要人物各做一张卡，写姓名、身份、性格特点和一件能表现其性格的事。",
  "情节链：用三到五个关键词梳理主要事件，按先后顺序排列。",
  "好词好句：摘抄两到三处写得好的句子，各写一句自己的感受。",
  "疑问卡：记下读不懂的地方，课上提出来讨论。",
  "我与书中人：写一段话，说说自己最想和书中哪个人物做朋友。",
];

const ACTIVITIES = [
  "小组共读：四人一组，每周交流一次，轮流主持。",
  "故事分享会：每人用三分钟讲一个书中情节，不能照着书念。",
  "角色朗读：选一段对话，分角色朗读，体会人物的语气。",
  "画思维导图：画出人物关系或情节结构图，贴在教室里。",
  "续写或改写：选一个情节，换一个角度改写结尾。",
];

const ASSESSMENT =
  "以读书笔记、课堂分享和阅读记录为依据，重点看是否读完整本书、能否说出主要人物和情节、能否联系自己的生活谈感受；本方案不设分数，评价方式由教师按学校要求确定。";

function demo(p: WholeBookInput): WholeBookDraft {
  const topic = asString(p.topic, "这本书").trim() || "这本书";
  const notes = asString(p.notes).trim();
  const book = BOOKS.find((entry) => entry.match.test(topic));

  if (book) {
    return {
      title: `${book.title}（${book.author}）`,
      guideQuestions: [...book.guideQuestions],
      plan: book.plan.map((stage) => ({ ...stage })),
      notes: [...NOTE_TASKS],
      activities: [...ACTIVITIES],
      assessment: ASSESSMENT,
      checkNote: note(
        "请核对章节范围和阅读任务；不同版本的章节编排可能不同，以学生手中的版本为准。",
        book.byPlot ? "这本书没有章节标题，计划按情节阶段安排。" : "",
        notes ? "离线提供方无法使用您填写的备注。" : "",
        DRAFT_NOTE,
      ),
    };
  }

  return {
    title: `《${topic.replace(/[《》]/g, "")}》`,
    guideQuestions: [
      "这本书的主人公是谁？他（她）遇到了什么困难？",
      "书中哪一个人物给你印象最深？为什么？",
      "哪一段情节最打动你？说说你的感受。",
      "读完这本书，你想到了生活中的哪些事？",
    ],
    plan: [
      { stage: "第 1 周", chapters: "书的开头部分", task: "通读开头，画一张人物关系图，记下主要人物。" },
      { stage: "第 2 周", chapters: "书的中间部分", task: "边读边做情节链：用三到五个关键词梳理主要事件。" },
      { stage: "第 3 周", chapters: "书的后半部分", task: "摘抄两到三处写得好的句子，各写一句感受。" },
      { stage: "第 4 周", chapters: "结尾和全书回顾", task: "读完结尾，写一段话说说自己最大的收获。" },
    ],
    notes: [...NOTE_TASKS],
    activities: [...ACTIVITIES],
    assessment: ASSESSMENT,
    checkNote: note(
      "离线提供方没有收录这本书，阅读计划按周安排，不写章名；请根据全书篇幅和学生的阅读速度调整。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnWholeBook = defineCnFeature("cn_whole_book", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学语文教师起草一份整本书阅读计划，输入是书名。用简体中文。title 写书名和作者；guideQuestions 写三到四个导读问题；plan 分几个阶段，每个阶段写 stage（阶段名称）、chapters（章节范围）和 task（阅读任务）；notes 写读书笔记的任务；activities 写三到五个交流活动；assessment 说明评价方式，不设分数。章节范围以通行的版本为准，不确定的版本请说明；不得引用或编造原文；checkNote 提醒教师核对章节范围，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "西游记",
    subject: "ELA",
    subjectZh: "语文",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["文化自信", "语言运用", "思维能力", "审美创造"],
    notes: "五年级下册快乐读书吧。",
  },
});
