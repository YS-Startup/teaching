import { DRAFT_NOTE, asString, defineCnFeature, lines, list, note, record, s, type Infer } from "../shared";

/**
 * 古诗词教学: reading guidance, the images and what they mean, the feeling,
 * word glosses, the background, questions and how to recite a poem, from its
 * title or its lines. A wrong gloss or an invented line is worse than no
 * draft, so the offline provider holds a small bank of poems it knows, takes
 * a poem from the bank only when one of its lines is in the text (a title
 * alone is not enough: more than one poem answers to the same title), and
 * says so when it cannot tell which poem is meant; the model is told to
 * write what is not known rather than to invent it. Every fact is for the
 * teacher to check.
 */

const SHAPE = record({
  /** 诗题和作者 */
  title: s(),
  /** 朗读指导: rhythm and tone. */
  reading: list(),
  /** 意象: each image and what it means. */
  images: list(record({ image: s(), meaning: s() })),
  /** 情感 */
  emotion: s(),
  /** 注释: each word and its gloss. */
  glosses: list(record({ word: s(), gloss: s() })),
  /** 写作背景 */
  background: s(),
  /** 思考题 */
  questions: list(),
  /** 背诵指导 */
  recitation: list(),
  checkNote: s(),
});

export type PoetryTeachingDraft = Infer<typeof SHAPE>;

export interface PoetryTeachingInput {
  /** The poem's title or its lines, as the teacher pasted them. */
  text: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  notes: string;
}

interface Poem {
  title: string;
  author: string;
  lines: string[];
  reading: string[];
  images: { image: string; meaning: string }[];
  emotion: string;
  glosses: { word: string; gloss: string }[];
  background: string;
  questions: string[];
  recitation: string[];
}

const POEMS: Poem[] = [
  {
    title: "静夜思",
    author: "唐·李白",
    lines: ["床前明月光，疑是地上霜。", "举头望明月，低头思故乡。"],
    reading: [
      "五言绝句，一般按“二三”停顿：床前/明月光，疑是/地上霜。举头/望明月，低头/思故乡。",
      "语速放慢，把“霜”和“故乡”读得轻一些，读出深夜的安静。",
    ],
    images: [
      { image: "明月", meaning: "常用来寄托思乡之情。" },
      { image: "霜", meaning: "诗人把月光看成地上的霜，写出夜深、清冷的感觉。" },
      { image: "举头、低头", meaning: "两个动作相对，写出诗人由望月到思乡的心情变化。" },
    ],
    emotion: "诗人客居他乡，看到月光引起的思乡之情。",
    glosses: [
      { word: "疑", gloss: "好像，似乎。" },
      { word: "举头", gloss: "抬头。" },
      { word: "思", gloss: "思念。" },
    ],
    background: "一般认为是李白客居他乡时所作，具体时间和地点不详；另有“床前看月光”“举头望山月”等异文，请以教材为准。",
    questions: ["诗人为什么把月光说成“霜”？", "从“举头”“低头”两个动作中，你体会到了诗人怎样的心情？", "你有过看着月亮想起家人的时候吗？"],
    recitation: ["“疑是地上霜”语调放轻，读出疑惑。", "“举头”稍扬，“低头”放低，“思故乡”放慢收住。"],
  },
  {
    title: "春晓",
    author: "唐·孟浩然",
    lines: ["春眠不觉晓，处处闻啼鸟。", "夜来风雨声，花落知多少。"],
    reading: [
      "五言绝句，一般按“二三”停顿：春眠/不觉晓，处处/闻啼鸟。夜来/风雨声，花落/知多少。",
      "前两句读得轻快，后两句放慢，读出惋惜。",
    ],
    images: [
      { image: "啼鸟", meaning: "用鸟叫声写出春天早晨的生机。" },
      { image: "风雨声", meaning: "是诗人回忆昨夜听到的声音。" },
      { image: "落花", meaning: "诗人由风雨想到花落，流露出惜春之情。" },
    ],
    emotion: "对春天早晨的喜爱，以及由落花引起的淡淡惋惜。",
    glosses: [
      { word: "晓", gloss: "天刚亮的时候。" },
      { word: "闻", gloss: "听见。" },
      { word: "知多少", gloss: "不知多少。" },
    ],
    background: "一般认为是孟浩然隐居时所作，具体年份不详；请以教材注释为准。",
    questions: ["“处处闻啼鸟”写的是看到的还是听到的？为什么这样写？", "诗人为什么由“风雨声”想到“花落”？", "春天的早晨，你听到过哪些声音？"],
    recitation: ["“不觉晓”读得轻松，“处处”略扬。", "“夜来风雨声”放慢，“知多少”读出疑问，句尾放轻。"],
  },
  {
    title: "咏鹅",
    author: "唐·骆宾王",
    lines: ["鹅，鹅，鹅，", "曲项向天歌。", "白毛浮绿水，", "红掌拨清波。"],
    reading: ["开头三个“鹅”字各停一下，读得响亮。", "后面三句按“二三”停顿：曲项/向天歌。白毛/浮绿水，红掌/拨清波。"],
    images: [
      { image: "白毛、绿水", meaning: "白与绿相映，色彩鲜明。" },
      { image: "红掌、清波", meaning: "红与清相映，写出白鹅划水的动态。" },
      { image: "曲项向天歌", meaning: "写出白鹅昂首鸣叫的神态。" },
    ],
    emotion: "对白鹅的喜爱和儿童观察事物时的天真情趣。",
    glosses: [
      { word: "曲项", gloss: "弯曲着长脖子。项，脖子。" },
      { word: "拨", gloss: "划动。" },
    ],
    background: "相传是骆宾王七岁时所作，并无定论；请以教材注释为准。",
    questions: ["诗中用了哪些表示颜色的词？它们写出了什么？", "“浮”和“拨”两个动词写出了白鹅怎样的动作？", "你能仿照“白毛浮绿水”说一句描写小动物的话吗？"],
    recitation: ["三个“鹅”字一声比一声高。", "“浮”字读得轻，“拨”字读得有力，读出白鹅的活泼。"],
  },
  {
    title: "望庐山瀑布",
    author: "唐·李白",
    lines: ["日照香炉生紫烟，", "遥看瀑布挂前川。", "飞流直下三千尺，", "疑是银河落九天。"],
    reading: [
      "七言绝句，一般按“二二三”停顿：日照/香炉/生紫烟，遥看/瀑布/挂前川。飞流/直下/三千尺，疑是/银河/落九天。",
      "读出瀑布由上而下的气势，后两句语调上扬。",
    ],
    images: [
      { image: "香炉、紫烟", meaning: "写阳光照在香炉峰上、云雾缭绕的景象。" },
      { image: "瀑布挂前川", meaning: "一个“挂”字把瀑布写成静止的白练，写出远看的样子。" },
      { image: "银河落九天", meaning: "用夸张和想象写出瀑布从高处倾泻而下的气势。" },
    ],
    emotion: "对庐山瀑布壮美景色的赞叹。",
    glosses: [
      { word: "香炉", gloss: "指香炉峰。" },
      { word: "遥看", gloss: "远远地看。" },
      { word: "川", gloss: "河流。" },
      { word: "九天", gloss: "天的最高处。" },
    ],
    background: "一般认为是李白游览庐山时所作，具体年份不详；诗中“三千尺”是夸张，不是实测；请以教材注释为准。",
    questions: ["“挂”字写出了瀑布怎样的样子？", "“三千尺”和“银河落九天”是写实还是想象？这样写有什么好处？", "你还读过李白的哪些诗？它们有什么共同的特点？"],
    recitation: ["“生紫烟”读得柔和，“挂前川”读得平稳。", "“飞流直下”语速加快，“三千尺”读得高，“落九天”放慢收住。"],
  },
  {
    title: "登鹳雀楼",
    author: "唐·王之涣",
    lines: ["白日依山尽，", "黄河入海流。", "欲穷千里目，", "更上一层楼。"],
    reading: [
      "五言绝句，一般按“二三”停顿：白日/依山尽，黄河/入海流。欲穷/千里目，更上/一层楼。",
      "前两句读得开阔，后两句读得有力。",
    ],
    images: [
      { image: "白日依山尽", meaning: "写傍晚太阳挨着群山落下的景象。" },
      { image: "黄河入海流", meaning: "写黄河奔流向大海的壮阔。" },
      { image: "更上一层楼", meaning: "由景入理，说明站得高才能看得远。" },
    ],
    emotion: "诗人开阔的胸襟，以及不断向上、追求更远境界的志向。",
    glosses: [
      { word: "依", gloss: "依傍，挨着。" },
      { word: "尽", gloss: "消失。" },
      { word: "欲", gloss: "想要。" },
      { word: "穷", gloss: "尽，这里指看尽。" },
    ],
    background: "鹳雀楼旧址在今山西永济，因常有鹳雀停留而得名；一般认为是王之涣登楼时所作，具体年份不详。",
    questions: ["前两句写的是什么时候的景色？从哪些词看出来的？", "“欲穷千里目，更上一层楼”告诉我们什么道理？", "生活中有没有“站得高才能看得远”的例子？"],
    recitation: ["“依山尽”读得缓慢，“入海流”读得悠长。", "后两句一字一顿，“更上一层楼”读出向上的力量。"],
  },
  {
    title: "游子吟",
    author: "唐·孟郊",
    lines: ["慈母手中线，游子身上衣。", "临行密密缝，意恐迟迟归。", "谁言寸草心，报得三春晖。"],
    reading: [
      "五言古诗，按“二三”停顿：慈母/手中线，游子/身上衣。临行/密密缝，意恐/迟迟归。谁言/寸草心，报得/三春晖。",
      "前四句读得平实，后两句放慢，读出感恩。",
    ],
    images: [
      { image: "手中线、身上衣", meaning: "一针一线写出母亲对孩子的牵挂。" },
      { image: "密密缝", meaning: "“密密”写出母亲缝得细密、用心。" },
      { image: "寸草、三春晖", meaning: "用小草和春天的阳光比喻子女的孝心和母爱。" },
    ],
    emotion: "对母爱的赞美，以及子女难以报答母爱的感恩与愧疚。",
    glosses: [
      { word: "游子", gloss: "离家在外的人。" },
      { word: "临行", gloss: "将要出发的时候。" },
      { word: "意恐", gloss: "心里担心。" },
      { word: "寸草心", gloss: "小草般微弱的孝心。" },
      { word: "三春晖", gloss: "春天温暖的阳光，比喻母爱。" },
    ],
    background: "题下有作者自注“迎母溧上作”，一般认为是孟郊迎接母亲时所作；具体年份请以教材注释为准。",
    questions: ["母亲为什么把衣服缝得“密密”的？", "“寸草”和“三春晖”分别比喻什么？", "你的家人做过哪些让你难忘的小事？"],
    recitation: ["“密密缝”读得轻而慢，“迟迟归”读出牵挂。", "“谁言”略扬，“报得三春晖”放慢，声音放轻。"],
  },
  {
    title: "绝句",
    author: "唐·杜甫",
    lines: ["两个黄鹂鸣翠柳，", "一行白鹭上青天。", "窗含西岭千秋雪，", "门泊东吴万里船。"],
    reading: [
      "七言绝句，一般按“二二三”停顿：两个/黄鹂/鸣翠柳，一行/白鹭/上青天。窗含/西岭/千秋雪，门泊/东吴/万里船。",
      "全诗色彩明丽，读得明朗、舒展。",
    ],
    images: [
      { image: "黄鹂、翠柳", meaning: "黄与绿相映，写出春天的生机。" },
      { image: "白鹭、青天", meaning: "白与青相映，写出开阔的天空。" },
      { image: "西岭千秋雪", meaning: "从窗口望见的远景，“千秋”写出时间的久远。" },
      { image: "东吴万里船", meaning: "门外停泊的船只，“万里”写出空间的遥远。" },
    ],
    emotion: "诗人居成都草堂时，面对明丽春景的愉悦和开阔的心情。",
    glosses: [
      { word: "鸣", gloss: "鸟叫。" },
      { word: "含", gloss: "包含。这里指从窗口看出去，景物像被窗框框住。" },
      { word: "泊", gloss: "停船。" },
      { word: "西岭", gloss: "成都西面的岷山。" },
    ],
    background: "一般认为是杜甫居成都草堂时所作，具体年份不详；“千秋”“万里”是夸张的说法；请以教材注释为准。",
    questions: ["诗中写了哪几种颜色？它们给你怎样的感觉？", "“含”字写出了诗人从窗口看景物的什么感受？", "后两句和前两句看到的景物有什么不同？"],
    recitation: ["前两句读得轻快，“鸣”“上”读得灵动。", "后两句放慢，“千秋雪”“万里船”读得悠远。"],
  },
  {
    title: "村居",
    author: "清·高鼎",
    lines: ["草长莺飞二月天，", "拂堤杨柳醉春烟。", "儿童散学归来早，", "忙趁东风放纸鸢。"],
    reading: [
      "七言绝句，一般按“二二三”停顿：草长/莺飞/二月天，拂堤/杨柳/醉春烟。儿童/散学/归来早，忙趁/东风/放纸鸢。",
      "前两句读得舒缓，后两句读得轻快。",
    ],
    images: [
      { image: "草长莺飞", meaning: "写早春草木生长、黄莺飞舞的景象。" },
      { image: "杨柳、春烟", meaning: "“醉”字把杨柳写得像人一样陶醉在春雾里。" },
      { image: "纸鸢", meaning: "风筝。写儿童放风筝的快乐。" },
    ],
    emotion: "对早春景色的喜爱和对儿童生活的赞美。",
    glosses: [
      { word: "莺", gloss: "黄莺，一种鸣声悦耳的鸟。" },
      { word: "拂堤", gloss: "轻轻擦过堤岸。" },
      { word: "散学", gloss: "放学。" },
      { word: "纸鸢", gloss: "风筝。" },
    ],
    background: "一般认为是高鼎居住乡村时所作，具体年份不详；请以教材注释为准。",
    questions: ["“醉”字写出了杨柳怎样的样子？", "诗的前两句写景，后两句写人，这样安排有什么好处？", "你放过风筝吗？当时的天气和心情怎样？"],
    recitation: ["“醉春烟”读得柔和、缓慢。", "“归来早”“放纸鸢”读得轻快，读出孩子的兴奋。"],
  },
  {
    title: "悯农",
    author: "唐·李绅",
    lines: ["锄禾日当午，", "汗滴禾下土。", "谁知盘中餐，", "粒粒皆辛苦。"],
    reading: [
      "五言绝句，一般按“二三”停顿：锄禾/日当午，汗滴/禾下土。谁知/盘中餐，粒粒/皆辛苦。",
      "前两句读得沉重，后两句读得恳切。",
    ],
    images: [
      { image: "日当午", meaning: "正午的太阳，写出农民劳作的炎热和辛苦。" },
      { image: "汗滴禾下土", meaning: "汗水滴进禾苗下的泥土，写出劳动的艰辛。" },
      { image: "盘中餐", meaning: "碗里的饭粒，与前面的汗水相对。" },
    ],
    emotion: "对农民辛苦劳动的同情，以及对粮食的珍惜。",
    glosses: [
      { word: "锄禾", gloss: "给禾苗松土除草。" },
      { word: "餐", gloss: "饭。" },
      { word: "皆", gloss: "都。" },
    ],
    background: "是李绅《悯农二首》中的第二首；具体作年不详，请以教材注释为准。",
    questions: ["“汗滴禾下土”写出了农民怎样的劳动情景？", "诗人为什么说“粒粒皆辛苦”？", "我们吃饭时应该怎样做？"],
    recitation: ["“日当午”读得重，“汗滴”放慢。", "“谁知”略扬，“皆辛苦”一字一顿。"],
  },
  {
    title: "早发白帝城",
    author: "唐·李白",
    lines: ["朝辞白帝彩云间，", "千里江陵一日还。", "两岸猿声啼不住，", "轻舟已过万重山。"],
    reading: [
      "七言绝句，一般按“二二三”停顿：朝辞/白帝/彩云间，千里/江陵/一日还。两岸/猿声/啼不住，轻舟/已过/万重山。",
      "全诗读得轻快，后两句语速加快。",
    ],
    images: [
      { image: "彩云间", meaning: "白帝城地势高峻，早晨云霞缭绕。" },
      { image: "轻舟", meaning: "一个“轻”字写出船行迅疾和诗人轻松的心情。" },
      { image: "万重山", meaning: "层层叠叠的山，“已过”写出行程之快。" },
    ],
    emotion: "诗人遇赦东归时轻松、愉快的心情。",
    glosses: [
      { word: "朝", gloss: "早晨。" },
      { word: "辞", gloss: "告别。" },
      { word: "还", gloss: "返回。" },
    ],
    background: "一般认为是李白流放途中遇赦、乘舟东归时所作；具体年份请以教材注释为准。",
    questions: ["“轻舟”的“轻”字写出了什么？", "诗中哪些词写出了船行得快？", "从这首诗中，你能读出诗人怎样的心情？"],
    recitation: ["“彩云间”读得高远。", "“啼不住”读得连续，“已过万重山”读得轻快。"],
  },
];

/** The text without punctuation or spaces, so that a line matches however it was typed. */
function strip(text: string): string {
  return text.replace(/[\s，。！？、；：,.!?;:“”‘’"'（）()《》〈〉【】\[\]—…·]/g, "");
}

/** The poem one of whose lines the text holds, if the bank has it. */
function findPoem(text: string): Poem | undefined {
  const key = strip(text);
  return POEMS.find((poem) => poem.lines.some((line) => key.includes(strip(line))));
}

/**
 * A title the teacher typed, and what follows it. A title in book marks may
 * have its author before the marks and 其一 after them; a bare title is a few
 * characters with no sentence mark in them, and may have its author after a
 * space. `lines` is what was typed under the title, `shown` the title as it
 * reads, and `title` what it names.
 */
function typedTitle(text: string): { title: string; shown: string; author: string; lines: string } | undefined {
  // 其一 and the like stand alone after the marks; anything longer after them is a line of the poem.
  const numbered = text.match(/^([一-鿿·]{1,4})?《([^》\n]{1,30})》([一-鿿·]{0,8})[。.！!？?；;：:，,]*$/);
  const whole = numbered ?? text.match(/^([一-鿿·]{1,4})?《([^》\n]{1,30})》/);
  if (whole) {
    const [matched, author = "", inMarks, after = ""] = whole;
    return { author, title: `${inMarks}${after}`, shown: `《${inMarks}》${after}`, lines: text.slice(matched.length) };
  }
  const bare = text.match(/^([一-鿿·]{2,12})(?:[ \t]+([一-鿿·]{1,4}))?[。.！!？?；;：:，,]*$/);
  if (bare) return { author: bare[2] ?? "", title: bare[1], shown: `《${bare[1]}》`, lines: "" };
  return undefined;
}

function demo(p: PoetryTeachingInput): PoetryTeachingDraft {
  const text = asString(p.text).trim();
  const notes = asString(p.notes).trim();
  const poem = findPoem(text);

  if (poem) {
    return {
      title: `${poem.title}（${poem.author}）`,
      reading: [...poem.reading],
      images: poem.images.map((image) => ({ ...image })),
      emotion: poem.emotion,
      glosses: poem.glosses.map((gloss) => ({ ...gloss })),
      background: poem.background,
      questions: [...poem.questions],
      recitation: [...poem.recitation],
      checkNote: note(
        "请逐条核对注释、意象分析和写作背景；诗的版本、字词释义和作年以教材和工具书为准。",
        notes ? "离线提供方无法使用您填写的备注。" : "",
        DRAFT_NOTE,
      ),
    };
  }

  const first = lines(text)[0] ?? "";
  // A title with no lines under it does not say which poem is meant, and a title the bank holds may be another poet's.
  const named = typedTitle(text);
  const titleAlone = named !== undefined && strip(named.lines).length < 4;
  const assumed =
    named && titleAlone
      ? POEMS.find((poem) => poem.title === named.title && (!named.author || poem.author.includes(named.author)))
      : undefined;
  const name = assumed
    ? `${assumed.title}（${assumed.author}）`
    : named
      ? `${named.shown}${named.author ? `（${named.author}）` : ""}`
      : "";
  const unknown = titleAlone ? "只凭题目无法确定是哪一首诗" : "离线提供方没有收录这首诗";
  return {
    title: name || (first.length > 30 ? `${first.slice(0, 30)}…` : first),
    reading: [
      "先读准字音，再标出节奏：五言一般按“二三”停顿，七言一般按“二二三”停顿。",
      "借助注释和工具书理解诗句的意思，再读出诗人的情感。",
    ],
    images: [],
    emotion: `${unknown}，无法代为概括情感；请结合诗中的意象和注释，说说诗人表达了怎样的情感。`,
    glosses: [],
    background: `${unknown}，写作背景请查阅教材注释或鉴赏资料，核对后再使用。`,
    questions: [
      "诗中写了哪些景物？它们让你想到了什么？",
      "哪一句最打动你？为什么？",
      "诗人在这首诗里表达了怎样的情感？从哪些词句看出来的？",
      "如果要把这首诗画成一幅画，你会画什么？",
    ],
    recitation: ["先按节奏读通，再读出情感。", "语速放慢，重音落在最能表现情感的字词上。"],
    checkNote: note(
      titleAlone
        ? assumed
          ? `题目与题库中的${name}相同，但粘贴的文字里没有它的诗句，无法确认是不是这一首；暂按这一首处理，未给出诗句、注释、意象和背景，以上问题适用于任何一首诗。`
          : `暂按题目${name}处理；${unknown}，未给出诗句、注释、意象和背景，以上问题适用于任何一首诗。`
        : "离线提供方没有收录这首诗，以上问题适用于任何一首诗；意象、情感和背景请结合教材注释和鉴赏资料补充。",
      "请逐条核对注释和写作背景；诗的版本、字词释义和作年以教材和工具书为准。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnPoetryTeaching = defineCnFeature("cn_poetry_teaching", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学语文教师起草一份古诗词教学设计，输入是诗的题目或诗句。用简体中文。title 写诗题和作者；reading 写两到三条朗读指导（节奏、语气）；images 列出诗中的意象及其含义；emotion 用一两句话概括诗人的情感；glosses 列出需要注释的字词和释义；background 只写有依据的写作背景，并说明哪些情况尚不能确定，不要编造作年或生平细节；questions 写三到四个引导学生理解的问题；recitation 写两到三条背诵和朗读的建议。不得引用或编造诗文以外的原文；checkNote 提醒教师逐条核对注释、意象分析和背景，并说明这是 AI 草稿。",
  demo,
  sample: {
    text: "床前明月光，疑是地上霜。举头望明月，低头思故乡。",
    subject: "ELA",
    subjectZh: "语文",
    gradeLevel: 5,
    stage: "小学",
    notes: "",
  },
});
