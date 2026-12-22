import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { cnListeningScript, LISTENING_SKILLS, type ListeningScriptDraft } from "@/lib/ai/features/cn/english/listening-script";
import { cnSpeakingTask, type SpeakingTaskDraft } from "@/lib/ai/features/cn/english/speaking-task";
import { cnReadingMaterial, READING_KINDS, type ReadingMaterialDraft } from "@/lib/ai/features/cn/english/reading-material";
import { cnGrammarFocus, type GrammarFocusDraft } from "@/lib/ai/features/cn/english/grammar-focus";
import { cnWritingGuide, type WritingGuideDraft } from "@/lib/ai/features/cn/english/writing-guide";
import { cnVocabMemory, type VocabMemoryDraft } from "@/lib/ai/features/cn/english/vocab-memory";
import {
  TOPICS,
  answersOutsideOptions,
  countWords,
  matchTopic,
  readingRange,
  recordingSeconds,
  recordingSpeed,
  writingRange,
} from "@/lib/ai/features/cn/english/common";

/**
 * The offline answers of the six English tools: what a topic in the bank
 * gives, what a topic outside the bank gives, that a malformed payload
 * cannot throw, what the check note says, that the validator turns away a
 * wrong shape, and that every entry in the banks holds together.
 */

const ENGLISH = { subject: "English", subjectZh: "英语", competencies: ["语言能力", "文化意识", "思维品质", "学习能力"] };
const BASE = { topic: "校园生活", ...ENGLISH, gradeLevel: 5, stage: "小学", notes: "" };
const TOPIC_NAMES = Object.values(TOPICS).map((topic) => topic.name);
const LEVELS = [
  { stage: "小学", gradeLevel: 5 },
  { stage: "初中", gradeLevel: 8 },
];

const run = async <T>(tool: Parameters<typeof demoProvider.runTool>[0], payload: Record<string, unknown>) =>
  (await demoProvider.runTool(tool, payload)).data as T;

/** What the JSON schema asks for in one field of a question, as the registry types the schema. */
function questionField(feature: { schema: unknown }, field: string): { enum?: string[] } {
  const schema = feature.schema as { properties: { questions: { items: { properties: Record<string, { enum?: string[] }> } } } };
  return schema.properties.questions.items.properties[field];
}

/* --------------------------------------------------------------- listening */

describe("offline listening script", () => {
  const listening = (payload: Record<string, unknown>) => run<ListeningScriptDraft>("cn_listening_script", payload);

  it("gives a script, questions whose answers are among the options, and recording notes", async () => {
    const draft = await listening({ ...BASE, topic: "天气", wordsPerMinute: 100 });
    expect(draft.title).toContain("天气");
    expect(draft.script.length).toBeGreaterThan(80);
    expect(draft.questions.length).toBeGreaterThanOrEqual(3);
    for (const question of draft.questions) {
      expect(question.options).toContain(question.answer);
      expect(["细节理解", "主旨大意", "推理判断", "数字与时间", "观点态度"]).toContain(question.skill);
    }
    expect(draft.recording.join("")).toContain("100 词");
    expect(draft.checkNote).toContain("逐词核对");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnListeningScript.validate(draft)).toBe(true);
  });

  it("says how long the script is, and how long it takes to read", async () => {
    const draft = await listening({ ...BASE, wordsPerMinute: 100 });
    const words = countWords(draft.script);
    expect(draft.recording[0]).toContain(`${words} 词`);
    expect(draft.recording[0]).toContain(`${recordingSeconds(words, "primary")} 秒`);
    expect(draft.recording.join("")).toContain("5 秒");
  });

  it("reads a dialogue as two voices and a talk as one", async () => {
    expect((await listening({ ...BASE, wordsPerMinute: 100 })).recording.join("")).toContain("两个声音");
    const talk = await listening({ ...BASE, topic: "天气", wordsPerMinute: 100 });
    expect(talk.recording.join("")).toContain("独白");
  });

  it("gives a general script for a topic it does not hold, and says so", async () => {
    const draft = await listening({ ...BASE, topic: "my pet dog", wordsPerMinute: 100 });
    expect(draft.title).toContain("通用示例");
    expect(draft.checkNote).toContain("没有收录");
    expect(draft.checkNote).toContain("my pet dog");
    expect(cnListeningScript.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnListeningScript.demo({ topic: 7, stage: null, questions: "none" } as never);
    expect(cnListeningScript.validate(draft)).toBe(true);
    expect(draft.questions.length).toBeGreaterThan(0);
    expect(draft.title).toContain("通用示例");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnListeningScript.demo({ ...BASE, wordsPerMinute: 100 });
    const question = draft.questions[0];
    expect(cnListeningScript.validate(undefined)).toBe(false);
    expect(cnListeningScript.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnListeningScript.validate({ ...draft, script: undefined })).toBe(false);
    expect(cnListeningScript.validate({ ...draft, script: 1 })).toBe(false);
    expect(cnListeningScript.validate({ ...draft, recording: "one" })).toBe(false);
    expect(cnListeningScript.validate({ ...draft, recording: [1] })).toBe(false);
    expect(cnListeningScript.validate({ ...draft, questions: [{}] })).toBe(false);
    expect(cnListeningScript.validate({ ...draft, questions: [{ ...question, extra: 1 }] })).toBe(false);
    expect(cnListeningScript.validate({ ...draft, questions: [{ ...question, options: "A" }] })).toBe(false);
    expect(cnListeningScript.validate({ ...draft, questions: [{ ...question, options: [1] }] })).toBe(false);
    expect(cnListeningScript.validate({ ...draft, questions: [{ ...question, skill: 1 }] })).toBe(false);
  });

  it("declares the five skills in the shape, and turns away a sixth", () => {
    expect(questionField(cnListeningScript, "skill").enum).toEqual([...LISTENING_SKILLS]);
    const draft = cnListeningScript.demo({ ...BASE, wordsPerMinute: 100 });
    const question = draft.questions[0];
    for (const skill of LISTENING_SKILLS) {
      expect(cnListeningScript.validate({ ...draft, questions: [{ ...question, skill }] }), skill).toBe(true);
    }
    // A word from the reading tool's four kinds is not one of the listening tool's five.
    expect(cnListeningScript.validate({ ...draft, questions: [{ ...question, skill: "词义猜测" }] })).toBe(false);
    expect(cnListeningScript.validate({ ...draft, questions: [{ ...question, skill: "细节理解 " }] })).toBe(false);
  });

  it("finds a question whose answer is not one of its options, and finds none in its own scripts", async () => {
    const question = (answer: string) => ({ prompt: "What time is it?", options: ["At 7:00.", "At 7:40."], answer, skill: "数字与时间" as const });
    expect(answersOutsideOptions([question("At 7:40."), question("At 7:00.")])).toEqual([]);
    expect(answersOutsideOptions([question("At 7:40."), question("At 8:00."), question("At 7:40 ")])).toEqual([2, 3]);

    for (const topic of [...TOPIC_NAMES, "宠物"]) {
      const draft = await listening({ ...BASE, topic, wordsPerMinute: 100 });
      expect(draft.checkNote, topic).not.toContain("答案不在选项中");
    }
  });

  it("holds a sound script for every topic at both levels", async () => {
    for (const topic of [...TOPIC_NAMES, "宠物"]) {
      for (const level of LEVELS) {
        const draft = await listening({ ...BASE, topic, ...level, wordsPerMinute: recordingSpeed(level.stage === "小学" ? "primary" : "junior") });
        expect(cnListeningScript.validate(draft), `${topic} ${level.stage}`).toBe(true);
        expect(draft.questions.length, `${topic} ${level.stage}`).toBeGreaterThanOrEqual(3);
        for (const question of draft.questions) {
          expect(question.options.length, `${topic}: ${question.prompt}`).toBeGreaterThanOrEqual(2);
          expect(question.options, `${topic}: ${question.prompt}`).toContain(question.answer);
          expect(new Set(question.options).size, `${topic}: ${question.prompt}`).toBe(question.options.length);
        }
      }
    }
  });

  it("finds every word a teacher might type for a topic", () => {
    const bank = Object.values(TOPICS);
    for (const topic of bank) {
      for (const key of topic.keys) {
        expect(matchTopic(key, bank)?.name, key).toBe(topic.name);
      }
    }
    expect(matchTopic("school trip", bank)?.name).toBe("旅行");
    expect(matchTopic("My Favourite Season", bank)?.name).toBe("天气");
    expect(matchTopic("part of the lesson", bank)).toBeUndefined();
    expect(matchTopic("", bank)).toBeUndefined();
  });

  it("does not take a generic word for a topic", () => {
    const bank = Object.values(TOPICS);
    // These go with any topic, so they are not keys: a class, a visit, something green, something to protect, a custom.
    for (const word of ["class", "visit", "green", "protect", "custom"]) {
      expect(matchTopic(word, bank), word).toBeUndefined();
    }
    // What is left of the topic decides.
    expect(matchTopic("a visit to the doctor", bank)?.name).toBe("健康");
    expect(matchTopic("protect our eyes", bank)).toBeUndefined();
    expect(matchTopic("protect the earth", bank)?.name).toBe("环境");
    expect(matchTopic("classroom", bank)?.name).toBe("校园生活");
    expect(matchTopic("customs", bank)?.name).toBe("文化");
  });
});

/* ---------------------------------------------------------------- speaking */

describe("offline speaking task", () => {
  const speaking = (payload: Record<string, unknown>) => run<SpeakingTaskDraft>("cn_speaking_task", payload);

  it("gives a situation, two roles, frames, a rubric and the errors to listen for", async () => {
    const draft = await speaking({ ...BASE, stage: "初中", gradeLevel: 8 });
    expect(draft.title).toContain("校园生活");
    expect(draft.situation).toContain("初中");
    expect(draft.roles).toHaveLength(2);
    expect(draft.roles.join(" ")).toMatch(/Student A.*Student B/s);
    expect(draft.frames.length).toBeGreaterThanOrEqual(4);
    expect(draft.rubric.map((entry) => entry.dimension)).toContain("目标语言");
    expect(draft.errors.length).toBeGreaterThanOrEqual(3);
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnSpeakingTask.validate(draft)).toBe(true);
  });

  it("writes simpler frames for a primary class", async () => {
    const primary = await speaking(BASE);
    const junior = await speaking({ ...BASE, stage: "初中", gradeLevel: 8 });
    expect(primary.situation).toContain("小学");
    expect(primary.frames.join(" ")).not.toBe(junior.frames.join(" "));
  });

  it("gives a general task for a topic it does not hold, and says so", async () => {
    const draft = await speaking({ ...BASE, topic: "food" });
    expect(draft.title).toContain("通用示例");
    expect(draft.checkNote).toContain("没有收录");
    expect(cnSpeakingTask.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnSpeakingTask.demo({} as never);
    expect(cnSpeakingTask.validate(draft)).toBe(true);
    expect(draft.rubric.length).toBeGreaterThanOrEqual(3);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnSpeakingTask.demo(BASE);
    const rubric = draft.rubric[0];
    expect(cnSpeakingTask.validate(undefined)).toBe(false);
    expect(cnSpeakingTask.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnSpeakingTask.validate({ ...draft, situation: undefined })).toBe(false);
    expect(cnSpeakingTask.validate({ ...draft, frames: "one" })).toBe(false);
    expect(cnSpeakingTask.validate({ ...draft, frames: [{}] })).toBe(false);
    expect(cnSpeakingTask.validate({ ...draft, rubric: [{ dimension: "内容要点" }] })).toBe(false);
    expect(cnSpeakingTask.validate({ ...draft, rubric: [{ ...rubric, extra: 1 }] })).toBe(false);
    expect(cnSpeakingTask.validate({ ...draft, rubric: [{ ...rubric, lookFor: 1 }] })).toBe(false);
  });
});

/* ----------------------------------------------------------------- reading */

describe("offline reading material", () => {
  const reading = (payload: Record<string, unknown>) => run<ReadingMaterialDraft>("cn_reading_material", payload);

  it("gives a passage, questions of several kinds with explanations, and a glossary", async () => {
    const draft = await reading({ ...BASE, topic: "环境", stage: "初中", gradeLevel: 8, minWords: 150, maxWords: 250 });
    expect(draft.title).toContain("环境");
    expect(countWords(draft.passage)).toBeGreaterThanOrEqual(150);
    expect(countWords(draft.passage)).toBeLessThanOrEqual(250);
    expect(new Set(draft.questions.map((question) => question.kind)).size).toBeGreaterThanOrEqual(3);
    expect(draft.glossary.length).toBeGreaterThanOrEqual(3);
    expect(draft.checkNote).toContain("每一个事实");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnReadingMaterial.validate(draft)).toBe(true);
  });

  it("says the passage's facts and its level are to be checked", async () => {
    const draft = await reading({ ...BASE, minWords: 80, maxWords: 150 });
    expect(draft.checkNote).toContain("难度");
    expect(draft.checkNote).toContain("事实");
  });

  it("gives a general passage for a topic it does not hold, and says so", async () => {
    const draft = await reading({ ...BASE, topic: "animals", minWords: 80, maxWords: 150 });
    expect(draft.title).toContain("通用示例");
    expect(draft.checkNote).toContain("没有收录");
    expect(cnReadingMaterial.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnReadingMaterial.demo({ topic: [], stage: 3 } as never);
    expect(cnReadingMaterial.validate(draft)).toBe(true);
    expect(draft.questions.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnReadingMaterial.demo({ ...BASE, minWords: 80, maxWords: 150 });
    const question = draft.questions[0];
    const word = draft.glossary[0];
    expect(cnReadingMaterial.validate(undefined)).toBe(false);
    expect(cnReadingMaterial.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnReadingMaterial.validate({ ...draft, passage: undefined })).toBe(false);
    expect(cnReadingMaterial.validate({ ...draft, passage: ["a"] })).toBe(false);
    expect(cnReadingMaterial.validate({ ...draft, questions: [{ ...question, kind: 1 }] })).toBe(false);
    expect(cnReadingMaterial.validate({ ...draft, questions: [{ prompt: question.prompt }] })).toBe(false);
    expect(cnReadingMaterial.validate({ ...draft, glossary: [{ word: word.word }] })).toBe(false);
    expect(cnReadingMaterial.validate({ ...draft, glossary: [{ ...word, meaning: null }] })).toBe(false);
  });

  it("declares the four kinds in the shape, and turns away a fifth", () => {
    expect(questionField(cnReadingMaterial, "kind").enum).toEqual([...READING_KINDS]);
    const draft = cnReadingMaterial.demo({ ...BASE, minWords: 80, maxWords: 150 });
    const question = draft.questions[0];
    for (const kind of READING_KINDS) {
      expect(cnReadingMaterial.validate({ ...draft, questions: [{ ...question, kind }] }), kind).toBe(true);
    }
    // A word from the listening tool's five skills is not one of the reading tool's four kinds.
    expect(cnReadingMaterial.validate({ ...draft, questions: [{ ...question, kind: "观点态度" }] })).toBe(false);
  });

  it("says that the weather passage is a made-up example, and gives it no figures or quotation", async () => {
    const draft = await reading({ ...BASE, topic: "天气", stage: "初中", gradeLevel: 8, minWords: 150, maxWords: 250 });
    expect(draft.passage).toContain("made-up example");
    expect(draft.passage).toContain("It is not a real study.");
    expect(draft.passage).not.toMatch(/\d/);
    expect(draft.passage).not.toContain('"');
    expect(draft.passage).not.toMatch(/researchers|hundred|months/i);
    for (const question of draft.questions) {
      expect(question.answer, question.prompt).not.toMatch(/hundred|months|researchers/i);
    }
    // The one claim a person can look up is named as a claim, and the note asks for it to be checked.
    expect(draft.passage).toContain("some scientists believe");
    expect(draft.checkNote).toContain("每一个事实");
  });

  it("reports no study of its own in any passage", async () => {
    for (const topic of [...TOPIC_NAMES, "动物"]) {
      for (const level of LEVELS) {
        const draft = await reading({ ...BASE, topic, ...level, ...readingRange(level.stage === "小学" ? "primary" : "junior") });
        // The one made-up example says what it is; apart from that sentence, no passage reports a study, a survey or researchers.
        const passage = draft.passage.replace("It is not a real study.", "");
        expect(passage, `${topic} ${level.stage}`).not.toMatch(
          /\b(?:a|the|this|that) stud(?:y|ies)\b|\bsurveys?\b|\bresearchers?\b|\bquestionnaire\b/i,
        );
      }
    }
  });

  it("holds a passage of the right length for every topic at both levels", async () => {
    for (const topic of [...TOPIC_NAMES, "动物"]) {
      for (const level of LEVELS) {
        const range = readingRange(level.stage === "小学" ? "primary" : "junior");
        const draft = await reading({ ...BASE, topic, ...level, ...range });
        const words = countWords(draft.passage);
        expect(words, `${topic} ${level.stage}: ${words} words`).toBeGreaterThanOrEqual(range.min);
        expect(words, `${topic} ${level.stage}: ${words} words`).toBeLessThanOrEqual(range.max);
        expect(draft.questions.length, `${topic} ${level.stage}`).toBeGreaterThanOrEqual(4);
        for (const question of draft.questions) {
          expect(["细节理解", "词义猜测", "推理判断", "主旨大意"], question.prompt).toContain(question.kind);
          expect(question.answer.length).toBeGreaterThan(0);
          expect(question.explanation.length).toBeGreaterThan(0);
        }
        // Every word the glossary explains is in the passage.
        for (const entry of draft.glossary) {
          const head = entry.word.split(" … ")[0].split(" ")[0];
          expect(draft.passage.toLowerCase(), `${topic}: ${entry.word}`).toContain(head.toLowerCase());
        }
      }
    }
  });
});

/* ----------------------------------------------------------------- grammar */

describe("offline grammar focus", () => {
  const grammar = (payload: Record<string, unknown>) => run<GrammarFocusDraft>("cn_grammar_focus", payload);

  it("explains a grammar point in Chinese, with English examples and practice", async () => {
    const draft = await grammar({ ...BASE, topic: "一般现在时" });
    expect(draft.title).toBe("语法专项：一般现在时（Present Simple）");
    expect(draft.explanation).toContain("第三人称单数");
    expect(draft.examples).toHaveLength(4);
    expect(draft.examples.join(" ")).toMatch(/[A-Za-z]/);
    expect(draft.practice).toHaveLength(4);
    expect(draft.practice[0].answer).toBe("goes");
    expect(draft.errors.join(" ")).toContain("He goes to school");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnGrammarFocus.validate(draft)).toBe(true);
  });

  it("finds a grammar point typed in English", async () => {
    expect((await grammar({ ...BASE, topic: "present perfect" })).title).toContain("现在完成时");
    expect((await grammar({ ...BASE, topic: "定语从句" })).title).toContain("Relative Clause");
  });

  it("gives a general lesson for a grammar point it does not hold, and says so", async () => {
    const draft = await grammar({ ...BASE, topic: "虚拟语气" });
    expect(draft.title).toContain("句子成分与基本句型");
    expect(draft.checkNote).toContain("没有收录");
    expect(cnGrammarFocus.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnGrammarFocus.demo({ topic: {}, practice: 1 } as never);
    expect(cnGrammarFocus.validate(draft)).toBe(true);
    expect(draft.practice.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnGrammarFocus.demo({ ...BASE, topic: "一般现在时" });
    const item = draft.practice[0];
    expect(cnGrammarFocus.validate(undefined)).toBe(false);
    expect(cnGrammarFocus.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnGrammarFocus.validate({ ...draft, explanation: undefined })).toBe(false);
    expect(cnGrammarFocus.validate({ ...draft, examples: "one" })).toBe(false);
    expect(cnGrammarFocus.validate({ ...draft, examples: [1] })).toBe(false);
    expect(cnGrammarFocus.validate({ ...draft, practice: [{ prompt: item.prompt }] })).toBe(false);
    expect(cnGrammarFocus.validate({ ...draft, practice: [{ ...item, answer: 1 }] })).toBe(false);
    expect(cnGrammarFocus.validate({ ...draft, practice: [{ ...item, extra: 1 }] })).toBe(false);
  });

  it("holds every grammar point of the bank, each found by its own name", async () => {
    const points = [
      "一般现在时",
      "现在进行时",
      "一般过去时",
      "现在完成时",
      "一般将来时",
      "被动语态",
      "情态动词",
      "宾语从句",
      "定语从句",
      "状语从句",
      "非谓语动词",
      "名词性从句",
      "形容词比较级和最高级",
      "冠词",
      "介词",
    ];
    for (const point of points) {
      const draft = await grammar({ ...BASE, topic: point });
      expect(draft.title, point).toContain(`语法专项：${point}`);
      expect(draft.checkNote, point).not.toContain("没有收录");
      expect(draft.examples.length, point).toBeGreaterThanOrEqual(4);
      expect(draft.practice.length, point).toBeGreaterThanOrEqual(4);
      expect(draft.errors.length, point).toBeGreaterThanOrEqual(3);
      expect(draft.practice.every((item) => item.prompt.includes("______")), point).toBe(true);
    }
  });
});

/* ----------------------------------------------------------------- writing */

describe("offline writing guide", () => {
  const writing = (payload: Record<string, unknown>) => run<WritingGuideDraft>("cn_writing_guide", payload);

  it("analyses the task, outlines it, gives expressions, a rubric and a model", async () => {
    const draft = await writing({ ...BASE, topic: "书信", stage: "初中", gradeLevel: 8, minWords: 80, maxWords: 120 });
    expect(draft.title).toBe("书面表达指导：书信（Letters and Emails）");
    expect(draft.analysis.length).toBeGreaterThanOrEqual(4);
    expect(draft.analysis.join(" ")).toContain("80—120 词");
    expect(draft.outline[0]).toContain("Dear");
    expect(draft.expressions.join(" ")).toContain("looking forward to");
    expect(draft.rubric.map((entry) => entry.dimension)).toContain("内容要点");
    expect(draft.model.startsWith("Dear Mr. Green,")).toBe(true);
    expect(draft.checkNote).toContain("不能作为学生的作业");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnWritingGuide.validate(draft)).toBe(true);
  });

  it("writes a shorter, simpler model for a primary class", async () => {
    const primary = await writing({ ...BASE, topic: "书信", minWords: 60, maxWords: 90 });
    const junior = await writing({ ...BASE, topic: "书信", stage: "初中", gradeLevel: 8, minWords: 80, maxWords: 120 });
    expect(countWords(primary.model)).toBeLessThan(countWords(junior.model));
    expect(primary.analysis.join(" ")).toContain("60—90 词");
  });

  it("gives a general guide for a kind of writing it does not hold, and says so", async () => {
    const draft = await writing({ ...BASE, topic: "新闻报道", minWords: 60, maxWords: 90 });
    expect(draft.title).toContain("记叙文");
    expect(draft.checkNote).toContain("没有收录");
    expect(cnWritingGuide.validate(draft)).toBe(true);
  });

  it("takes the kind of text a topic names before the topic it is about", async () => {
    const kindOf = async (topic: string) => (await writing({ ...BASE, topic, minWords: 60, maxWords: 90 })).title;
    expect(await kindOf("给朋友的一封信")).toContain("书信");
    expect(await kindOf("a letter to my friend")).toContain("书信");
    expect(await kindOf("an email about the school trip")).toContain("书信");
    expect(await kindOf("a speech about the environment")).toContain("演讲稿");
    expect(await kindOf("a survey about hobbies")).toContain("图表作文");
    expect(await kindOf("a notice about the school trip")).toContain("通知");
    expect(await kindOf("a book review of a story about friendship")).toContain("读后感");
    // With no kind of text named, the topic decides as before.
    expect(await kindOf("朋友")).toContain("家庭与朋友");
    expect(await kindOf("environment")).toContain("环保");
    expect(await kindOf("hobbies")).toContain("兴趣爱好");
    for (const topic of ["给朋友的一封信", "a speech about the environment", "a survey about hobbies"]) {
      const draft = await writing({ ...BASE, topic, minWords: 60, maxWords: 90 });
      expect(draft.checkNote, topic).not.toContain("没有收录");
      expect(draft.checkNote, topic).toContain("不能作为学生的作业");
    }
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnWritingGuide.demo({ topic: 1, minWords: "many" } as never);
    expect(cnWritingGuide.validate(draft)).toBe(true);
    expect(draft.model.length).toBeGreaterThan(40);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnWritingGuide.demo({ ...BASE, topic: "书信", minWords: 60, maxWords: 90 });
    const rubric = draft.rubric[0];
    expect(cnWritingGuide.validate(undefined)).toBe(false);
    expect(cnWritingGuide.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnWritingGuide.validate({ ...draft, model: undefined })).toBe(false);
    expect(cnWritingGuide.validate({ ...draft, outline: [{ step: 1 }] })).toBe(false);
    expect(cnWritingGuide.validate({ ...draft, rubric: [{ dimension: rubric.dimension }] })).toBe(false);
    expect(cnWritingGuide.validate({ ...draft, rubric: [{ ...rubric, lookFor: false }] })).toBe(false);
  });

  it("holds a model of the right length for every kind of writing at both levels", async () => {
    const kinds = [
      "自我介绍",
      "家庭与朋友",
      "校园生活",
      "兴趣爱好",
      "节日",
      "旅行",
      "环保",
      "志愿服务",
      "书信",
      "通知",
      "演讲稿",
      "读后感",
      "图表作文",
      "新闻报道",
    ];
    for (const kind of kinds) {
      for (const level of LEVELS) {
        const range = writingRange(level.stage === "小学" ? "primary" : "junior");
        const draft = await writing({ ...BASE, topic: kind, ...level, ...range });
        const words = countWords(draft.model);
        expect(words, `${kind} ${level.stage}: ${words} words`).toBeGreaterThanOrEqual(range.min);
        expect(words, `${kind} ${level.stage}: ${words} words`).toBeLessThanOrEqual(range.max);
        expect(draft.outline.length, kind).toBeGreaterThanOrEqual(4);
        expect(draft.expressions.length, kind).toBeGreaterThanOrEqual(4);
        expect(draft.rubric, kind).toHaveLength(4);
      }
    }
  });
});

/* ------------------------------------------------------------------- vocab */

describe("offline vocabulary memory", () => {
  const vocab = (payload: Record<string, unknown>) => run<VocabMemoryDraft>("cn_vocab_memory", payload);

  it("gives words with a transcription, a meaning, a memory aid, an example and a collocation", async () => {
    const draft = await vocab({ ...BASE, topic: "环境", stage: "初中", gradeLevel: 7 });
    expect(draft.title).toBe("词汇助记：环境（初中）");
    expect(draft.words).toHaveLength(5);
    expect(draft.words.map((entry) => entry.word)).toContain("recycle");
    for (const entry of draft.words) {
      expect(entry.phonetic).toMatch(/^\/.+\/$/);
      expect(entry.pos.length).toBeGreaterThan(0);
      expect(entry.meaning).toMatch(/[一-鿿]/);
      expect(entry.memory).toMatch(/[一-鿿]/);
      expect(entry.example).toMatch(/[A-Za-z]/);
      expect(entry.collocation.length).toBeGreaterThan(0);
    }
    expect(draft.review.join(" ")).toContain("5 个词");
    expect(draft.checkNote).toContain("音标");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnVocabMemory.validate(draft)).toBe(true);
  });

  it("chooses easier words for a primary class", async () => {
    const primary = await vocab({ ...BASE, topic: "环境" });
    expect(primary.title).toBe("词汇助记：环境（小学）");
    expect(primary.words.map((entry) => entry.word)).toContain("rubbish");
  });

  it("gives general words for a topic it does not hold, and says so", async () => {
    const draft = await vocab({ ...BASE, topic: "太空" });
    expect(draft.title).toContain("通用示例");
    expect(draft.checkNote).toContain("没有收录");
    expect(draft.words.length).toBeGreaterThanOrEqual(5);
    expect(cnVocabMemory.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnVocabMemory.demo({ topic: null, words: 2 } as never);
    expect(cnVocabMemory.validate(draft)).toBe(true);
    expect(draft.words.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnVocabMemory.demo({ ...BASE, topic: "环境" });
    const word = draft.words[0];
    expect(cnVocabMemory.validate(undefined)).toBe(false);
    expect(cnVocabMemory.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnVocabMemory.validate({ ...draft, words: undefined })).toBe(false);
    expect(cnVocabMemory.validate({ ...draft, review: [1] })).toBe(false);
    expect(cnVocabMemory.validate({ ...draft, words: [{ word: word.word }] })).toBe(false);
    expect(cnVocabMemory.validate({ ...draft, words: [{ ...word, extra: 1 }] })).toBe(false);
    expect(cnVocabMemory.validate({ ...draft, words: [{ ...word, phonetic: 1 }] })).toBe(false);
  });

  it("holds five sound words for every topic at both levels", async () => {
    for (const topic of [...TOPIC_NAMES, "太空"]) {
      for (const level of LEVELS) {
        const draft = await vocab({ ...BASE, topic, ...level });
        expect(draft.words.length, `${topic} ${level.stage}`).toBeGreaterThanOrEqual(5);
        expect(new Set(draft.words.map((entry) => entry.word)).size, topic).toBe(draft.words.length);
        for (const entry of draft.words) {
          expect(entry.phonetic, `${topic}: ${entry.word}`).toMatch(/^\/[^/]+\/$/);
          expect(entry.example.endsWith(".") || entry.example.endsWith("?"), `${topic}: ${entry.word}`).toBe(true);
        }
      }
    }
  });
});

/* ----------------------------------------------------- what every note says */

describe("what every English check note says", () => {
  it("says when the class is not an English class, when it cannot use the notes, and for a class in 高中", async () => {
    const drafts = await Promise.all([
      run<ListeningScriptDraft>("cn_listening_script", { ...BASE, subject: "Math", subjectZh: "数学", notes: "多练数字。", wordsPerMinute: 100 }),
      run<ReadingMaterialDraft>("cn_reading_material", { ...BASE, subject: "Math", subjectZh: "数学", notes: "多练数字。", minWords: 80, maxWords: 150 }),
      run<GrammarFocusDraft>("cn_grammar_focus", { ...BASE, subject: "Math", subjectZh: "数学", notes: "多练数字。" }),
      run<VocabMemoryDraft>("cn_vocab_memory", { ...BASE, subject: "Math", subjectZh: "数学", notes: "多练数字。" }),
    ]);
    for (const draft of drafts) {
      expect(draft.checkNote).toContain("不是英语");
      expect(draft.checkNote).toContain("数学");
      expect(draft.checkNote).toContain("备注");
      expect(draft.checkNote).toContain("AI 草稿");
    }

    const senior = await run<ListeningScriptDraft>("cn_listening_script", {
      ...BASE,
      stage: "高中",
      gradeLevel: 10,
      notes: "",
      wordsPerMinute: 120,
    });
    expect(senior.checkNote).toContain("没有高中专用的材料");
    expect(senior.checkNote).not.toContain("备注");
    expect(senior.checkNote).not.toContain("不是英语");
  });

  it("reads a class stored as ELA as an English class", async () => {
    const draft = await run<ListeningScriptDraft>("cn_listening_script", {
      ...BASE,
      subject: "ELA",
      subjectZh: "语文",
      notes: "",
      wordsPerMinute: 100,
    });
    expect(draft.checkNote).not.toContain("不是英语");
  });

  it("answers generally, and says so, for a topic that holds nothing but generic words", async () => {
    const topic = "protect our eyes";
    const drafts = await Promise.all([
      run<ListeningScriptDraft>("cn_listening_script", { ...BASE, topic, wordsPerMinute: 100 }),
      run<SpeakingTaskDraft>("cn_speaking_task", { ...BASE, topic }),
      run<ReadingMaterialDraft>("cn_reading_material", { ...BASE, topic, minWords: 80, maxWords: 150 }),
      run<VocabMemoryDraft>("cn_vocab_memory", { ...BASE, topic }),
      run<WritingGuideDraft>("cn_writing_guide", { ...BASE, topic, minWords: 60, maxWords: 90 }),
    ]);
    // The four topic tools answer with their general example; the writing tool's is a narrative.
    for (const draft of drafts.slice(0, 4)) expect(draft.title).toContain("通用示例");
    expect(drafts[4].title).toContain("记叙文");
    for (const draft of drafts) {
      expect(draft.checkNote).toContain("没有收录");
      expect(draft.checkNote).toContain(topic);
      expect(draft.checkNote).toContain("AI 草稿");
    }
  });
});
