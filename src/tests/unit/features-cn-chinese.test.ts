import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { findFeedbackFlagsZh } from "@/lib/domain/feedback-language-zh";
import { cnPoetryTeaching, type PoetryTeachingDraft } from "@/lib/ai/features/cn/chinese/poetry-teaching";
import { cnClassicalText, type ClassicalTextDraft } from "@/lib/ai/features/cn/chinese/classical-text";
import { cnEssayRubric, type EssayRubricDraft } from "@/lib/ai/features/cn/chinese/essay-rubric";
import { cnEssayFeedback, type EssayFeedbackDraft } from "@/lib/ai/features/cn/chinese/essay-feedback";
import { cnEssayPrompt, type EssayPromptDraft } from "@/lib/ai/features/cn/chinese/essay-prompt";
import { cnHanziTeaching, type HanziTeachingDraft } from "@/lib/ai/features/cn/chinese/hanzi-teaching";
import { cnWordsReview, type WordsReviewDraft } from "@/lib/ai/features/cn/chinese/words-review";
import { cnWholeBook, type WholeBookDraft } from "@/lib/ai/features/cn/chinese/whole-book";
import { cnOralCommunication, type OralCommunicationDraft } from "@/lib/ai/features/cn/chinese/oral-communication";

/**
 * The offline answers of the nine Chinese-language tools: a topic the bank
 * holds, a topic it does not, a malformed payload, what the check note
 * says, and that the validator turns away a wrong shape.
 */

const run = async <T>(tool: Parameters<typeof demoProvider.runTool>[0], payload: Record<string, unknown>) =>
  (await demoProvider.runTool(tool, payload)).data as T;

const TEXT = { subject: "ELA", subjectZh: "语文", gradeLevel: 5, stage: "小学", notes: "" };
const TOPIC = { ...TEXT, competencies: ["文化自信", "语言运用", "思维能力", "审美创造"] };

/** Every character of the eight most-taught poems, in the order they appear. */
const POEM_CHARACTERS =
  "床前明月光疑是地上霜举头望明月低头思故乡" +
  "春眠不觉晓处处闻啼鸟夜来风雨声花落知多少" +
  "鹅曲项向天歌白毛浮绿水红掌拨清波" +
  "日照香炉生紫烟遥看瀑布挂前川飞流直下三千尺疑是银河落九天" +
  "白日依山尽黄河入海流欲穷千里目更上一层楼" +
  "慈母手中线游子身上衣临行密密缝意恐迟迟归谁言寸草心报得三春晖" +
  "两个黄鹂鸣翠柳一行白鹭上青天窗含西岭千秋雪门泊东吴万里船" +
  "草长莺飞二月天拂堤杨柳醉春烟儿童散学归来早忙趁东风放纸鸢";

describe("offline poetry teaching", () => {
  it("answers from the bank for a poem's lines, with or without its title, however they were typed", async () => {
    const byLines = await run<PoetryTeachingDraft>("cn_poetry_teaching", {
      ...TEXT,
      text: "床前明月光，疑是地上霜。举头望明月，低头思故乡。",
    });
    expect(byLines.title).toBe("静夜思（唐·李白）");
    expect(byLines.glosses.map((entry) => entry.word)).toContain("疑");
    expect(byLines.images.length).toBeGreaterThanOrEqual(2);
    expect(byLines.questions.length).toBeGreaterThanOrEqual(3);
    expect(byLines.recitation.length).toBeGreaterThanOrEqual(2);
    expect(byLines.background).toContain("不详");
    expect(byLines.checkNote).toContain("核对");
    expect(byLines.checkNote).toContain("AI 草稿");
    expect(cnPoetryTeaching.validate(byLines)).toBe(true);

    const withTitle = await run<PoetryTeachingDraft>("cn_poetry_teaching", {
      ...TEXT,
      text: "李白《静夜思》床前明月光，疑是地上霜。举头望明月，低头思故乡。",
    });
    expect(withTitle.title).toBe("静夜思（唐·李白）");
    expect(withTitle.glosses.map((entry) => entry.word)).toContain("疑");

    const byLine = await run<PoetryTeachingDraft>("cn_poetry_teaching", { ...TEXT, text: "白日依山尽" });
    expect(byLine.title).toBe("登鹳雀楼（唐·王之涣）");
  });

  it("takes a title alone for no more than a title: it names the poem assumed and gives no line, gloss or background", async () => {
    // Another poet's poem with the same title as one in the bank.
    const li = await run<PoetryTeachingDraft>("cn_poetry_teaching", { ...TEXT, text: "李清照《绝句》" });
    expect(li.title).toBe("《绝句》（李清照）");
    expect(li.glosses).toEqual([]);
    expect(li.images).toEqual([]);
    expect(li.reading.join("")).not.toContain("黄鹂");
    expect(li.background).toContain("只凭题目");
    expect(li.checkNote).toContain("暂按题目《绝句》（李清照）处理");
    expect(li.checkNote).not.toContain("没有收录");
    expect(li.checkNote).toContain("AI 草稿");
    expect(cnPoetryTeaching.validate(li)).toBe(true);

    const du = await run<PoetryTeachingDraft>("cn_poetry_teaching", { ...TEXT, text: "杜甫《绝句二首·其二》" });
    expect(du.title).toBe("《绝句二首·其二》（杜甫）");
    expect(du.glosses).toEqual([]);
    expect(du.images).toEqual([]);
    expect(JSON.stringify(du)).not.toContain("黄鹂");

    const liShen = await run<PoetryTeachingDraft>("cn_poetry_teaching", { ...TEXT, text: "李绅《悯农》其一" });
    expect(liShen.title).toBe("《悯农》其一（李绅）");
    expect(liShen.glosses).toEqual([]);
    expect(JSON.stringify(liShen)).not.toContain("锄禾");

    // A title the bank holds, with no line under it: named as the poem assumed, and nothing of it given.
    const chun = await run<PoetryTeachingDraft>("cn_poetry_teaching", { ...TEXT, text: "春晓" });
    expect(chun.title).toBe("春晓（唐·孟浩然）");
    expect(chun.glosses).toEqual([]);
    expect(chun.images).toEqual([]);
    expect(chun.checkNote).toContain("没有它的诗句");
    expect(chun.checkNote).not.toContain("没有收录");
  });

  it("invents no gloss and no background for a poem it does not hold, and says so", async () => {
    const draft = await run<PoetryTeachingDraft>("cn_poetry_teaching", {
      ...TEXT,
      text: "远上寒山石径斜，白云生处有人家。停车坐爱枫林晚，霜叶红于二月花。",
      notes: "四年级上册",
    });
    expect(draft.glosses).toEqual([]);
    expect(draft.images).toEqual([]);
    expect(draft.questions.length).toBeGreaterThanOrEqual(3);
    expect(draft.background).toContain("没有收录");
    expect(draft.checkNote).toContain("没有收录");
    expect(draft.checkNote).toContain("备注");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnPoetryTeaching.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnPoetryTeaching.demo({ text: 5 } as never);
    expect(cnPoetryTeaching.validate(draft)).toBe(true);
    expect(draft.glosses).toEqual([]);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnPoetryTeaching.demo({ ...TEXT, text: "静夜思" });
    expect(cnPoetryTeaching.validate(undefined)).toBe(false);
    expect(cnPoetryTeaching.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnPoetryTeaching.validate({ ...draft, title: 1 })).toBe(false);
    expect(cnPoetryTeaching.validate({ ...draft, reading: "one" })).toBe(false);
    expect(cnPoetryTeaching.validate({ ...draft, images: [{ image: "月" }] })).toBe(false);
    expect(cnPoetryTeaching.validate({ ...draft, glosses: [{ word: "疑", gloss: "好像", extra: 1 }] })).toBe(false);
    const { checkNote, ...missing } = draft;
    expect(cnPoetryTeaching.validate(missing)).toBe(false);
  });
});

describe("offline classical text", () => {
  it("glosses a sentence it holds, with or without punctuation, and says to check every gloss", async () => {
    const draft = await run<ClassicalTextDraft>("cn_classical_text", {
      ...TEXT,
      gradeLevel: 7,
      stage: "初中",
      text: "学而不思则罔，思而不学则殆。",
    });
    expect(draft.words.map((entry) => entry.word)).toEqual(["罔", "殆"]);
    expect(draft.translations[0].translation).toContain("迷惑");
    expect(draft.particles.map((entry) => entry.word)).toContain("而");
    expect(draft.punctuation[0]).toContain("逗号");
    expect(draft.gist).toContain("论语");
    expect(draft.questions.length).toBeGreaterThanOrEqual(3);
    expect(draft.checkNote).toContain("工具书");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnClassicalText.validate(draft)).toBe(true);

    const unpunctuated = await run<ClassicalTextDraft>("cn_classical_text", { ...TEXT, text: "学而不思则罔思而不学则殆" });
    expect(unpunctuated.words.map((entry) => entry.word)).toEqual(["罔", "殆"]);
  });

  it("says when it holds only part of a passage", async () => {
    const draft = await run<ClassicalTextDraft>("cn_classical_text", {
      ...TEXT,
      text: "水陆草木之花，可爱者甚蕃。予独爱莲之出淤泥而不染，濯清涟而不妖。",
    });
    expect(draft.translations).toHaveLength(1);
    expect(draft.particles.map((entry) => entry.usage).join("")).toContain("取消句子独立性");
    expect(draft.checkNote).toContain("部分句子");
  });

  it("gives the method for a text it does not hold", async () => {
    const draft = await run<ClassicalTextDraft>("cn_classical_text", {
      ...TEXT,
      text: "天将降大任于是人也，必先苦其心志，劳其筋骨，饿其体肤，空乏其身，行拂乱其所为。",
    });
    expect(draft.translations.map((entry) => entry.sentence)).toEqual(["留", "替", "调", "补", "删"]);
    expect(draft.words.length).toBeGreaterThanOrEqual(3);
    expect(draft.punctuation.length).toBeGreaterThanOrEqual(3);
    expect(draft.gist).toContain("没有收录");
    expect(draft.checkNote).toContain("没有收录");
    expect(cnClassicalText.validate(draft)).toBe(true);
  });

  it("does not take the name of a source for its sentences: a passage it does not hold gets the method", async () => {
    const draft = await run<ClassicalTextDraft>("cn_classical_text", {
      ...TEXT,
      text: "《论语》学而时习之，不亦说乎？有朋自远方来，不亦乐乎？",
    });
    expect(draft.translations.map((entry) => entry.sentence)).toEqual(["留", "替", "调", "补", "删"]);
    expect(draft.checkNote).toContain("没有收录");
    expect(draft.checkNote).not.toContain("部分句子");
    expect(JSON.stringify(draft)).not.toContain("温故而知新");
    expect(JSON.stringify(draft)).not.toContain("学而不思则罔");
    expect(cnClassicalText.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnClassicalText.demo({} as never);
    expect(cnClassicalText.validate(draft)).toBe(true);
    expect(draft.translations.map((entry) => entry.sentence)).toEqual(["留", "替", "调", "补", "删"]);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnClassicalText.demo({ ...TEXT, text: "温故而知新，可以为师矣。" });
    expect(cnClassicalText.validate(undefined)).toBe(false);
    expect(cnClassicalText.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnClassicalText.validate({ ...draft, gist: [] })).toBe(false);
    expect(cnClassicalText.validate({ ...draft, words: [{ word: "温" }] })).toBe(false);
    expect(cnClassicalText.validate({ ...draft, particles: [{ word: "而", usage: "顺承" }] })).toBe(false);
    expect(cnClassicalText.validate({ ...draft, translations: [{ sentence: "x", translation: "y", extra: 1 }] })).toBe(false);
    const { punctuation, ...missing } = draft;
    expect(cnClassicalText.validate(missing)).toBe(false);
  });
});

describe("offline essay rubric", () => {
  it.each(["记叙文", "议论文", "说明文", "想象作文", "读后感", "书信", "演讲稿", "材料作文"])(
    "gives the dimensions of %s, with weights that add up to 100",
    async (genre) => {
      const draft = await run<EssayRubricDraft>("cn_essay_rubric", { ...TOPIC, topic: genre });
      expect(draft.title).toBe(`${genre}作文评分量表（${genre}）`);
      expect(draft.dimensions.length).toBeGreaterThanOrEqual(4);
      const weights = draft.dimensions.map((entry) => Number.parseInt(entry.weight, 10));
      expect(weights.every((weight) => Number.isInteger(weight))).toBe(true);
      expect(weights.reduce((sum, weight) => sum + weight, 0)).toBe(100);
      for (const entry of draft.dimensions) {
        expect(entry.excellent.length).toBeGreaterThan(5);
        expect(entry.pass.length).toBeGreaterThan(5);
        expect(entry.developing.length).toBeGreaterThan(5);
      }
      expect(draft.scoring).toContain("不直接换算成分数");
      expect(draft.checkNote).toContain("AI 草稿");
      expect(cnEssayRubric.validate(draft)).toBe(true);
    },
  );

  it("takes the genre from the title, or from the notes when the title names none", async () => {
    const byTitle = await run<EssayRubricDraft>("cn_essay_rubric", { ...TOPIC, topic: "给妈妈的一封信" });
    expect(byTitle.title).toBe("《给妈妈的一封信》作文评分量表（书信）");
    expect(byTitle.dimensions.map((entry) => entry.dimension)).toContain("格式与对象");

    const byNotes = await run<EssayRubricDraft>("cn_essay_rubric", { ...TOPIC, topic: "那一刻，我长大了", notes: "文体：议论文" });
    expect(byNotes.title).toBe("《那一刻，我长大了》作文评分量表（议论文）");
    expect(byNotes.dimensions.map((entry) => entry.dimension)).toContain("论据与论证");
  });

  it("falls back to narrative and says so", async () => {
    const draft = await run<EssayRubricDraft>("cn_essay_rubric", { ...TOPIC, topic: "我的植物朋友", notes: "第三单元习作" });
    expect(draft.title).toContain("记叙文");
    expect(draft.checkNote).toContain("没有识别出文体");
    expect(cnEssayRubric.validate(draft)).toBe(true);
  });

  it("names the word it read the genre from, and does not take 介绍 for expository", async () => {
    const guessed = await run<EssayRubricDraft>("cn_essay_rubric", { ...TOPIC, topic: "记叙文中的议论" });
    expect(guessed.title).toBe("《记叙文中的议论》作文评分量表（议论文）");
    expect(guessed.checkNote).toContain("题目中的“议论”");
    expect(guessed.checkNote).toContain("如果本次习作不是议论文");

    const named = await run<EssayRubricDraft>("cn_essay_rubric", { ...TOPIC, topic: "那一刻，我长大了", notes: "文体：议论文" });
    expect(named.checkNote).toContain("备注中的“议论文”");

    const friend = await run<EssayRubricDraft>("cn_essay_rubric", { ...TOPIC, topic: "介绍我的好朋友" });
    expect(friend.title).toBe("《介绍我的好朋友》作文评分量表（记叙文）");
    expect(friend.dimensions.map((entry) => entry.dimension)).not.toContain("说明对象与特征");
    expect(friend.checkNote).toContain("没有识别出文体");
    expect(cnEssayRubric.validate(friend)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnEssayRubric.demo({ competencies: "none" } as never);
    expect(cnEssayRubric.validate(draft)).toBe(true);
    expect(draft.dimensions).toHaveLength(4);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnEssayRubric.demo({ ...TOPIC, topic: "议论文" });
    expect(cnEssayRubric.validate(undefined)).toBe(false);
    expect(cnEssayRubric.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnEssayRubric.validate({ ...draft, scoring: 100 })).toBe(false);
    expect(cnEssayRubric.validate({ ...draft, dimensions: [{ dimension: "观点" }] })).toBe(false);
    expect(cnEssayRubric.validate({ ...draft, dimensions: [{ ...draft.dimensions[0], weight: 30 }] })).toBe(false);
    const { title, ...missing } = draft;
    expect(cnEssayRubric.validate(missing)).toBe(false);
  });
});

describe("offline essay feedback", () => {
  const LONG =
    "到了公园，我们找了一块空地，妈妈帮我把风筝举起来，我拿着线轴一边跑一边放线，可是风筝总是飞不高，我跑得满头大汗，风筝还是一次次掉下来，我心里很着急。";
  const ESSAY = [
    "星期天上午，妈妈带我去公园放风筝。",
    LONG,
    "妈妈笑着说：“别着急，我们再试一次。”这一次我们等风大了一点再放，风筝终于飞上了天。",
    "看着风筝越飞越高，我明白了：做事情不能着急，要找准时机。",
  ].join("\n");
  const FACTS = { paragraphs: 4, sentences: 5, characters: 161, longSentenceCount: 1, longSentences: [LONG] };

  it("quotes the first sentence of each paragraph, asks about it, and lists the long sentence", async () => {
    const draft = await run<EssayFeedbackDraft>("cn_essay_feedback", { ...TEXT, text: ESSAY, notes: "题目：放风筝。", ...FACTS });
    expect(draft.comments).toHaveLength(4);
    expect(draft.comments[0].excerpt).toBe("星期天上午，妈妈带我去公园放风筝。");
    expect(draft.comments[0].comment).toContain("？");
    expect(draft.comments[3].excerpt).toBe("看着风筝越飞越高，我明白了：做事情不能着急，要找准时机。");
    expect(draft.sentences).toHaveLength(1);
    expect(draft.sentences[0].sentence).toBe(LONG);
    expect(draft.sentences[0].problem).toContain("74");
    expect(draft.strengths.length).toBeGreaterThanOrEqual(2);
    expect(draft.summary).toContain("4 段");
    expect(draft.summary).toContain("1 句超过 60 个字");
    expect(draft.revisions.map((entry) => entry.aspect)).toEqual(["内容", "结构", "语言", "标点"]);
    expect(draft.checkNote).toContain("评语由教师");
    expect(draft.checkNote).toContain("不是分数");
    expect(draft.checkNote).toContain("备注");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnEssayFeedback.validate(draft)).toBe(true);
  });

  it("gives no mark, no grade and no comparison, and nothing the wording rules flag", async () => {
    const draft = await run<EssayFeedbackDraft>("cn_essay_feedback", { ...TEXT, text: ESSAY, ...FACTS });
    const written = [draft.summary, ...draft.comments.map((entry) => entry.comment), ...draft.revisions.map((entry) => entry.suggestion)];
    for (const line of written) {
      expect(findFeedbackFlagsZh(line)).toEqual([]);
      expect(line).not.toMatch(/分数|得分|等级|等第|名次/);
    }
    // The draft quotes the essay and adds no text of its own to the quotes: every excerpt and every long
    // sentence is a piece of the essay the payload carried, cut short with an ellipsis where it is long.
    const quoted = [...draft.comments.map((entry) => entry.excerpt), ...draft.sentences.map((entry) => entry.sentence)];
    expect(quoted.length).toBeGreaterThanOrEqual(5);
    for (const line of quoted) expect(ESSAY).toContain(line.replace(/…$/, ""));
  });

  it("counts only the quotations a speech verb opens, not a word in quotation marks", async () => {
    const withDialogue = [
      "星期天上午，妈妈带我去公园放风筝。",
      "妈妈笑着说：“别着急，我们再试一次。”这一次我们等风大了一点再放，风筝终于飞上了天。",
      "回家后我用“微信”把这件事告诉了同学，妈妈夸我懂得“坚持”。",
    ].join("\n");
    const draft = await run<EssayFeedbackDraft>("cn_essay_feedback", { ...TEXT, text: withDialogue });
    expect(draft.strengths.filter((line) => line.includes("引出的话"))).toEqual([
      "文中写到了由“说、问、答”等动词引出的话，共有 1 处。",
    ]);

    const quotedWords = ["星期天上午，妈妈带我去公园放风筝。", "回家后我用“微信”把这件事告诉了同学，妈妈夸我懂得“坚持”。"].join("\n");
    const none = await run<EssayFeedbackDraft>("cn_essay_feedback", { ...TEXT, text: quotedWords });
    expect(none.strengths.join("")).not.toContain("引出的话");
    expect(none.strengths.length).toBeGreaterThanOrEqual(2);
  });

  it("counts an essay itself when the payload carries no counts", async () => {
    const draft = cnEssayFeedback.demo({ ...TEXT, text: ESSAY } as never);
    expect(draft.summary).toContain("4 段");
    expect(draft.summary).toContain("5 句");
    expect(draft.summary).toContain("1 句超过 60 个字");
    expect(draft.comments).toHaveLength(4);
    expect(draft.sentences).toEqual([{ sentence: LONG, problem: expect.stringContaining("74"), fix: expect.any(String) }]);
    expect(cnEssayFeedback.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnEssayFeedback.demo({ longSentences: "none" } as never);
    expect(cnEssayFeedback.validate(draft)).toBe(true);
    expect(draft.comments).toEqual([]);
    expect(draft.sentences).toEqual([]);
    expect(draft.summary).toContain("没有读到");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnEssayFeedback.demo({ ...TEXT, text: ESSAY, ...FACTS });
    expect(cnEssayFeedback.validate(undefined)).toBe(false);
    expect(cnEssayFeedback.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnEssayFeedback.validate({ ...draft, strengths: "good" })).toBe(false);
    expect(cnEssayFeedback.validate({ ...draft, comments: [{ excerpt: "x" }] })).toBe(false);
    expect(cnEssayFeedback.validate({ ...draft, revisions: [{ aspect: "内容", suggestion: "x", extra: 1 }] })).toBe(false);
    expect(cnEssayFeedback.validate({ ...draft, sentences: [{ sentence: "x", problem: "y" }] })).toBe(false);
    const { summary, ...missing } = draft;
    expect(cnEssayFeedback.validate(missing)).toBe(false);
  });
});

describe("offline essay prompt", () => {
  it("holds the themes a class writes on", async () => {
    const draft = await run<EssayPromptDraft>("cn_essay_prompt", { ...TOPIC, topic: "成长", notes: "写一件事，把感受写出来。" });
    expect(draft.title).toBe("《那一刻，我长大了》");
    expect(draft.material.length).toBeGreaterThan(10);
    expect(draft.requirements.some((line) => line.includes("5年级"))).toBe(true);
    expect(draft.angles.length).toBeGreaterThanOrEqual(3);
    expect(draft.scoringFocus.length).toBeGreaterThanOrEqual(3);
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnEssayPrompt.validate(draft)).toBe(true);

    const labour = await run<EssayPromptDraft>("cn_essay_prompt", { ...TOPIC, topic: "学做一道菜" });
    expect(labour.title).toBe("《我的劳动体验》");

    const plant = await run<EssayPromptDraft>("cn_essay_prompt", { ...TOPIC, topic: "我的植物朋友", notes: "写一种植物" });
    expect(plant.title).toBe("《我的植物朋友》");
  });

  it("gives a general frame for a theme it does not hold, and says so", async () => {
    const draft = await run<EssayPromptDraft>("cn_essay_prompt", { ...TOPIC, topic: "环保" });
    expect(draft.title).toBe("《环保》");
    expect(draft.material).toContain("环保");
    expect(draft.angles[0]).toContain("环保");
    expect(draft.checkNote).toContain("没有收录");
    expect(cnEssayPrompt.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnEssayPrompt.demo({} as never);
    expect(cnEssayPrompt.validate(draft)).toBe(true);
    expect(draft.requirements.length).toBeGreaterThanOrEqual(3);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnEssayPrompt.demo({ ...TOPIC, topic: "成长" });
    expect(cnEssayPrompt.validate(undefined)).toBe(false);
    expect(cnEssayPrompt.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnEssayPrompt.validate({ ...draft, material: [] })).toBe(false);
    expect(cnEssayPrompt.validate({ ...draft, requirements: [1] })).toBe(false);
    const { angles, ...missing } = draft;
    expect(cnEssayPrompt.validate(missing)).toBe(false);
  });
});

describe("offline character writing guidance", () => {
  const STRUCTURES = ["独体字", "左右结构", "上下结构", "半包围结构", "左中右结构"];
  const TONE = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/;

  it.each([
    ["明", "míng", "日", "左右结构"],
    ["霜", "shuāng", "雨", "上下结构"],
    ["思", "sī", "心", "上下结构"],
    ["春", "chūn", "日", "上下结构"],
    ["闻", "wén", "门", "半包围结构"],
    ["浮", "fú", "氵", "左右结构"],
    ["绿", "lǜ", "纟", "左右结构"],
    ["掌", "zhǎng", "手", "上下结构"],
    ["照", "zhào", "灬", "上下结构"],
    ["游", "yóu", "氵", "左中右结构"],
    ["鸣", "míng", "鸟", "左右结构"],
    ["翠", "cuì", "羽", "上下结构"],
    ["趁", "chèn", "走", "半包围结构"],
    ["鸢", "yuān", "鸟", "上下结构"],
    ["迟", "chí", "辶", "半包围结构"],
    ["床", "chuáng", "广", "半包围结构"],
    ["飞", "fēi", "飞", "独体字"],
    ["母", "mǔ", "母", "独体字"],
    ["寸", "cùn", "寸", "独体字"],
    ["衣", "yī", "衣", "独体字"],
  ])("gives %s as %s, radical %s, %s", async (character, pinyin, radical, structure) => {
    const draft = await run<HanziTeachingDraft>("cn_hanzi_teaching", { ...TEXT, text: character, characters: [character], characterCount: 1 });
    expect(draft.characters).toHaveLength(1);
    expect(draft.characters[0]).toMatchObject({ character, pinyin, radical, structure });
    expect(draft.characters[0].words.length).toBeGreaterThanOrEqual(1);
    expect(draft.checkNote).toContain("字典");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnHanziTeaching.validate(draft)).toBe(true);
  });

  it("holds a bank in which every entry is whole: a toned pinyin, a structure, tips, a pitfall and words that contain the character", async () => {
    let held = 0;
    for (const character of new Set(POEM_CHARACTERS)) {
      const draft = await run<HanziTeachingDraft>("cn_hanzi_teaching", { ...TEXT, text: character, characters: [character], characterCount: 1 });
      const entry = draft.characters[0];
      if (entry.pinyin === "未收录") {
        expect(entry.radical).toBe("未收录");
        expect(entry.tips).toContain("查字典");
        continue;
      }
      held += 1;
      expect(entry.pinyin, character).toMatch(TONE);
      expect(STRUCTURES, character).toContain(entry.structure);
      expect(entry.radical.length, character).toBeGreaterThan(0);
      expect(entry.tips.length, character).toBeGreaterThan(5);
      expect(entry.pitfall.length, character).toBeGreaterThan(5);
      expect(entry.words.length, character).toBeGreaterThan(0);
      expect(entry.words.every((word) => word.includes(character)), character).toBe(true);
    }
    // The poems' characters with one plain reading are in; the rest are left to a dictionary.
    expect(held).toBeGreaterThanOrEqual(70);
  });

  it("teaches 忙 with the 忄 as it is written: the left dot low and the right dot high, and the mistake the other way round", async () => {
    const draft = await run<HanziTeachingDraft>("cn_hanzi_teaching", { ...TEXT, text: "忙", characters: ["忙"], characterCount: 1 });
    expect(draft.characters[0]).toMatchObject({ character: "忙", pinyin: "máng", radical: "忄" });
    expect(draft.characters[0].pitfall).toContain("左点高、右点低");
    expect(draft.characters[0].pitfall).not.toContain("左点低");
  });

  it("says a character it does not hold is not held, and leaves it to a dictionary", async () => {
    const draft = await run<HanziTeachingDraft>("cn_hanzi_teaching", {
      ...TEXT,
      text: "春眠不觉晓",
      characters: ["春", "眠", "不", "觉", "晓"],
      characterCount: 5,
      notes: "第一单元写字表",
    });
    const jue = draft.characters.find((entry) => entry.character === "觉");
    expect(jue?.pinyin).toBe("未收录");
    expect(jue?.tips).toContain("查字典");
    expect(draft.checkNote).toContain("没有收录：觉");
    expect(draft.checkNote).toContain("备注");
    expect(draft.practice.some((line) => line.includes("查字典补全"))).toBe(true);
    expect(draft.dictation).toContain("春晓");
    expect(cnHanziTeaching.validate(draft)).toBe(true);
  });

  it("says how many characters it left out", () => {
    const characters = [...new Set(POEM_CHARACTERS)];
    const draft = cnHanziTeaching.demo({ ...TEXT, text: POEM_CHARACTERS, characters: characters.slice(0, 12), characterCount: characters.length });
    expect(draft.characters).toHaveLength(12);
    expect(draft.checkNote).toContain(`${characters.length} 个不同的字`);
    expect(draft.checkNote).toContain("前 12 个");
    expect(cnHanziTeaching.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnHanziTeaching.demo({ characters: ["ab", "春", 3] } as never);
    expect(cnHanziTeaching.validate(draft)).toBe(true);
    expect(draft.characters.map((entry) => entry.character)).toEqual(["春"]);
    const empty = cnHanziTeaching.demo({} as never);
    expect(cnHanziTeaching.validate(empty)).toBe(true);
    expect(empty.characters).toEqual([]);
    expect(empty.practice[0]).toContain("请粘贴");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnHanziTeaching.demo({ ...TEXT, text: "春", characters: ["春"], characterCount: 1 });
    expect(cnHanziTeaching.validate(undefined)).toBe(false);
    expect(cnHanziTeaching.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnHanziTeaching.validate({ ...draft, dictation: "春晓" })).toBe(false);
    expect(cnHanziTeaching.validate({ ...draft, characters: [{ character: "春" }] })).toBe(false);
    expect(cnHanziTeaching.validate({ ...draft, characters: [{ ...draft.characters[0], words: "春天" }] })).toBe(false);
    expect(cnHanziTeaching.validate({ ...draft, characters: [{ ...draft.characters[0], extra: 1 }] })).toBe(false);
    const { practice, ...missing } = draft;
    expect(cnHanziTeaching.validate(missing)).toBe(false);
  });
});

describe("offline characters, words and sentences", () => {
  it("gives the most entries to the focus named in the topic", async () => {
    const draft = await run<WordsReviewDraft>("cn_words_review", { ...TOPIC, topic: "多音字复习" });
    expect(draft.polyphonic).toHaveLength(8);
    expect(draft.synonyms).toHaveLength(3);
    expect(draft.collocations).toHaveLength(3);
    expect(draft.sentences).toHaveLength(3);
    expect(draft.pitfalls).toHaveLength(3);
    expect(draft.polyphonic[0]).toMatchObject({ character: "行", readings: ["xíng", "háng"] });
    expect(draft.polyphonic[0].example).toContain("háng");
    expect(draft.synonyms[0].synonyms.length).toBeGreaterThan(0);
    expect(draft.synonyms[0].antonyms.length).toBeGreaterThan(0);
    expect(draft.checkNote).toContain("多音字");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnWordsReview.validate(draft)).toBe(true);
  });

  it("holds antonyms as long as their word, as its own pitfall says", async () => {
    const draft = await run<WordsReviewDraft>("cn_words_review", { ...TOPIC, topic: "近义词和反义词" });
    expect(draft.synonyms).toHaveLength(8);
    for (const entry of draft.synonyms) {
      expect(entry.antonyms.length, entry.word).toBeGreaterThan(0);
      for (const antonym of entry.antonyms) expect(antonym, entry.word).toHaveLength(entry.word.length);
    }
    expect(draft.synonyms.find((entry) => entry.word === "著名")?.antonyms).toEqual(["无名"]);
  });

  it("gives a general review for a lesson it does not hold, and says so", async () => {
    const draft = await run<WordsReviewDraft>("cn_words_review", { ...TOPIC, topic: "《草原》", notes: "第一单元" });
    expect(draft.polyphonic).toHaveLength(4);
    expect(draft.synonyms).toHaveLength(4);
    expect(draft.pitfalls[0]).toContain("草原");
    expect(draft.checkNote).toContain("没有收录");
    expect(cnWordsReview.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnWordsReview.demo({} as never);
    expect(cnWordsReview.validate(draft)).toBe(true);
    expect(draft.polyphonic).toHaveLength(4);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnWordsReview.demo({ ...TOPIC, topic: "多音字" });
    expect(cnWordsReview.validate(undefined)).toBe(false);
    expect(cnWordsReview.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnWordsReview.validate({ ...draft, collocations: "温暖的阳光" })).toBe(false);
    expect(cnWordsReview.validate({ ...draft, polyphonic: [{ character: "行" }] })).toBe(false);
    expect(cnWordsReview.validate({ ...draft, polyphonic: [{ ...draft.polyphonic[0], readings: "xíng" }] })).toBe(false);
    expect(cnWordsReview.validate({ ...draft, synonyms: [{ word: "宽阔", synonyms: [], antonyms: [], extra: 1 }] })).toBe(false);
    expect(cnWordsReview.validate({ ...draft, sentences: [{ word: "宽阔" }] })).toBe(false);
    const { pitfalls, ...missing } = draft;
    expect(cnWordsReview.validate(missing)).toBe(false);
  });
});

describe("offline whole-book reading", () => {
  it("plans a book it holds by chapters", async () => {
    const draft = await run<WholeBookDraft>("cn_whole_book", { ...TOPIC, topic: "西游记", notes: "五年级下册快乐读书吧" });
    expect(draft.title).toBe("西游记（明·吴承恩）");
    expect(draft.plan[0].chapters).toBe("第 1–7 回");
    expect(draft.plan).toHaveLength(5);
    expect(draft.guideQuestions.length).toBeGreaterThanOrEqual(3);
    expect(draft.notes.length).toBeGreaterThanOrEqual(4);
    expect(draft.activities.length).toBeGreaterThanOrEqual(4);
    expect(draft.assessment).toContain("不设分数");
    expect(draft.checkNote).toContain("版本");
    expect(draft.checkNote).toContain("备注");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnWholeBook.validate(draft)).toBe(true);
  });

  it("says when the plan follows the plot rather than chapter titles", async () => {
    const draft = await run<WholeBookDraft>("cn_whole_book", { ...TOPIC, topic: "神笔马良" });
    expect(draft.title).toBe("神笔马良（洪汛涛）");
    expect(draft.checkNote).toContain("情节");
  });

  it("plans a book it does not hold in weeks, without chapter names, and says so", async () => {
    const draft = await run<WholeBookDraft>("cn_whole_book", { ...TOPIC, topic: "《小王子》" });
    expect(draft.title).toBe("《小王子》");
    expect(draft.plan.map((stage) => stage.stage)).toEqual(["第 1 周", "第 2 周", "第 3 周", "第 4 周"]);
    expect(draft.checkNote).toContain("没有收录");
    expect(cnWholeBook.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnWholeBook.demo({} as never);
    expect(cnWholeBook.validate(draft)).toBe(true);
    expect(draft.plan).toHaveLength(4);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnWholeBook.demo({ ...TOPIC, topic: "西游记" });
    expect(cnWholeBook.validate(undefined)).toBe(false);
    expect(cnWholeBook.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnWholeBook.validate({ ...draft, assessment: ["x"] })).toBe(false);
    expect(cnWholeBook.validate({ ...draft, plan: [{ stage: "一" }] })).toBe(false);
    expect(cnWholeBook.validate({ ...draft, plan: [{ ...draft.plan[0], chapters: 7 }] })).toBe(false);
    const { guideQuestions, ...missing } = draft;
    expect(cnWholeBook.validate(missing)).toBe(false);
  });
});

describe("offline speaking activity", () => {
  it("holds the topics a class practises", async () => {
    const draft = await run<OralCommunicationDraft>("cn_oral_communication", { ...TOPIC, topic: "学会倾听" });
    expect(draft.title).toBe("学会倾听");
    expect(draft.situation.length).toBeGreaterThan(5);
    expect(draft.topics.length).toBeGreaterThanOrEqual(3);
    expect(draft.requirements.length).toBeGreaterThanOrEqual(3);
    expect(draft.rubric.map((entry) => entry.dimension)).toEqual(["倾听", "理解", "回应"]);
    expect(draft.steps).toHaveLength(5);
    expect(draft.checkNote).toContain("不给分数");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnOralCommunication.validate(draft)).toBe(true);

    const story = await run<OralCommunicationDraft>("cn_oral_communication", { ...TOPIC, topic: "听故事讲故事" });
    expect(story.title).toBe("讲故事");
  });

  it("gives a general activity for a topic it does not hold, and says so", async () => {
    const draft = await run<OralCommunicationDraft>("cn_oral_communication", { ...TOPIC, topic: "怎样和父母沟通" });
    expect(draft.title).toBe("《怎样和父母沟通》");
    expect(draft.topics[0]).toContain("怎样和父母沟通");
    expect(draft.checkNote).toContain("没有收录");
    expect(cnOralCommunication.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnOralCommunication.demo({} as never);
    expect(cnOralCommunication.validate(draft)).toBe(true);
    expect(draft.rubric).toHaveLength(3);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnOralCommunication.demo({ ...TOPIC, topic: "学会倾听" });
    expect(cnOralCommunication.validate(undefined)).toBe(false);
    expect(cnOralCommunication.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnOralCommunication.validate({ ...draft, situation: 1 })).toBe(false);
    expect(cnOralCommunication.validate({ ...draft, rubric: [{ dimension: "倾听" }] })).toBe(false);
    expect(cnOralCommunication.validate({ ...draft, rubric: [{ ...draft.rubric[0], extra: 1 }] })).toBe(false);
    const { steps, ...missing } = draft;
    expect(cnOralCommunication.validate(missing)).toBe(false);
  });
});
