import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as poetryTeaching } from "@/app/api/teacher/ai/cn/poetry-teaching/route";
import { POST as classicalText } from "@/app/api/teacher/ai/cn/classical-text/route";
import { POST as essayRubric } from "@/app/api/teacher/ai/cn/essay-rubric/route";
import { POST as essayFeedback } from "@/app/api/teacher/ai/cn/essay-feedback/route";
import { POST as essayPrompt } from "@/app/api/teacher/ai/cn/essay-prompt/route";
import { POST as hanziTeaching } from "@/app/api/teacher/ai/cn/hanzi-teaching/route";
import { POST as wordsReview } from "@/app/api/teacher/ai/cn/words-review/route";
import { POST as wholeBook } from "@/app/api/teacher/ai/cn/whole-book/route";
import { POST as oralCommunication } from "@/app/api/teacher/ai/cn/oral-communication/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { demoProvider } from "@/lib/ai/providers/demo";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../china-helpers";
import type { Role } from "@/lib/types";

/**
 * The nine Chinese-language routes: who may ask, what is sent to the
 * provider, the draft, the figures worked out by rule, the audit row, and
 * that nothing is saved.
 */

useTestDb();
beforeEach(() => resetAiRateLimit());

/** The teacher of the two Chinese-language classes. */
const TEACHER = { id: "tch_okafor", role: "teacher" as Role };
const CLASS = "cls_g5ela";
/** A class of another teacher. */
const OTHER_CLASS = "cls_g5math";

const LONG =
  "到了公园，我们找了一块空地，妈妈帮我把风筝举起来，我拿着线轴一边跑一边放线，可是风筝总是飞不高，我跑得满头大汗，风筝还是一次次掉下来，我心里很着急。";
const ESSAY = [
  "星期天上午，妈妈带我去公园放风筝。",
  LONG,
  "妈妈笑着说：“别着急，我们再试一次。”这一次我们等风大了一点再放，风筝终于飞上了天。",
  "看着风筝越飞越高，我明白了：做事情不能着急，要找准时机。",
].join("\n");

type Post = (request: Request) => Promise<Response>;

interface Tool {
  feature: string;
  path: string;
  post: Post;
  body: Record<string, unknown>;
}

const TOOLS: Tool[] = [
  {
    feature: "cn_poetry_teaching",
    path: "/api/teacher/ai/cn/poetry-teaching",
    post: poetryTeaching,
    body: { classId: CLASS, text: "床前明月光，疑是地上霜。举头望明月，低头思故乡。", notes: "" },
  },
  {
    feature: "cn_classical_text",
    path: "/api/teacher/ai/cn/classical-text",
    post: classicalText,
    body: { classId: CLASS, text: "学而不思则罔，思而不学则殆。", notes: "" },
  },
  {
    feature: "cn_essay_rubric",
    path: "/api/teacher/ai/cn/essay-rubric",
    post: essayRubric,
    body: { classId: CLASS, topic: "那一刻，我长大了", notes: "记叙文" },
  },
  {
    feature: "cn_essay_feedback",
    path: "/api/teacher/ai/cn/essay-feedback",
    post: essayFeedback,
    body: { classId: CLASS, text: ESSAY, notes: "题目：放风筝。" },
  },
  {
    feature: "cn_essay_prompt",
    path: "/api/teacher/ai/cn/essay-prompt",
    post: essayPrompt,
    body: { classId: CLASS, topic: "成长", notes: "" },
  },
  {
    feature: "cn_hanzi_teaching",
    path: "/api/teacher/ai/cn/hanzi-teaching",
    post: hanziTeaching,
    body: { classId: CLASS, text: "白毛浮绿水，红掌拨清波。", notes: "" },
  },
  {
    feature: "cn_words_review",
    path: "/api/teacher/ai/cn/words-review",
    post: wordsReview,
    body: { classId: CLASS, topic: "多音字复习", notes: "" },
  },
  {
    feature: "cn_whole_book",
    path: "/api/teacher/ai/cn/whole-book",
    post: wholeBook,
    body: { classId: CLASS, topic: "西游记", notes: "" },
  },
  {
    feature: "cn_oral_communication",
    path: "/api/teacher/ai/cn/oral-communication",
    post: oralCommunication,
    body: { classId: CLASS, topic: "学会倾听", notes: "" },
  },
];

const tool = (feature: string): Tool => TOOLS.find((entry) => entry.feature === feature) as Tool;

/** The fields each tool is meant to send, and no others. */
const FIELDS: Record<string, string[]> = {
  cn_poetry_teaching: ["text", "subject", "subjectZh", "gradeLevel", "stage", "notes"],
  cn_classical_text: ["text", "subject", "subjectZh", "gradeLevel", "stage", "notes"],
  cn_essay_rubric: ["topic", "subject", "subjectZh", "gradeLevel", "stage", "competencies", "notes"],
  cn_essay_feedback: [
    "text",
    "subject",
    "subjectZh",
    "gradeLevel",
    "stage",
    "notes",
    "paragraphs",
    "sentences",
    "characters",
    "longSentenceCount",
    "longSentences",
  ],
  cn_essay_prompt: ["topic", "subject", "subjectZh", "gradeLevel", "stage", "competencies", "notes"],
  cn_hanzi_teaching: ["text", "subject", "subjectZh", "gradeLevel", "stage", "notes", "characters", "characterCount"],
  cn_words_review: ["topic", "subject", "subjectZh", "gradeLevel", "stage", "competencies", "notes"],
  cn_whole_book: ["topic", "subject", "subjectZh", "gradeLevel", "stage", "competencies", "notes"],
  cn_oral_communication: ["topic", "subject", "subjectZh", "gradeLevel", "stage", "competencies", "notes"],
};

const call = (entry: Tool, body: unknown, user: { id: string; role: Role } | null = TEACHER) =>
  entry.post(apiRequest(entry.path, { method: "POST", body, user: user ?? undefined }));

describe.each(TOOLS)("$feature", (entry) => {
  it("is for the teacher of the class only", async () => {
    expect((await call(entry, entry.body, null)).status).toBe(401);
    expect((await call(entry, entry.body, ACCOUNTS.student)).status).toBe(403);
    expect((await call(entry, entry.body, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(entry, entry.body, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's class: reported as missing, so nothing about it leaks.
    expect((await call(entry, { ...entry.body, classId: OTHER_CLASS })).status).toBe(404);
    expect((await call(entry, { ...entry.body, classId: "cls_missing" })).status).toBe(404);
    expect((await call(entry, entry.body)).status).toBe(200);
  });

  it("sends the class's subject, grade and stage, and the fields the tool is meant to send", async () => {
    const { response, payload } = await sentToProvider(() => call(entry, entry.body));
    expect(response.status).toBe(200);
    expect(payload.subjectZh).toBe("语文");
    expect(payload.stage).toBe("小学");
    expect(payload.gradeLevel).toBe(5);
    // The fields sent are the ones the tool needs: no class name, no teacher's name, no student.
    expect(Object.keys(payload).sort()).toEqual([...FIELDS[entry.feature]].sort());
  });

  it("records the action and saves nothing", async () => {
    const before = { assignments: rowCount("assignments"), submissions: rowCount("submissions") };
    await call(entry, entry.body);
    expect(auditRows(entry.feature)).toEqual([
      { actorId: TEACHER.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("assignments")).toBe(before.assignments);
    expect(rowCount("submissions")).toBe(before.submissions);
  });

  it("needs a class and its input", async () => {
    const key = "text" in entry.body ? "text" : "topic";
    const { classId, ...withoutClass } = entry.body;
    expect((await call(entry, {})).status).toBe(400);
    expect((await call(entry, withoutClass)).status).toBe(400);
    expect((await call(entry, { ...entry.body, [key]: "" })).status).toBe(400);
    expect((await call(entry, { ...entry.body, [key]: "春" })).status).toBe(400);
  });
});

describe("the drafts", () => {
  it("poetry teaching answers from the poem's lines", async () => {
    const entry = tool("cn_poetry_teaching");
    const body = await readJson<{ data: { title: string; glosses: { word: string; gloss: string }[] }; provider: string }>(
      await call(entry, entry.body),
    );
    expect(body.provider).toBe("demo");
    expect(body.data.title).toBe("静夜思（唐·李白）");
    expect(body.data.glosses).toContainEqual({ word: "疑", gloss: "好像，似乎。" });
  });

  it("classical text glosses the sentence and says to check every gloss", async () => {
    const entry = tool("cn_classical_text");
    const body = await readJson<{ data: { words: { word: string }[]; translations: { translation: string }[]; checkNote: string } }>(
      await call(entry, entry.body),
    );
    expect(body.data.words.map((item) => item.word)).toEqual(["罔", "殆"]);
    expect(body.data.translations[0].translation).toContain("迷惑");
    expect(body.data.checkNote).toContain("工具书");
  });

  it("essay rubric takes the genre from the notes when the title names none", async () => {
    const entry = tool("cn_essay_rubric");
    const body = await readJson<{ data: { title: string; dimensions: { dimension: string; weight: string }[] } }>(
      await call(entry, entry.body),
    );
    expect(body.data.title).toBe("《那一刻，我长大了》作文评分量表（记叙文）");
    expect(body.data.dimensions.map((item) => item.dimension)).toEqual(["选材与立意", "结构与条理", "细节与描写", "语言与书写"]);
  });

  it("essay prompt writes the prompt for the theme", async () => {
    const entry = tool("cn_essay_prompt");
    const body = await readJson<{ data: { title: string; requirements: string[] } }>(await call(entry, entry.body));
    expect(body.data.title).toBe("《那一刻，我长大了》");
    expect(body.data.requirements).toHaveLength(4);
  });

  it("words review gives the most entries to the focus", async () => {
    const entry = tool("cn_words_review");
    const body = await readJson<{ data: { polyphonic: { character: string; readings: string[] }[]; synonyms: unknown[] } }>(
      await call(entry, entry.body),
    );
    expect(body.data.polyphonic).toHaveLength(8);
    expect(body.data.polyphonic[0]).toEqual({ character: "行", readings: ["xíng", "háng"], example: expect.any(String) });
    expect(body.data.synonyms).toHaveLength(3);
  });

  it("whole-book reading plans the book by chapters", async () => {
    const entry = tool("cn_whole_book");
    const body = await readJson<{ data: { title: string; plan: { stage: string; chapters: string }[] } }>(await call(entry, entry.body));
    expect(body.data.title).toBe("西游记（明·吴承恩）");
    expect(body.data.plan.map((stage) => stage.chapters)).toEqual(["第 1–7 回", "第 8–22 回", "第 23–58 回", "第 59–97 回", "第 98–100 回"]);
  });

  it("oral communication holds the topic", async () => {
    const entry = tool("cn_oral_communication");
    const body = await readJson<{ data: { title: string; rubric: { dimension: string }[]; steps: string[] } }>(await call(entry, entry.body));
    expect(body.data.title).toBe("学会倾听");
    expect(body.data.rubric.map((item) => item.dimension)).toEqual(["倾听", "理解", "回应"]);
    expect(body.data.steps).toHaveLength(5);
  });
});

describe("essay feedback", () => {
  const entry = tool("cn_essay_feedback");

  it("returns the counts worked out by rule beside the draft, and no mark", async () => {
    const { response, payload } = await sentToProvider(() => call(entry, entry.body));
    const body = await readJson<{
      data: { comments: { excerpt: string }[]; sentences: { sentence: string }[]; summary: string; checkNote: string };
      figures: { paragraphs: number; sentences: number; characters: number; longSentences: number };
      flags: unknown[];
    }>(response);

    expect(body.figures).toEqual({ paragraphs: 4, sentences: 5, characters: 161, longSentences: 1 });
    expect(body.data.comments).toHaveLength(4);
    expect(body.data.sentences.map((item) => item.sentence)).toEqual([LONG]);
    expect(body.data.checkNote).toContain("不是分数");
    expect(body.flags).toEqual([]);
    // The draft is told the same figures.
    expect(payload.paragraphs).toBe(4);
    expect(payload.sentences).toBe(5);
    expect(payload.characters).toBe(161);
    expect(payload.longSentenceCount).toBe(1);
    expect(payload.longSentences).toEqual([LONG]);
  });

  it("takes a student's name out of a pasted essay before it is sent, and sends only the fields the tool needs", async () => {
    const db = getDb();
    db.prepare("UPDATE users SET name = ? WHERE id = ?").run("张小明", "stu_maya");
    const students = db.prepare("SELECT name FROM users WHERE role = 'student'").all() as unknown as { name: string }[];
    const essay = `姓名：张小明\n${ESSAY}`;
    const notes = "题目：放风筝。姓名：张小明";

    const { response, payload } = await sentToProvider(() => call(entry, { classId: CLASS, text: essay, notes }));
    expect(response.status).toBe(200);

    // What reaches the provider is the text as the scrubber left it: the name is gone from the essay and from the notes.
    expect(payload.text).toBe(essay.replace("张小明", "[name]"));
    expect(payload.notes).toBe(notes.replace("张小明", "[name]"));
    expect(students.map((student) => student.name)).toContain("张小明");
    const sent = JSON.stringify(payload);
    for (const student of students) expect(sent).not.toContain(student.name);
    // And the fields it is sent are the ones the tool is meant to send.
    expect(Object.keys(payload).sort()).toEqual([...FIELDS.cn_essay_feedback].sort());
  });

  it("marks wording the rules flag in every line the model wrote, and returns the flags beside the draft", async () => {
    const spy = vi.spyOn(demoProvider, "runTool").mockResolvedValue({
      data: {
        strengths: ["这篇作文比其他同学写得好。"],
        comments: [{ excerpt: "我从来不认真检查。", comment: "你总是这么马虎。" }],
        summary: "这篇作文不如其他同学写得好。",
        revisions: [{ aspect: "差生", suggestion: "你从来不认真检查。" }],
        sentences: [{ sentence: "我总是这样写。", problem: "这个学生很差。", fix: "你每次都这样写。" }],
        checkNote: "以上为 AI 草稿，使用前请核对。",
      },
      model: "test",
    });
    const response = await call(entry, entry.body);
    spy.mockRestore();

    const body = await readJson<{
      data: {
        summary: string;
        comments: { excerpt: string; comment: string }[];
        revisions: { aspect: string; suggestion: string }[];
        strengths: string[];
        sentences: { sentence: string; problem: string; fix: string }[];
      };
      flags: { kind: string; phrase: string }[];
    }>(response);
    expect(body.data.strengths).toEqual(["这篇作文【比其他同学】写得好。"]);
    expect(body.data.summary).toBe("这篇作文【不如】其他同学写得好。");
    expect(body.data.comments[0].comment).toBe("你【总是】这么【马虎】。");
    expect(body.data.revisions[0].aspect).toBe("【差生】");
    // The rules run in their own order: the deficit phrase is marked first, so the absolute around it is left as it is.
    expect(body.data.revisions[0].suggestion).toBe("你从来【不认真】检查。");
    expect(body.data.sentences[0].problem).toBe("【这个学生很差】。");
    expect(body.data.sentences[0].fix).toBe("你【每次都】这样写。");
    // The sentences quoted from the essay are the essay's own words, and are left as they are.
    expect(body.data.comments[0].excerpt).toBe("我从来不认真检查。");
    expect(body.data.sentences[0].sentence).toBe("我总是这样写。");
    expect(body.flags.map((flag) => `${flag.kind}:${flag.phrase}`).sort()).toEqual([
      "absolute:从来不",
      "absolute:总是",
      "absolute:每次都",
      "comparison:不如",
      "comparison:比其他同学",
      "deficit_language:不认真",
      "deficit_language:马虎",
      "label:差生",
      "label:这个学生很差",
    ]);
  });
});

describe("character writing guidance", () => {
  const entry = tool("cn_hanzi_teaching");

  it("returns the characters worked out by rule beside the draft", async () => {
    const { response, payload } = await sentToProvider(() => call(entry, entry.body));
    const body = await readJson<{
      data: { characters: { character: string; pinyin: string }[]; dictation: string[] };
      figures: { characters: number; workedOn: number };
    }>(response);

    const characters = ["白", "毛", "浮", "绿", "水", "红", "掌", "拨", "清", "波"];
    expect(body.figures).toEqual({ characters: 10, workedOn: 10 });
    expect(body.data.characters.map((item) => item.character)).toEqual(characters);
    expect(body.data.characters.map((item) => item.pinyin)).toEqual(["bái", "máo", "fú", "lǜ", "shuǐ", "hóng", "zhǎng", "bō", "qīng", "bō"]);
    expect(body.data.dictation).toContain("羽毛");
    expect(payload.characters).toEqual(characters);
    expect(payload.characterCount).toBe(10);
  });

  it("works on at most twelve characters, and says how many there were", async () => {
    const text = "春眠不觉晓处处闻啼鸟夜来风雨声花落知多少床前明月光疑是地上霜举头望明月低头思故乡";
    const { response, payload } = await sentToProvider(() => call(entry, { classId: CLASS, text, notes: "" }));
    const body = await readJson<{ data: { characters: unknown[]; checkNote: string }; figures: { characters: number; workedOn: number } }>(response);
    expect(body.figures).toEqual({ characters: 36, workedOn: 12 });
    expect(body.data.characters).toHaveLength(12);
    expect(body.data.checkNote).toContain("36 个不同的字");
    expect(payload.text).toBe(text);
  });
});
