import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 文言文疏通: the key words, the particles, sentence translations, where to
 * punctuate, the gist and questions for a passage of classical Chinese. A
 * wrong gloss is worse than none, so the offline provider holds a bank of
 * the eight particles every junior text leans on and a handful of classic
 * sentences; for any other text it gives the method and says the text is not
 * in its bank. Every gloss is for the teacher to check against a dictionary.
 */

const SHAPE = record({
  /** 重点实词 */
  words: list(record({ word: s(), meaning: s() })),
  /** 虚词: each particle, its use, and an example. */
  particles: list(record({ word: s(), usage: s(), example: s() })),
  /** 句子翻译 */
  translations: list(record({ sentence: s(), translation: s() })),
  /** 断句与标点 */
  punctuation: list(),
  /** 文意 */
  gist: s(),
  /** 思考题 */
  questions: list(),
  checkNote: s(),
});

export type ClassicalTextDraft = Infer<typeof SHAPE>;

export interface ClassicalTextInput {
  /** The passage the teacher pasted, with or without punctuation. */
  text: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  notes: string;
}

type Particle = [word: string, usage: string, example: string, source: string];

/** One entry for each use of a particle, with the sentence that shows it. */
const PARTICLES: Particle[] = [
  ["之", "助词，的。", "先天下之忧而忧", "《岳阳楼记》"],
  ["之", "助词，用于主谓之间，取消句子独立性，不译。", "予独爱莲之出淤泥而不染", "《爱莲说》"],
  ["之", "助词，用于主谓之间，取消句子独立性，不译。", "汝之不惠", "《愚公移山》"],
  ["之", "代词，代人或代物，可译为“他、她、它”。", "策之不以其道", "《马说》"],
  ["之", "动词，到、往。", "送孟浩然之广陵", "《黄鹤楼送孟浩然之广陵》"],
  ["之", "助词，宾语前置的标志，不译。", "何陋之有", "《陋室铭》"],
  ["其", "代词，他的、她的、它的、他们的。", "其妻献疑曰", "《愚公移山》"],
  ["其", "代词，其中。", "其一犬坐于前", "《狼》"],
  ["其", "副词，表反问，难道。", "其真无马邪", "《马说》"],
  ["其", "副词，表推测，大概。", "其真不知马也", "《马说》"],
  ["而", "连词，表顺承，就、然后。", "温故而知新", "《论语》"],
  ["而", "连词，表转折，却、但是。", "学而不思则罔", "《论语》"],
  ["而", "连词，表转折，却、但是。", "人不知而不愠", "《论语》"],
  ["而", "连词，表转折，却、但是。", "出淤泥而不染", "《爱莲说》"],
  ["而", "连词，表修饰，连接状语和中心语。", "面山而居", "《愚公移山》"],
  ["而", "连词，表并列。", "中峨冠而多髯者为东坡", "《核舟记》"],
  ["于", "介词，比。", "皆以美于徐公", "《邹忌讽齐王纳谏》"],
  ["于", "介词，到。", "指通豫南，达于汉阴", "《愚公移山》"],
  ["于", "介词，对于。", "万钟于我何加焉", "《鱼我所欲也》"],
  ["于", "介词，在。", "不求闻达于诸侯", "《出师表》"],
  ["以", "介词，用、拿。", "以刀劈狼首", "《狼》"],
  ["以", "介词，按照。", "策之不以其道", "《马说》"],
  ["以", "连词，表目的，来。", "以光先帝遗德", "《出师表》"],
  ["以", "介词，因为。", "不以物喜，不以己悲", "《岳阳楼记》"],
  ["以", "动词，认为。", "皆以美于徐公", "《邹忌讽齐王纳谏》"],
  ["为", "动词，是。", "中轩敞者为舱", "《核舟记》"],
  ["为", "动词，做。", "可以为师矣", "《论语》"],
  ["为", "介词，被。", "舌一吐而二虫尽为所吞", "《童趣》"],
  ["为", "介词，对、向。", "不足为外人道也", "《桃花源记》"],
  ["为", "动词，担任。", "陈胜、吴广皆次当行，为屯长", "《陈涉世家》"],
  ["乃", "副词，才。", "当春乃发生", "《春夜喜雨》"],
  ["乃", "副词，竟然。", "乃不知有汉，无论魏晋", "《桃花源记》"],
  ["乃", "副词，于是、就。", "乃取一葫芦置于地", "《卖油翁》"],
  ["乃", "代词，你、你的。", "家祭无忘告乃翁", "《示儿》"],
  ["盖", "副词，大概。", "盖余之勤且艰若此", "《送东阳马生序》"],
  ["盖", "连词，表原因，因为。", "盖追先帝之殊遇", "《出师表》"],
];

interface Sentence {
  source: string;
  text: string;
  translation: string;
  words: [word: string, meaning: string][];
  gist: string;
  question: string;
}

const SENTENCES: Sentence[] = [
  {
    source: "《论语》",
    text: "学而不思则罔，思而不学则殆。",
    translation: "只学习却不思考，就会感到迷惑；只思考却不学习，就会产生疑惑。",
    words: [
      ["罔", "迷惑。"],
      ["殆", "疑惑。"],
    ],
    gist: "学习要和思考结合起来。",
    question: "你在学习中有没有“学而不思”或“思而不学”的时候？",
  },
  {
    source: "《论语》",
    text: "温故而知新，可以为师矣。",
    translation: "温习学过的知识，可以得到新的理解和体会，就可以凭借这一点做老师了。",
    words: [
      ["温", "温习。"],
      ["故", "旧的、学过的知识。"],
      ["为", "做。"],
    ],
    gist: "温习旧知识能有新体会，就可以做老师了。",
    question: "你温习旧课时，有没有过新的发现？",
  },
  {
    source: "《孟子》",
    text: "鱼，我所欲也；熊掌，亦我所欲也。二者不可得兼，舍鱼而取熊掌者也。",
    translation: "鱼，是我所想要的；熊掌，也是我所想要的。（如果）这两样东西不能同时得到，那就舍弃鱼而选取熊掌。",
    words: [
      ["欲", "想要。"],
      ["得兼", "同时得到。"],
      ["舍", "舍弃。"],
    ],
    gist: "用鱼和熊掌设喻，引出“舍生取义”的道理。",
    question: "如果鱼和熊掌只能选一样，你会选什么？为什么？",
  },
  {
    source: "《岳阳楼记》",
    text: "先天下之忧而忧，后天下之乐而乐。",
    translation: "在天下人忧愁之前先忧愁，在天下人快乐之后才快乐。",
    words: [
      ["先", "在……之前。"],
      ["后", "在……之后。"],
    ],
    gist: "表现作者以天下为己任的抱负。",
    question: "这句话和“不以物喜，不以己悲”有什么联系？",
  },
  {
    source: "《桃花源记》",
    text: "芳草鲜美，落英缤纷。",
    translation: "花草鲜嫩美丽，落花繁多交杂。",
    words: [
      ["鲜美", "新鲜美好，这里指花草鲜嫩美丽。"],
      ["落英", "落花。"],
      ["缤纷", "繁多而纷乱的样子。"],
    ],
    gist: "描写桃花源中美丽的自然景象。",
    question: "“鲜美”在这里和今天的“鲜美”意思一样吗？",
  },
  {
    source: "《爱莲说》",
    text: "予独爱莲之出淤泥而不染，濯清涟而不妖。",
    translation: "我唯独喜爱莲花从淤泥里长出来却不沾染污秽，经过清波洗涤却不显得妖艳。",
    words: [
      ["独", "唯独。"],
      ["染", "沾染（污秽）。"],
      ["濯", "洗。"],
      ["清涟", "水清而有微波。"],
      ["妖", "艳丽。"],
    ],
    gist: "赞美莲花高洁的品格。",
    question: "“出淤泥而不染”在今天可以形容什么样的人？",
  },
  {
    source: "《愚公移山》",
    text: "甚矣，汝之不惠！",
    translation: "你太不聪明了！",
    words: [
      ["甚矣", "严重，太。"],
      ["惠", "同“慧”，聪明。"],
    ],
    gist: "智叟嘲笑愚公，反衬愚公的远见。",
    question: "智叟和愚公，你更赞同谁的做法？",
  },
  {
    source: "《出师表》",
    text: "亲贤臣，远小人，此先汉所以兴隆也。",
    translation: "亲近贤臣，疏远小人，这是西汉之所以兴盛的原因。",
    words: [
      ["亲", "亲近。"],
      ["远", "疏远。"],
      ["所以", "……的原因。"],
    ],
    gist: "诸葛亮劝谏后主亲贤远小。",
    question: "“所以”在这里和今天的用法有什么不同？",
  },
  {
    source: "《陋室铭》",
    text: "斯是陋室，惟吾德馨。",
    translation: "这是简陋的屋子，只因我（住屋的人）品德高尚就不觉简陋。",
    words: [
      ["斯", "这。"],
      ["惟", "只。"],
      ["馨", "能散布很远的香气，这里指德行美好。"],
    ],
    gist: "以德行的高洁说明陋室不陋。",
    question: "作者为什么说“惟吾德馨”？",
  },
  {
    source: "《孙权劝学》",
    text: "但当涉猎，见往事耳。",
    translation: "只是应当粗略地阅读，了解历史罢了。",
    words: [
      ["但", "只。"],
      ["涉猎", "粗略地阅读。"],
      ["往事", "古事，历史。"],
      ["耳", "罢了。"],
    ],
    gist: "孙权劝吕蒙多读书。",
    question: "“但”和“耳”在句中各是什么意思？",
  },
];

/** How a punctuation mark is named. */
const MARKS: Record<string, string> = { "，": "逗号", "。": "句号", "；": "分号", "：": "冒号", "？": "问号", "！": "叹号" };

/** The text without punctuation or spaces, so that a sentence matches however it was typed. */
function strip(text: string): string {
  return text.replace(/[\s，。！？、；：,.!?;:“”‘’"'（）()《》〈〉【】\[\]—…·]/g, "");
}

/** Where the marks of a sentence go, in words. */
function breaks(text: string): string {
  const parts = text.match(/[^，。；：？！]+[，。；：？！]/g) ?? [];
  return `${parts.map((part) => `“${part.slice(0, -1)}”后用${MARKS[part.slice(-1)]}`).join("，")}。`;
}

function demo(p: ClassicalTextInput): ClassicalTextDraft {
  const text = asString(p.text).trim();
  const notes = asString(p.notes).trim();
  const key = strip(text);
  // Only a sentence the passage holds is glossed. The name of a source is not
  // enough: it would bring in the bank's other sentences from the same book.
  const matched = SENTENCES.filter(
    (sentence) => key.includes(strip(sentence.text)) || (key.length >= 8 && strip(sentence.text).includes(key)),
  ).slice(0, 3);
  const covered = matched.reduce((sum, sentence) => sum + strip(sentence.text).length, 0);

  const words: { word: string; meaning: string }[] = [];
  for (const sentence of matched) {
    for (const [word, meaning] of sentence.words) {
      if (!words.some((entry) => entry.word === word)) words.push({ word, meaning });
    }
  }
  // A use is listed once, however many sentences of the text show it.
  const particles: { word: string; usage: string; example: string }[] = [];
  for (const [word, usage, example, source] of PARTICLES) {
    if (!key.includes(strip(example))) continue;
    if (particles.some((entry) => entry.word === word && entry.usage === usage)) continue;
    particles.push({ word, usage, example: `${example}（${source}）` });
  }

  if (matched.length === 0) {
    return {
      words: [
        { word: "通假字", meaning: "找出声旁和本字，如“甚矣，汝之不惠”的“惠”同“慧”。" },
        { word: "一词多义", meaning: "把同一个词在不同句子中的意思列出来，结合语境判断，以课文注释和工具书为准。" },
        { word: "词类活用", meaning: "注意名词用作动词、形容词用作动词等情况，如“一狼洞其中”的“洞”是挖洞的意思。" },
        { word: "古今异义", meaning: "留意和今天意思不同的词，如“芳草鲜美”的“鲜美”是新鲜美好。" },
      ],
      particles: [
        {
          word: "之、其、而、于、以、为、乃、盖",
          usage: "先找出文中的虚词，判断它在句中作代词、介词、连词还是助词，再结合上下文译出。",
          example: "把文中含这些虚词的句子画出来，逐句判断；用法以课文注释和工具书为准。",
        },
      ],
      translations: [
        { sentence: "留", translation: "国号、年号、人名、地名、官名等照抄不译。" },
        { sentence: "替", translation: "把单音节词换成双音节词。" },
        { sentence: "调", translation: "调整语序，如“甚矣，汝之不惠”要译为“你太不聪明了”。" },
        { sentence: "补", translation: "补出省略的成分，如主语、宾语和量词。" },
        { sentence: "删", translation: "删去没有实义的虚词，如发语词和音节助词。" },
      ],
      punctuation: [
        "先通读两遍，大致了解文意，再按“句意完整处断开”的原则标点。",
        "句末用句号、问号或叹号；句中停顿用逗号；“曰”后用冒号和引号。",
        "主谓之间一般不断开；偏正短语、介宾短语中间不断开。",
        "遇到疑难处，对照课文注释或工具书核实，不要凭感觉断句。",
      ],
      gist: "离线提供方没有收录这段文字，无法代为概括；请按“谁做了什么、结果怎样”的顺序，用一两句话写出段意。",
      questions: [
        "文中哪些词的意思和现代汉语不同？",
        "哪些句子可以按“留、替、调、补、删”的方法翻译？试着译一译。",
        "文中的“之”“而”等虚词各是什么用法？",
      ],
      checkNote: note(
        "请对照《古汉语常用字字典》等工具书和课文注释，逐条核对每个词的释义、每个虚词的用法和每句的翻译。",
        "离线提供方没有收录这段文字，以上是疏通文言文的方法；词义、虚词用法和翻译请结合注释和工具书完成。",
        notes ? "离线提供方无法使用您填写的备注。" : "",
        DRAFT_NOTE,
      ),
    };
  }

  return {
    words,
    particles:
      particles.length > 0
        ? particles
        : [
            {
              word: "虚词",
              usage: "这段文字中的虚词用法，请对照课文注释和工具书判断。",
              example: "先找出文中的“之、其、而、于、以、为、乃、盖”等虚词，再逐句判断。",
            },
          ],
    translations: matched.map((sentence) => ({ sentence: sentence.text, translation: sentence.translation })),
    punctuation: matched.map((sentence) => `${sentence.source}：${breaks(sentence.text)}`),
    gist: matched.map((sentence) => `${sentence.source}：${sentence.gist}`).join(""),
    questions: [
      ...matched.map((sentence) => sentence.question).slice(0, 2),
      "文中还有哪些词的意思和现代汉语不同？",
      "哪些句子可以按“留、替、调、补、删”的方法翻译？试着译一译。",
    ],
    checkNote: note(
      "请对照《古汉语常用字字典》等工具书和课文注释，逐条核对每个词的释义、每个虚词的用法和每句的翻译。",
      key.length > covered + 4 ? "离线提供方只收录了这段文字中的部分句子，未收录的句子请结合课文注释和工具书疏通。" : "",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnClassicalText = defineCnFeature("cn_classical_text", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学语文教师疏通一段文言文，输入是学生要学的原文。用简体中文。words 列出文中的重点实词和释义；particles 列出文中虚词（之、其、而、于、以、为、乃、盖等）的用法，example 举文中的例句；translations 给出重点句的现代汉语翻译；punctuation 说明断句和标点的位置；gist 用一两句话概括文意；questions 写三个引导学生理解的问题。释义以课文注释和工具书为准，不要编造例句，也不要引用原文以外的文字；checkNote 提醒教师对照工具书逐条核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    text: "学而不思则罔，思而不学则殆。",
    subject: "ELA",
    subjectZh: "语文",
    gradeLevel: 7,
    stage: "初中",
    notes: "",
  },
});
