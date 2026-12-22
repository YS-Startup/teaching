import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 字词句基础: a review of the basics of a lesson or a unit: polyphonic
 * characters, synonyms and antonyms, collocations, model sentences and the
 * pitfalls. The offline provider holds a general bank and lets the focus in
 * the topic decide which part of it is given in full; a lesson title it does
 * not hold gets the general bank and a check note that says so.
 */

const SHAPE = record({
  /** 多音字: the character, its readings, and a sentence that uses them. */
  polyphonic: list(record({ character: s(), readings: list(), example: s() })),
  /** 近义词、反义词 */
  synonyms: list(record({ word: s(), synonyms: list(), antonyms: list() })),
  /** 词语搭配 */
  collocations: list(),
  /** 造句 */
  sentences: list(record({ word: s(), sentence: s() })),
  /** 易错点 */
  pitfalls: list(),
  checkNote: s(),
});

export type WordsReviewDraft = Infer<typeof SHAPE>;

export interface WordsReviewInput {
  /** What the review is for: a focus such as 多音字, or a lesson or unit title. */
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

const POLYPHONIC = [
  { character: "行", readings: ["xíng", "háng"], example: "他旅行（xíng）时路过一家银行（háng）。" },
  { character: "长", readings: ["cháng", "zhǎng"], example: "小树长（zhǎng）出了长长的（cháng）枝条。" },
  { character: "得", readings: ["dé", "de", "děi"], example: "这件事得（děi）认真做，做得（de）好才能得（dé）到表扬。" },
  { character: "觉", readings: ["jué", "jiào"], example: "他睡觉（jiào）前，觉（jué）得口渴。" },
  { character: "处", readings: ["chù", "chǔ"], example: "他住在住处（chù），和同学相处（chǔ）得很好。" },
  { character: "散", readings: ["sàn", "sǎn"], example: "散（sàn）会后，他把散（sǎn）落的资料收拾好。" },
  { character: "挑", readings: ["tiāo", "tiǎo"], example: "他挑（tiāo）了一担水，挑（tiǎo）灯夜读。" },
  { character: "兴", readings: ["xīng", "xìng"], example: "他兴（xīng）奋地说起自己的兴趣（xìng）。" },
  { character: "模", readings: ["mó", "mú"], example: "这个模（mó）型的模（mú）样很逼真。" },
  { character: "朝", readings: ["cháo", "zhāo"], example: "他朝（cháo）着朝阳（zhāo）升起的方向走去。" },
  { character: "重", readings: ["zhòng", "chóng"], example: "这个箱子很重（zhòng），他重（chóng）新搬了一次。" },
];

const SYNONYMS = [
  { word: "宽阔", synonyms: ["广阔", "辽阔"], antonyms: ["狭窄"] },
  { word: "安静", synonyms: ["宁静", "寂静"], antonyms: ["热闹", "喧闹"] },
  { word: "著名", synonyms: ["闻名", "有名"], antonyms: ["无名"] },
  { word: "慈爱", synonyms: ["慈祥", "仁爱"], antonyms: ["凶狠", "冷酷"] },
  { word: "勇敢", synonyms: ["英勇", "大胆"], antonyms: ["胆小", "怯懦"] },
  { word: "赞美", synonyms: ["赞扬", "称赞"], antonyms: ["批评", "责备"] },
  { word: "犹豫", synonyms: ["迟疑", "踌躇"], antonyms: ["果断", "坚决"] },
  { word: "温暖", synonyms: ["暖和", "温热"], antonyms: ["寒冷", "冰冷"] },
  { word: "仔细", synonyms: ["认真", "细心"], antonyms: ["马虎", "粗心"] },
  { word: "复杂", synonyms: ["繁杂", "繁琐"], antonyms: ["简单", "单纯"] },
];

const COLLOCATIONS = [
  "温暖的阳光",
  "宽阔的草原",
  "茂密的树林",
  "清澈的河水",
  "明亮的眼睛",
  "弯弯的月亮",
  "安静地听",
  "认真地写",
  "勇敢地面对",
  "热烈地鼓掌",
  "提高成绩",
  "改正错误",
  "发扬风格",
  "端正态度",
  "积累经验",
];

const SENTENCES = [
  { word: "宽阔", sentence: "宽阔的操场上，同学们正在做游戏。" },
  { word: "安静", sentence: "阅览室里很安静，大家都在静静地看书。" },
  { word: "著名", sentence: "西湖是我国著名的风景区。" },
  { word: "慈爱", sentence: "奶奶用慈爱的目光看着我。" },
  { word: "勇敢", sentence: "他勇敢地承认了自己的错误。" },
  { word: "赞美", sentence: "诗人用优美的语言赞美春天的西湖。" },
  { word: "犹豫", sentence: "他犹豫了一下，还是举起了手。" },
  { word: "温暖", sentence: "春天的阳光照在身上，温暖极了。" },
  { word: "仔细", sentence: "他仔细地检查了一遍试卷。" },
  { word: "复杂", sentence: "这道题看起来复杂，想清楚了就很简单。" },
];

const PITFALLS = [
  "多音字要看它在词语中的意思再定读音，如“银行”读 háng，“行人”读 xíng。",
  "近义词不能只看意思相近，还要看搭配的对象和感情色彩，如“慈爱”多用来形容长辈。",
  "反义词一般要和原词字数相同、词性相同，如“宽阔—狭窄”，不要写成“宽阔—很窄”。",
  "造句时要把词语放进具体的语境里，不要只把词语换进一个现成的句子。",
  "词语搭配要符合习惯，如“改正错误”不能说成“改正成绩”。",
  "注意形近字和同音字，如“己、已、巳”和“辩、辨、辫”。",
  "关联词要成对使用，如“因为……所以……”“虽然……但是……”。",
  "修改病句先找病因：成分残缺、搭配不当、词序颠倒、重复啰嗦、前后矛盾。",
];

type Kind = "polyphonic" | "synonyms" | "collocations" | "sentences" | "pitfalls";

const FOCUS: { match: RegExp; label: string; kind: Kind }[] = [
  { match: /多音字|读音|字音/, label: "多音字", kind: "polyphonic" },
  { match: /近义词|同义词|反义词/, label: "近义词和反义词", kind: "synonyms" },
  { match: /搭配/, label: "词语搭配", kind: "collocations" },
  { match: /造句|句式|仿写|关联词|修辞/, label: "造句", kind: "sentences" },
  { match: /病句|形近字|同音字|易错/, label: "易错点", kind: "pitfalls" },
];

/** How much of each part is given: in full for the focus, a few for the rest. */
const IN_FULL = 8;
const A_FEW = 3;
const GENERAL = 4;

function demo(p: WordsReviewInput): WordsReviewDraft {
  const topic = asString(p.topic, "本次复习").trim() || "本次复习";
  const notes = asString(p.notes).trim();
  // The topic decides the focus; the notes are only read when the topic names none.
  const focus = FOCUS.find((entry) => entry.match.test(topic)) ?? FOCUS.find((entry) => entry.match.test(notes));
  const take = <T>(items: T[], kind: Kind): T[] =>
    items.slice(0, focus ? (focus.kind === kind ? IN_FULL : A_FEW) : GENERAL);

  return {
    polyphonic: take(POLYPHONIC, "polyphonic").map((entry) => ({ ...entry, readings: [...entry.readings] })),
    synonyms: take(SYNONYMS, "synonyms").map((entry) => ({ ...entry, synonyms: [...entry.synonyms], antonyms: [...entry.antonyms] })),
    collocations: [...take(COLLOCATIONS, "collocations")],
    sentences: take(SENTENCES, "sentences").map((entry) => ({ ...entry })),
    pitfalls: [
      ...(focus ? [] : [`“${topic}”中的字词请结合课文语境理解，不要脱离课文单独记忆。`]),
      ...take(PITFALLS, "pitfalls"),
    ],
    checkNote: note(
      focus
        ? `本次复习重点是${focus.label}，其余各项各选了几条作为练习。`
        : `离线提供方没有收录“${topic}”的词语表，以上是通用的字词句练习；请按本课或本单元的生字词调整。`,
      "多音字的读音、近反义词和搭配以教材和《现代汉语词典》为准。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnWordsReview = defineCnFeature("cn_words_review", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学语文教师起草一份字词句基础练习，输入是复习主题或课文名称。用简体中文。polyphonic 列出多音字，每个字写 character、readings（带声调的拼音）和 example（用上这些读音的例句，读音标在括号里）；synonyms 列出词语，每个词写 word、synonyms（近义词）和 antonyms（反义词）；collocations 列出词语搭配；sentences 为词语各造一个句子；pitfalls 写几条易错提醒。读音、近反义词和搭配以教材和《现代汉语词典》为准，不要编造；checkNote 提醒教师核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "多音字复习",
    subject: "ELA",
    subjectZh: "语文",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["文化自信", "语言运用", "思维能力", "审美创造"],
    notes: "",
  },
});
