import { DRAFT_NOTE, asNumber, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 作文命题: a writing prompt on a theme: the title, the material, the
 * requirements, angles to write from and what the marking will look for.
 * The material is an original description of a situation, never a quotation
 * from a text. The offline provider holds the themes a primary or junior
 * class writes on most; for any other theme it gives a general frame and
 * says so.
 */

const SHAPE = record({
  /** 题目 */
  title: s(),
  /** 材料 */
  material: s(),
  /** 要求 */
  requirements: list(),
  /** 写作角度 */
  angles: list(),
  /** 评分关注点 */
  scoringFocus: list(),
  checkNote: s(),
});

export type EssayPromptDraft = Infer<typeof SHAPE>;

export interface EssayPromptInput {
  /** The theme, or the unit's writing topic, as the teacher typed it. */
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

interface Theme {
  match: RegExp;
  title: string;
  /** The title for a topic that names what is to be written about, when one title does not fit all. */
  titleFor?: (topic: string) => string;
  material: string;
  requirements: string[];
  angles: string[];
  scoringFocus: string[];
}

/** The more specific themes first, so that a genre in the topic wins over a theme word inside it. */
const THEMES: Theme[] = [
  {
    match: /写人|自画像|猜猜他是谁|有特点的人|偶像|榜样/,
    title: "身边那个有特点的人",
    material: "每个人都有自己的特点。写人，不是把一个人从头到脚写一遍，而是写出他最特别的地方。",
    requirements: ["选一个自己熟悉的人。", "通过一件事或几个细节写出他的特点。", "语句通顺，段落分明，标点正确。"],
    angles: ["外貌或习惯上的一个特点。", "一件能表现他性格的事。", "他常说的一句话或口头禅。"],
    scoringFocus: ["特点是否鲜明。", "事例是否典型。", "描写是否具体。"],
  },
  {
    match: /写事|记事|一件事|难忘的事/,
    title: "一件难忘的事",
    material: "生活中总有一些事让你难忘。把它的经过写下来，让读的人也能看到当时的场面。",
    requirements: ["写清事情的起因、经过和结果。", "把最关键的场面写具体。", "结尾写出自己的感受。"],
    angles: ["一次成功的经历。", "一次难忘的教训。", "一次意外的收获。"],
    scoringFocus: ["经过是否清楚。", "场面是否具体。", "感受是否真实。"],
  },
  {
    match: /想象|童话|科幻|创编|未来/,
    title: "这样想象真有趣",
    material: "展开想象，把一个奇妙的故事写下来。想象要奇特，也要合乎情理。",
    requirements: ["想象要新奇，但故事里的事要说得通。", "故事要有起因、经过和结果。", "语言生动，标点正确。"],
    angles: ["一只有特殊本领的小动物。", "二十年后的家乡。", "一次奇妙的旅行。"],
    scoringFocus: ["想象是否新颖。", "情节是否完整。", "描写是否具体。"],
  },
  {
    match: /写景|景物|自然|四季|春天|夏天|秋天|冬天|公园|家乡|游记|游览/,
    title: "这儿真美",
    material: "四季的景物各有特点。写景的关键，是抓住最吸引你的那一点，按一定的顺序写下来。",
    requirements: ["按一定的顺序写景，如由远到近或移步换景。", "抓住景物的特点，可以用上比喻或拟人。", "写出自己的感受。"],
    angles: ["校园的一角。", "家乡的一个季节。", "一次游览的经历。"],
    scoringFocus: ["顺序是否清楚。", "特点是否抓准。", "描写是否具体生动。"],
  },
  {
    match: /写物|状物|植物|动物|介绍一种事物|物品/,
    title: "我熟悉的一件物品",
    titleFor: (topic) => (/植物/.test(topic) ? "我的植物朋友" : /动物/.test(topic) ? "我的动物朋友" : "我熟悉的一件物品"),
    material: "写一种自己熟悉的植物、动物或物品，先仔细观察，再把它的样子和特点写下来。",
    requirements: ["仔细观察，抓住它最突出的特点。", "按一定的顺序写，如由整体到局部。", "可以用上比喻、拟人等手法，写出自己的喜爱之情。"],
    angles: ["写它的样子和颜色。", "写一件能表现它特点的事。", "写它和你的关系，或它给你带来的感受。"],
    scoringFocus: ["特点是否鲜明。", "顺序是否清楚。", "描写是否具体，是否写出了自己的感受。"],
  },
  {
    match: /读书|阅读|名著|好书|一本书|课外书|书的故事/,
    title: "我与一本书的故事",
    material: "读书不仅让我们获得知识，也常常改变我们看世界的方式。",
    requirements: ["写清这本书的大致内容和吸引你的地方。", "结合自己的经历写出读书的收获。", "语句通顺，段落分明。"],
    angles: ["一本书改变了我的一件事。", "和家人、同学共读的经历。", "向同学推荐一本好书。"],
    scoringFocus: ["是否结合了书中的具体内容。", "感受是否真实、具体。", "表达是否清楚。"],
  },
  {
    match: /传统|节日|春节|中秋|端午|元宵|非遗|文化|习俗/,
    title: "我身边的传统文化",
    material: "传统节日和习俗就在我们的生活中：贴春联、包粽子、赏月、剪纸……",
    requirements: ["选一种自己熟悉的传统节日或习俗。", "写清它的做法或过程。", "写出自己的体验和感受。"],
    angles: ["家里过年的一个习俗。", "一次参观非遗的经历。", "学做一道传统节日的食品。"],
    scoringFocus: ["过程是否写清楚。", "是否写出了自己的体验。", "介绍是否准确。"],
  },
  {
    match: /科技|人工智能|AI|网络|互联网|机器人|科学|信息/,
    title: "科技让生活更美好",
    material: "科技改变了我们的生活方式，也带来了新的问题。",
    requirements: ["选一个自己熟悉的科技产品或现象。", "写清它给生活带来的变化。", "写出自己的看法。"],
    angles: ["家里的一件智能设备。", "一次用科技解决问题的经历。", "对人工智能的一点思考。"],
    scoringFocus: ["对象是否明确。", "变化是否写具体。", "看法是否清楚。"],
  },
  {
    match: /劳动|家务|做.{0,2}菜|做饭|值日|种菜|种花|植树|采摘/,
    title: "我的劳动体验",
    material: "劳动让我们学会动手，也学会珍惜。",
    requirements: ["写清一项劳动的过程。", "写出遇到的困难和解决的办法。", "写出劳动后的感受。"],
    angles: ["学做一道菜。", "一次值日或大扫除。", "种植或养护一盆植物。"],
    scoringFocus: ["过程是否具体。", "困难和解决办法是否写出来。", "感受是否真实。"],
  },
  {
    match: /挫折|困难|失败|坚持|勇气|克服/,
    title: "那次，我战胜了自己",
    material: "成长中总会遇到困难。回想一次你坚持下来，或者重新站起来的经历。",
    requirements: ["写清困难是什么、你是怎么做的。", "把当时的心理活动写具体。", "写出收获或感受。"],
    angles: ["一次比赛或考试失利之后。", "学一项本领时遇到的困难。", "一次勇敢面对的经历。"],
    scoringFocus: ["困难是否写具体。", "过程是否写清楚。", "感受是否真实。"],
  },
  {
    match: /校园|学校|班级|老师|同学|友谊|好朋友|同桌/,
    title: "有你，真好",
    material: "校园里总有一些人、一些事让你难忘：一次合作、一句鼓励、一次误会之后的和解……",
    requirements: ["写清事情的经过。", "通过语言、动作、神态写出人物的特点。", "写出自己的感受。"],
    angles: ["一次难忘的合作。", "一句鼓励我的话。", "和同学的一次误会与和解。"],
    scoringFocus: ["事情是否写清楚。", "人物特点是否鲜明。", "感受是否真实。"],
  },
  {
    match: /亲情|母爱|父爱|妈妈|母亲|父亲|家人|奶奶|爷爷|外婆|外公|姥姥|姥爷/,
    title: "藏在细节里的爱",
    material: "家人的爱常常藏在一件小事里：一句叮嘱、一碗热汤、一把雨伞……",
    requirements: ["选一件具体的小事，不写空泛的赞美。", "通过动作、语言或神态描写表现情感。", "写出自己的感受。"],
    angles: ["雨天里送来的伞。", "厨房里忙碌的身影。", "一次生病时的照顾。"],
    scoringFocus: ["是否选了一件具体的小事。", "细节描写是否到位。", "情感是否真实自然。"],
  },
  {
    match: /成长|长大/,
    title: "那一刻，我长大了",
    material: "回想一个让你觉得自己长大了的瞬间：也许是第一次独自做一件事，也许是第一次理解了别人的难处。",
    requirements: ["写清事情的起因、经过和结果。", "把那一刻的心理活动写具体。", "结尾写出自己的感受或想法。"],
    angles: ["第一次独自完成一件事。", "第一次为家人分担家务。", "一次失败之后重新站起来的经历。"],
    scoringFocus: ["“那一刻”是否写具体。", "心理变化是否写出来。", "感受是否真实。"],
  },
];

function demo(p: EssayPromptInput): EssayPromptDraft {
  const topic = asString(p.topic, "本次习作").trim() || "本次习作";
  const grade = Math.max(1, Math.round(asNumber(p.gradeLevel, 5)));
  const notes = asString(p.notes).trim();
  // The topic decides the theme; the notes are only read when the topic names none.
  const theme = THEMES.find((entry) => entry.match.test(topic)) ?? THEMES.find((entry) => entry.match.test(notes));
  const wordCount = `字数按${grade}年级习作要求确定。`;

  if (theme) {
    return {
      title: `《${theme.titleFor ? theme.titleFor(topic) : theme.title}》`,
      material: theme.material,
      requirements: [...theme.requirements, wordCount],
      angles: [...theme.angles],
      scoringFocus: [...theme.scoringFocus],
      checkNote: note(
        "请结合本单元的习作要求和学生的实际生活，调整题目、材料和要求。",
        notes ? "离线提供方无法使用您填写的备注。" : "",
        DRAFT_NOTE,
      ),
    };
  }

  return {
    title: `《${topic.replace(/[《》]/g, "")}》`,
    material: `围绕“${topic}”，选一件自己经历或见到的事来写。`,
    requirements: ["内容具体，写出真实的经历或见闻。", "按一定的顺序写，段落分明。", "语句通顺，标点正确，书写工整。", wordCount],
    angles: [`写一件与“${topic}”有关的事。`, `写一个与“${topic}”有关的人。`, `写一写自己对“${topic}”的看法和理由。`],
    scoringFocus: ["内容是否具体、真实。", "顺序是否清楚，段落是否分明。", "语句是否通顺，标点是否正确。"],
    checkNote: note(
      "离线提供方没有收录这个主题，以上是通用的命题框架；请结合本单元的习作要求和学生的实际生活，调整题目和材料。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnEssayPrompt = defineCnFeature("cn_essay_prompt", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学语文教师起草一份作文命题，输入是写作主题或单元习作内容。用简体中文。title 写题目；material 写一段材料或情境，材料是原创的情境描述，不得引用或编造任何原文；requirements 写三到四条要求；angles 写三个可以下笔的角度；scoringFocus 写三条本次习作最看重的地方。不得引用课标原文或条目编号；checkNote 提醒教师结合本单元习作要求调整，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "成长",
    subject: "ELA",
    subjectZh: "语文",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["文化自信", "语言运用", "思维能力", "审美创造"],
    notes: "五年级上册习作：写一件事，把成长中的感受写出来。",
  },
});
