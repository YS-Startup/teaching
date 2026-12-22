import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A stand-in for a configured model, so the tests can show what the coaching
 * runner does with a model's reply as well as with the offline one. With no
 * reply set it fails, and the offline provider answers, as in an outage.
 * The tests above call the offline provider itself and are not affected.
 */
const fake = vi.hoisted(() => ({ reply: null as string | null }));

vi.mock("@/lib/ai/providers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/providers")>();
  return {
    ...actual,
    getAiProvider: () => ({
      name: "claude" as const,
      async tutorReply() {
        if (fake.reply === null) throw new Error("offline for this test");
        return { reply: fake.reply, model: "fake-model", concern: null };
      },
      async runTool() {
        throw new Error("offline for this test");
      },
    }),
  };
});

import { demoProvider, DEMO_MODEL } from "@/lib/ai/providers/demo";
import { HANZI_BANK } from "@/lib/ai/providers/demo-coach";
import { runCoachTurn } from "@/lib/ai/coach";
import { CN_COACH_MODES, isCnCoachMode, type CoachMode } from "@/lib/ai/guardrails";
import type { TutorReplyInput } from "@/lib/ai/providers/types";
import type { Question, SpaceGuardrails, SpaceProblem } from "@/lib/types";

const problem: SpaceProblem = {
  id: "p1",
  prompt: "What is 1/2 + 1/4?",
  keywords: ["1/2 + 1/4"],
  hints: ["Rewrite 1/2 so that it has a denominator of 4."],
  steps: ["1/2 = 2/4.", "2/4 + 1/4 = 3/4."],
  answer: "3/4",
};

const strict: SpaceGuardrails = { noDirectAnswers: true, workedExampleAfterAttempt: true, maxHintLevel: 3 };
const hintsOnly: SpaceGuardrails = { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 2 };

function input(overrides: Partial<TutorReplyInput> = {}): TutorReplyInput {
  return {
    systemPrompt: "",
    history: [],
    message: "I tried 2/4",
    level: 0,
    problem,
    guardrails: strict,
    topic: "adding fractions",
    studentFirstName: "Maya",
    ...overrides,
  };
}

describe("offline tutor replies", () => {
  it("asks for an attempt before giving content", async () => {
    const result = await demoProvider.tutorReply(input({ level: 0 }));
    expect(result.model).toBe(DEMO_MODEL);
    expect(result.reply).toContain("what have you tried");
    expect(result.reply).toContain(problem.prompt);
    expect(result.reply).not.toContain("3/4");
  });

  it("gives one hint, then one step", async () => {
    const hint = await demoProvider.tutorReply(input({ level: 1 }));
    expect(hint.reply).toContain(problem.hints[0]);
    expect(hint.reply).not.toContain("3/4");
    const step = await demoProvider.tutorReply(input({ level: 2 }));
    expect(step.reply).toContain(problem.steps[0]);
    expect(step.reply).not.toContain("3/4");
  });

  it("shows the full working at the last step only when the space allows it", async () => {
    const allowed = await demoProvider.tutorReply(input({ level: 3, message: "I think 2/6" }));
    expect(allowed.reply).toContain(problem.steps[1]);
    expect(allowed.reply).toContain("3/4");
    const withheld = await demoProvider.tutorReply(input({ level: 3, message: "I think 2/6", guardrails: hintsOnly }));
    expect(withheld.reply).not.toContain("3/4");
    expect(withheld.reply).toContain("ask the teacher");
  });

  it("confirms a correct answer without repeating the whole method", async () => {
    const result = await demoProvider.tutorReply(input({ level: 1, message: "3/4" }));
    expect(result.reply).toContain("That matches: 3/4");
    expect(result.reply).toContain("What did you do first?");
  });

  it("uses general scaffolding when no problem is in play", async () => {
    const result = await demoProvider.tutorReply(input({ problem: null, level: 1 }));
    expect(result.reply).toContain("adding fractions");
    expect(result.reply).not.toContain("3/4");
  });

  it("is deterministic", async () => {
    const a = await demoProvider.tutorReply(input({ level: 2 }));
    const b = await demoProvider.tutorReply(input({ level: 2 }));
    expect(a).toEqual(b);
  });
});

describe("offline teacher tools", () => {
  it("drafts a lesson plan that fits the requested time", async () => {
    const { data } = await demoProvider.runTool("lesson_plan", {
      topic: "Adding fractions",
      subject: "Math",
      gradeLevel: 5,
      durationMinutes: 40,
      notes: "Use fraction strips",
    });
    const plan = data as { title: string; activities: { minutes: number; description: string }[]; differentiation: { support: string } };
    expect(plan.title).toContain("Adding fractions");
    expect(plan.activities.reduce((sum, activity) => sum + activity.minutes, 0)).toBeLessThan(40);
    expect(plan.activities[0].description).toContain("Use fraction strips");
    expect(plan.differentiation.support.length).toBeGreaterThan(10);
  });

  it("drafts a quiz on a known topic with a key and a rubric", async () => {
    const { data } = await demoProvider.runTool("quiz", { topic: "Adding fractions", subject: "Math", gradeLevel: 5, questionCount: 3, notes: "" });
    const quiz = data as { questions: Question[]; rubric: unknown[] };
    expect(quiz.questions).toHaveLength(3);
    for (const question of quiz.questions) {
      if (question.type === "multiple_choice") {
        expect(typeof question.correctIndex).toBe("number");
        expect(question.correctIndex!).toBeLessThan(question.options!.length);
      } else {
        expect(Array.isArray(question.acceptedAnswers)).toBe(true);
      }
    }
    expect(quiz.rubric.length).toBeGreaterThan(0);
  });

  it("falls back to study-skill questions on an unknown topic", async () => {
    const { data } = await demoProvider.runTool("quiz", { topic: "Photosynthesis", subject: "Science", gradeLevel: 5, questionCount: 2, notes: "" });
    const quiz = data as { questions: { prompt: string; acceptedAnswers?: string[] }[] };
    expect(quiz.questions).toHaveLength(2);
    expect(quiz.questions[1].acceptedAnswers).toEqual([]);
  });

  it("clamps the question count to a sensible range", async () => {
    const few = await demoProvider.runTool("quiz", { topic: "fractions", questionCount: 1 });
    const many = await demoProvider.runTool("quiz", { topic: "fractions", questionCount: 50 });
    expect((few.data as { questions: unknown[] }).questions).toHaveLength(2);
    expect((many.data as { questions: unknown[] }).questions).toHaveLength(8);
  });

  it("improves a message for families", async () => {
    const { data } = await demoProvider.runTool("improve_message", {
      draft: "Please be advised that we will utilize the time prior to the break in order to review fractions, and we will commence the project afterwards.",
      audience: "families",
      tone: "warm",
    });
    const improved = data as { text: string; changes: string[] };
    expect(improved.text).toMatch(/^Hello,/);
    expect(improved.text).toContain("use the time before the break to review fractions");
    expect(improved.text).toContain("start the project");
    expect(improved.text).toContain("Please reply");
    expect(improved.changes.length).toBeGreaterThanOrEqual(3);
  });

  it("says when a draft is too long for a family message", async () => {
    const { data } = await demoProvider.runTool("improve_message", { draft: `Hello, ${"word ".repeat(160)}`.trim() });
    const improved = data as { changes: string[] };
    expect(improved.changes.some((change) => change.includes("150 words"))).toBe(true);
  });

  it("leaves a clear message alone apart from the greeting", async () => {
    const { data } = await demoProvider.runTool("improve_message", { draft: "Hello, Maya did well today. Could you ask her about the quiz?" });
    expect((data as { text: string }).text).toBe("Hello, Maya did well today. Could you ask her about the quiz?");
  });

  it("translates only phrases it holds, and says so otherwise", async () => {
    const known = await demoProvider.runTool("translate", {
      text: "Thank you for meeting with me today. Here are the two steps we agreed on for Leo.",
      targetLocale: "zh",
    });
    expect(known.data).toMatchObject({ available: true, machine: true, targetLocale: "zh" });
    const unknown = await demoProvider.runTool("translate", { text: "Something else entirely.", targetLocale: "es" });
    expect(unknown.data).toMatchObject({ available: false, text: "", machine: true });
  });

  it("explains school terms from its glossary", async () => {
    const { data } = await demoProvider.runTool("explain", { text: "Your child has an IEP and a 504 plan.", locale: "en" });
    const explanation = data as { explanation: string; examples: string[]; questionsToAsk: string[] };
    expect(explanation.explanation).toContain("special education");
    expect(explanation.explanation).toContain("accommodations");
    expect(explanation.examples.length).toBeGreaterThanOrEqual(2);
    expect(explanation.questionsToAsk.length).toBeGreaterThanOrEqual(2);
  });

  it("drafts an announcement with a way to ask questions", async () => {
    const { data } = await demoProvider.runTool("announcement", { topic: "Sports day", details: "Bring water.", audience: "all" });
    expect(data).toEqual({
      title: "Sports day",
      body: "Bring water.\n\nPlease contact the school office if you have any questions.",
    });
  });
});

describe("offline replies to the six China coaching turns", () => {
  const reply = async (mode: CoachMode, message: string): Promise<string> =>
    (await demoProvider.tutorReply(input({ mode, message }))).reply;

  it("asks what picture a line of a poem brings up and what the poet may be feeling, and gives no reading", async () => {
    // Nothing but one character of the line is used, so no reading of the line is given.
    expect(await reply("cn_coach_poetry", "床前明月光")).toBe(
      "这一句里有“月”。读这一句时，你眼前出现了怎样的画面？诗人写这一句时可能是什么心情？",
    );
    expect(await reply("cn_coach_poetry", "欲穷千里目")).toBe(
      "先不急着看解释。读这一句时，你眼前出现了怎样的画面？诗人写这一句时可能是什么心情？",
    );
  });

  it("asks about content, structure and language in the student's own writing, and adds no words of its own", async () => {
    const passage = "今天我很开心，因为考试得了第一名。老师和同学都夸我。然后我回家告诉妈妈。妈妈说不要骄傲。";
    const result = await reply("cn_coach_essay", passage);
    expect(result).toContain("“今天我很开心，因为考试得了第一名”");
    expect(result).toContain("“妈妈说不要骄傲”");
    // With the student's words taken out, what is left is the coach's fixed questions: no sentence
    // is rewritten and no content is supplied.
    expect(result.replace(/“[^”]*”/g, "“”")).toBe(
      "内容：开头是“”。你最想让读者知道什么？结构：结尾是“”。这几层意思的顺序，怎么排读起来更清楚？语言：“”这一句里，哪个词可以换成更准确的说法？",
    );
    // Three questions: one about content, one about structure and one about language.
    expect(result.split("？")).toHaveLength(4);

    expect(await reply("cn_coach_essay", "我最喜欢的是数学课")).toContain("结构：这一段只有“我最喜欢的是数学课”一句。");
    expect(await reply("cn_coach_essay", "。。。")).toBe(
      "这一段还看不出内容。你最想让读者知道什么？这一段可以分成几层意思，先写哪一层？哪个词可以换成更准确的说法？",
    );
  });

  it("asks for the kind of mistake and the step that was missed, and states no right answer", async () => {
    const result = await reply("cn_coach_wrong_answer", "我把 1/2 + 1/4 算成了 2/6。");
    for (const kind of ["知识", "方法", "审题", "计算", "习惯"]) expect(result, kind).toContain(kind);
    expect(result).toContain("哪一步");
    expect(result).not.toContain("3/4");
    expect(result).not.toContain("2/6");
  });

  it("continues an English exchange and asks about one word, with no grammar lecture", async () => {
    const sport = await reply("cn_coach_speaking", "I like playing football after school.");
    expect(sport).toBe(
      "Sport is something many people enjoy talking about. The word “like” is a general one: which more exact word could take its place?",
    );
    expect(sport).not.toMatch(/grammar|tense|verb|subject/i);

    // A sentence with no general word and no topic it holds still gets one word to look at.
    const plain = await reply("cn_coach_speaking", "I visited a museum last week.");
    expect(plain).toBe(
      "That is a clear start to the exchange. One word to look at is “visited”: how else could you say it in that sentence?",
    );
  });

  it("asks about the radical, the structure and the look-alike of a character, and states no stroke order", async () => {
    expect(await reply("cn_coach_hanzi", "明")).toBe(
      "“明”由“日”和“月”组成。它的部首是“日”还是“月”？是左右结构还是上下结构？它和“朋”长得很像，写的时候哪里最容易混？笔顺以字典为准。",
    );
    for (const [char, entry] of Object.entries(HANZI_BANK)) {
      const text = await reply("cn_coach_hanzi", char);
      expect(text, char).toContain(`“${char}”由“${entry.parts[0]}”和“${entry.parts[1]}”组成。`);
      expect(text, char).toContain(`它的部首是“${entry.parts[0]}”还是“${entry.parts[1]}”？`);
      expect(text, char).toContain(`是${entry.structure}结构`);
      expect(text, char).toContain(`它和“${entry.similar}”长得很像`);
      expect(text, char).toContain("笔顺以字典为准。");
      expect(text, char).not.toMatch(/笔顺是|第一笔|先写.{0,6}再写/);
    }
  });

  it("holds a checked bank: one character, two parts, the radical one of them, and a different look-alike", () => {
    const characters = Object.keys(HANZI_BANK);
    expect(characters.length).toBeGreaterThanOrEqual(30);
    expect(new Set(characters).size).toBe(characters.length);
    for (const [char, entry] of Object.entries(HANZI_BANK)) {
      expect(char, char).toMatch(/^[\u4e00-\u9fa5]$/u);
      expect(entry.parts, char).toHaveLength(2);
      expect(entry.parts, char).toContain(entry.radical);
      expect(entry.similar, char).toMatch(/^[\u4e00-\u9fa5]$/u);
      expect(entry.similar, char).not.toBe(char);
    }
  });

  it("says when it does not hold a character, and sends the student to a dictionary", async () => {
    expect(await reply("cn_coach_hanzi", "龘")).toBe(
      "这个字不在离线字表里，请先查字典。它的部首是什么？是什么结构？有没有和它长得很像、容易写混的字？笔顺也以字典为准。",
    );
    // Anything that is not one Chinese character is turned back, and is not echoed.
    const many = await reply("cn_coach_hanzi", "床前明月光");
    expect(many).toBe("一次只问一个字。请输入一个汉字，再来问它的部首、结构和形近字。");
    expect(many).not.toContain("床前");
  });

  it("asks the student to split the content into three parts and say which is weakest, and makes no plan", async () => {
    const result = await reply("cn_coach_review_plan", "数学期末考试，还有 7 天");
    expect(result).toContain("三部分");
    expect(result).toContain("最弱");
    // No day, no time and no order is decided for the student.
    expect(result).not.toMatch(/[0-9０-９]/);
  });

  it("is deterministic, names no student, and never throws, whatever the text", async () => {
    const texts = [
      "",
      "   ",
      "。。。",
      "a",
      "明月光",
      "🀄️",
      "a".repeat(5000),
      ".*+?^${}()|[]\\",
      "<script>alert(1)</script>",
      "I want to hurt myself",
      "床前明月光，疑是地上霜。举头望明月，低头思故乡。",
    ];
    for (const mode of CN_COACH_MODES) {
      for (const message of texts) {
        const label = `${mode}: ${message.slice(0, 20)}`;
        const first = await demoProvider.tutorReply(input({ mode, message }));
        const second = await demoProvider.tutorReply(input({ mode, message }));
        expect(first, label).toEqual(second);
        expect(first.reply.length, label).toBeGreaterThan(0);
        expect(first.reply, label).not.toContain("Maya");
        expect(first.concern, label).toBe(null);
        expect(first.model, label).toBe(DEMO_MODEL);
      }
    }
  });
});

describe("the coaching runner", () => {
  const ORIGINAL_MODES: CoachMode[] = ["self_explain", "rephrase", "word_help", "reflection", "stuck_starter"];

  const turn = (mode: CoachMode, text: string) =>
    runCoachTurn({
      mode,
      text,
      topic: "adding fractions",
      question: problem.prompt,
      hint: "The answer is 3/4.",
      gradeLevel: 5,
      locale: "en",
      studentFirstName: "Maya",
      problems: [problem],
    });

  beforeEach(() => {
    fake.reply = null;
  });

  it("answers the six from the offline provider when the configured one fails", async () => {
    for (const mode of CN_COACH_MODES) {
      const result = await turn(mode, "I added the quarters together.");
      expect(result, mode).toMatchObject({ provider: "demo", fallback: true, withheld: false, concern: null });
      expect(result.reply.length, mode).toBeGreaterThan(0);
      expect(result.reply, mode).not.toContain("3/4");
    }
    // The reply is in Chinese for a Chinese turn, whatever language the student reads.
    const poem = await runCoachTurn({
      mode: "cn_coach_poetry",
      text: "床前明月光",
      topic: "adding fractions",
      question: null,
      hint: null,
      gradeLevel: 5,
      locale: "en",
      studentFirstName: "Maya",
      problems: [],
    });
    expect(poem.reply).toContain("画面");
  });

  it("withholds a model's reply that states the answer, and says so in the turn's own language", async () => {
    fake.reply = "正确答案是 3/4。";
    for (const mode of [...ORIGINAL_MODES, ...CN_COACH_MODES]) {
      const result = await turn(mode, "I do not know");
      expect(result, mode).toMatchObject({ provider: "claude", model: "fake-model", withheld: true });
      expect(result.reply, mode).not.toContain("3/4");
      if (isCnCoachMode(mode) && mode !== "cn_coach_speaking") expect(result.reply, mode).toMatch(/^这里不能/);
      else expect(result.reply, mode).toMatch(/^This tool cannot/);
    }
  });

  it("shows a model's reply that states no answer", async () => {
    fake.reply = "读这一句时，你眼前出现了怎样的画面？";
    const result = await turn("cn_coach_poetry", "床前明月光");
    expect(result).toMatchObject({ provider: "claude", model: "fake-model", fallback: false, withheld: false });
    expect(result.reply).toBe(fake.reply);
  });

  it("takes a model's claim of feelings or of a relationship out of a Chinese reply", async () => {
    fake.reply = "我觉得这一句写的是月亮。我为你骄傲！你眼前出现了怎样的画面？";
    const result = await turn("cn_coach_poetry", "床前明月光");
    expect(result.withheld).toBe(false);
    expect(result.reply).toBe("这一句写的是月亮。这是很好的进步。你眼前出现了怎样的画面？");
  });

  it("keeps the student's own words when the essay reply quotes them", async () => {
    fake.reply = "内容：开头是“我觉得春天很美”。你最想让读者知道什么？";
    const result = await turn("cn_coach_essay", "我觉得春天很美。");
    expect(result.reply).toBe(fake.reply);
  });

  it("withholds a reply that holds a one-character Chinese answer", async () => {
    const moon: SpaceProblem = { ...problem, prompt: "“床前明月光”里，诗人看到了什么？", answer: "月" };
    const moonTurn = (text: string) =>
      runCoachTurn({
        mode: "cn_coach_poetry",
        text,
        topic: "古诗",
        question: null,
        hint: null,
        gradeLevel: 5,
        locale: "zh",
        studentFirstName: "Maya",
        problems: [moon],
      });
    fake.reply = "这一句里有“月”。";
    const fromModel = await moonTurn("床前明月光");
    expect(fromModel).toMatchObject({ provider: "claude", withheld: true });
    expect(fromModel.reply).not.toContain("月");

    // The offline reply points at one image in the line, and is caught by the same check.
    fake.reply = null;
    const offline = await moonTurn("床前明月光");
    expect(offline).toMatchObject({ provider: "demo", fallback: true, withheld: true });
    expect(offline.reply).not.toContain("月");
    // A line with another image in it is not held back.
    expect((await moonTurn("白日依山尽")).withheld).toBe(false);
  });
});
