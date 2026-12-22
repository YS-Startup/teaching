import { DRAFT_NOTE, asCount, asString, asStringArray, defineCnFeature, lines, list, note, record, s, type Infer } from "../shared";

/**
 * 作文批改建议: what a teacher can write on one student's essay. It never
 * scores: no mark, no grade, no comparison with anyone. The counts are
 * worked out by rule in the service and sent as facts, so the draft talks
 * about the same essay the teacher pasted, and the service runs the wording
 * rules of `feedback-language-zh` over every line the model wrote, except
 * the sentences quoted from the essay, before the draft is returned.
 */

const SHAPE = record({
  /** 写得好的地方 */
  strengths: list(),
  /** 批注: a sentence quoted from the essay and a question about it. */
  comments: list(record({ excerpt: s(), comment: s() })),
  /** 总评 */
  summary: s(),
  /** 修改建议 */
  revisions: list(record({ aspect: s(), suggestion: s() })),
  /** 长句: a sentence of more than 60 characters, what is wrong with it and how to fix it. */
  sentences: list(record({ sentence: s(), problem: s(), fix: s() })),
  checkNote: s(),
});

export type EssayFeedbackDraft = Infer<typeof SHAPE>;

export interface EssayFeedbackInput {
  /** One student's essay, as the teacher pasted it. */
  text: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  /** The essay's title and requirements, as the teacher typed them. */
  notes: string;
  /** Paragraphs, sentences and characters in the essay, worked out by rule. */
  paragraphs: number;
  sentences: number;
  characters: number;
  /** How many sentences of more than 60 characters the essay has, worked out by rule. */
  longSentenceCount: number;
  /** The first five of them, for the draft to comment on. */
  longSentences: string[];
}

/** A sentence longer than this many characters is hard to read in one go. */
export const LONG_SENTENCE = 60;
/** How many paragraphs the draft quotes from, and how many long sentences it lists. */
const MAX_COMMENTS = 6;
const MAX_LONG_SENTENCES = 5;

const SENTENCE = /[^。！？!?]+[。！？!?]?/g;

/**
 * A quotation a speech verb opens: the verb, then at most an aspect particle,
 * 道 and a colon or comma, then the opening mark. A word in quotation marks
 * ("微信", "坚持") is not a dialogue, and a pair of marks on its own does not
 * make one, so only these are counted.
 */
const DIALOGUE = /(?:告诉|回答|追问|反问|提醒|叮嘱|嘀咕|喃喃|自语|感叹|叹息|招呼|请求|命令|承认|否认|解释|补充|劝说|鼓励|安慰|抱怨|道歉|感谢|称赞|批评|催促|警告|说|问|答|喊|叫|嚷|吼|哭|笑|唱|读|念|背|骂|夸|劝|呼|叹)[着了过]?道?[：:，,]?\s*[“「]/g;

function sentencesOf(text: string): string[] {
  return (text.match(SENTENCE) ?? [])
    .map((sentence) => sentence.trim().replace(/^[”’」』]+/, ""))
    .filter(Boolean);
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** The question the teacher might ask about one paragraph. */
function questionFor(index: number, total: number, count: number): string {
  if (total === 1) return "这一段是开头、经过还是结尾？能不能分成几段，让层次更清楚？";
  if (index === 0) return "开头交代了哪些情况？读者读完这一句，知道要写的是什么事吗？";
  if (index === total - 1) return "结尾有没有写出自己的感受或想法？能不能用一两句话把全文收束起来？";
  if (count <= 1) return "这一段只有一句话，能不能再补一两句话，把它写得更具体？";
  if (count >= 6) return `这一段有 ${count} 句话，意思有没有分出层次？能不能按意思分成两段？`;
  return "这一段主要写了什么？有没有一句话点明它和全文中心的关系？";
}

function demo(p: EssayFeedbackInput): EssayFeedbackDraft {
  const text = asString(p.text).trim();
  const notes = asString(p.notes).trim();
  const paragraphs = lines(text);
  const ownSentences = paragraphs.flatMap(sentencesOf);
  const isLong = (sentence: string) => sentence.replace(/\s+/g, "").length > LONG_SENTENCE;
  // The counts are the service's; a payload without them is counted here the same way.
  const paragraphCount = asCount(p.paragraphs) || paragraphs.length;
  const sentenceCount = asCount(p.sentences) || ownSentences.length;
  const characters = asCount(p.characters) || text.replace(/\s+/g, "").length;
  const given = asStringArray(p.longSentences)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
    .slice(0, MAX_LONG_SENTENCES);
  const longSentences = given.length > 0 ? given : ownSentences.filter(isLong).slice(0, MAX_LONG_SENTENCES);
  const longSentenceCount = asCount(p.longSentenceCount) || ownSentences.filter(isLong).length;

  if (!text) {
    return {
      strengths: [],
      comments: [],
      summary: "没有读到作文内容，请粘贴学生的作文全文后再试。",
      revisions: [],
      sentences: [],
      checkNote: note(
        "评语由教师写在学生的作文本上；本草案不是分数，也不是等第。",
        notes ? "离线提供方无法使用您填写的备注（题目和要求）。" : "",
        DRAFT_NOTE,
      ),
    };
  }

  const strengths: string[] = [];
  if (paragraphs.length >= 2) strengths.push(`能按段落来写，全文共 ${paragraphCount} 段。`);
  if (sentenceCount > 0) strengths.push(`已经写出 ${sentenceCount} 个句子，全文约 ${characters} 字。`);
  const dialogue = (text.match(DIALOGUE) ?? []).length;
  // The count is of quotations a speech verb opens, which a saying would also be, so the line says what was looked for.
  if (dialogue > 0) strengths.push(`文中写到了由“说、问、答”等动词引出的话，共有 ${dialogue} 处。`);

  return {
    strengths,
    comments: paragraphs.slice(0, MAX_COMMENTS).map((paragraph, index) => ({
      excerpt: clip(sentencesOf(paragraph)[0] ?? paragraph, 40),
      comment: questionFor(index, paragraphs.length, sentencesOf(paragraph).length),
    })),
    summary:
      `文章写了 ${paragraphCount} 段，共 ${sentenceCount} 句，约 ${characters} 字。` +
      (longSentenceCount > 0
        ? `其中有 ${longSentenceCount} 句超过 ${LONG_SENTENCE} 个字，读起来会比较吃力。`
        : "句子的长度比较合适，读起来不费力。") +
      "批改时可以先肯定已经写出来的内容，再围绕内容、结构和语言各提一两条具体的修改建议。",
    revisions: [
      { aspect: "内容", suggestion: "找出最想告诉读者的一件事，用一两句话把它写得更具体。" },
      { aspect: "结构", suggestion: "逐段检查：每段是否围绕一个意思写？段与段之间是否需要加一句过渡？" },
      {
        aspect: "语言",
        suggestion:
          longSentenceCount > 0
            ? `把超过 ${LONG_SENTENCE} 个字的句子拆成两句，删去重复的词语。`
            : "读一遍全文，把重复的词语换成更准确的词。",
      },
      { aspect: "标点", suggestion: "检查逗号、句号、问号和引号是否用对，避免一段话里一逗到底。" },
    ],
    sentences: longSentences.map((sentence) => ({
      sentence,
      problem: `这一句有 ${sentence.replace(/\s+/g, "").length} 个字，偏长，读者不容易一口气读完。`,
      fix: "在意思转折的地方拆成两句，或者删去重复的词语。",
    })),
    checkNote: note(
      "评语由教师写在学生的作文本上；本草案不是分数，也不是等第。",
      "离线提供方只能按段落、句数和句子长度给出通用建议，无法判断内容是否真实、是否切题。",
      paragraphs.length > MAX_COMMENTS ? `全文共 ${paragraphCount} 段，草案只引用了前 ${MAX_COMMENTS} 段。` : "",
      notes ? "离线提供方无法使用您填写的备注（题目和要求）。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnEssayFeedback = defineCnFeature("cn_essay_feedback", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学语文教师起草一份作文批改建议，输入是一名学生的作文全文和题目要求。用简体中文。strengths 写两到三条作文已经做到的地方，只写文中看得到的事实；comments 引用文中的句子（excerpt），并针对它提一个具体的问题或建议（comment），最多六条；summary 写一段总评草稿；revisions 从内容、结构、语言、标点等方面给出修改建议；sentences 列出输入 longSentences 中系统按规则找出的长句，不要改动句子本身，为每句写 problem 和 fix。不得给出分数、等级或与任何人比较，不得评价学生本人，只评价作文；checkNote 说明评语由教师写在学生的作文本上、本草案不是分数，并说明这是 AI 草稿。",
  demo,
  sample: {
    text:
      "星期天上午，妈妈带我去公园放风筝。\n" +
      "到了公园，我们找了一块空地，妈妈帮我把风筝举起来，我拿着线轴一边跑一边放线，可是风筝总是飞不高，我跑得满头大汗，风筝还是一次次掉下来，我心里很着急。\n" +
      "妈妈笑着说：“别着急，我们再试一次。”这一次我们等风大了一点再放，风筝终于飞上了天。\n" +
      "看着风筝越飞越高，我明白了：做事情不能着急，要找准时机。",
    subject: "ELA",
    subjectZh: "语文",
    gradeLevel: 5,
    stage: "小学",
    notes: "题目：放风筝。写一件事，把经过写清楚。",
    paragraphs: 4,
    sentences: 5,
    characters: 161,
    longSentenceCount: 1,
    longSentences: ["到了公园，我们找了一块空地，妈妈帮我把风筝举起来，我拿着线轴一边跑一边放线，可是风筝总是飞不高，我跑得满头大汗，风筝还是一次次掉下来，我心里很着急。"],
  },
});
