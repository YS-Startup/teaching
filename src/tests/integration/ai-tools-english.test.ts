import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as listeningScript } from "@/app/api/teacher/ai/listening-script/route";
import { POST as speakingTask } from "@/app/api/teacher/ai/speaking-task/route";
import { POST as readingMaterial } from "@/app/api/teacher/ai/reading-material/route";
import { POST as grammarFocus } from "@/app/api/teacher/ai/grammar-focus/route";
import { POST as writingGuide } from "@/app/api/teacher/ai/writing-guide/route";
import { POST as vocabMemory } from "@/app/api/teacher/ai/vocab-memory/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { listeningScript as listeningScriptFeature } from "@/lib/ai/features/english/listening-script";
import { demoProvider } from "@/lib/ai/providers/demo";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../tools-helpers";
import type { Role } from "@/lib/types";

useTestDb();
beforeEach(() => {
  resetAiRateLimit();
  // The seeded school keeps no English class for this teacher. One is added for each stage the tools tell apart.
  const insert = getDb().prepare(
    "INSERT INTO classes (id, school_id, name, subject, grade_level, teacher_id, room, period) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  insert.run("cls_g5eng", "sch_maple", "Grade 5 English", "English", 5, "tch_rivera", "204", "2");
  insert.run("cls_g8ela", "sch_maple", "Grade 8 ELA", "ELA", 8, "tch_rivera", "302", "3");
  insert.run("cls_g10eng", "sch_maple", "Grade 10 English", "English", 10, "tch_rivera", "402", "1");
});

/** What every English tool is given, besides the lengths its own tool works out by rule. */
const SENT = ["competencies", "gradeLevel", "isEnglish", "notes", "stage", "stageId", "subject", "subjectZh", "topic"];

const ROUTES = [
  { id: "listening-script", feature: "listening_script", topic: "校园生活", post: listeningScript, extra: ["wordsPerMinute"] },
  { id: "speaking-task", feature: "speaking_task", topic: "校园生活", post: speakingTask, extra: [] },
  { id: "reading-material", feature: "reading_material", topic: "环境", post: readingMaterial, extra: ["minWords", "maxWords"] },
  { id: "grammar-focus", feature: "grammar_focus", topic: "一般现在时", post: grammarFocus, extra: [] },
  { id: "writing-guide", feature: "writing_guide", topic: "书信", post: writingGuide, extra: ["minWords", "maxWords"] },
  { id: "vocab-memory", feature: "vocab_memory", topic: "环境", post: vocabMemory, extra: [] },
] as const;

type Route = (typeof ROUTES)[number];

const url = (route: Route) => `/api/teacher/ai/${route.id}`;
const call = (route: Route, body: unknown, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
  route.post(apiRequest(url(route), { method: "POST", body, user: user ?? undefined }));

describe.each(ROUTES)("$feature", (route) => {
  const BODY = { classId: "cls_g5eng", topic: route.topic, notes: "多练数字和时间。" };

  it("is for the teacher of the class only", async () => {
    expect((await call(route, BODY, null)).status).toBe(401);
    expect((await call(route, BODY, ACCOUNTS.student)).status).toBe(403);
    expect((await call(route, BODY, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(route, BODY, ACCOUNTS.leader)).status).toBe(403);
    // A class of another teacher, this teacher on a class of another teacher, and a class that does not exist:
    // all reported as missing, so nothing about them leaks.
    expect((await call(route, { ...BODY, classId: "cls_g7math" })).status).toBe(404);
    expect((await call(route, BODY, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(route, { ...BODY, classId: "cls_nope" })).status).toBe(404);
    expect((await call(route, BODY)).status).toBe(200);
  });

  it("sends the topic, the notes, the class's subject, stage and competencies, and nothing else", async () => {
    const { response, payload } = await sentToProvider(() => call(route, BODY));
    const body = await readJson<{ data: { title: string; checkNote: string }; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.title).toContain(route.topic);
    expect(body.data.checkNote).toContain("AI 草稿");

    // The set of fields is the check: a student's name, the class's name or the teacher's name would be a field of its own.
    expect(Object.keys(payload).sort()).toEqual([...SENT, ...route.extra].sort());
    expect(payload.topic).toBe(route.topic);
    expect(payload.notes).toBe(BODY.notes);
    expect(payload.subject).toBe("English");
    expect(payload.subjectZh).toBe("英语");
    expect(payload.stage).toBe("小学");
    expect(payload.gradeLevel).toBe(5);
    expect(payload.competencies).toContain("语言能力");
  });

  it("takes personal details out of the notes the teacher typed", async () => {
    const { payload } = await sentToProvider(() =>
      call(route, { classId: "cls_g5eng", topic: route.topic, notes: "Maya Lin 这周的作业没交，联系邮箱 maya.lin@example.com。" }),
    );
    expect(Object.keys(payload).sort()).toEqual([...SENT, ...route.extra].sort());
    expect(payload.notes).not.toContain("Maya Lin");
    expect(payload.notes).not.toContain("maya.lin@example.com");
    expect(payload.notes).toContain("[name]");
    expect(payload.notes).toContain("[email]");
    expect(payload.notes).toContain("这周的作业没交");
  });

  it("records the action and saves nothing", async () => {
    const assignments = rowCount("assignments");
    const classes = rowCount("classes");
    await call(route, BODY);
    expect(auditRows(route.feature)).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("assignments")).toBe(assignments);
    expect(rowCount("classes")).toBe(classes);
  });

  it("needs a class and a topic", async () => {
    expect((await call(route, { topic: route.topic })).status).toBe(400);
    expect((await call(route, { classId: "cls_g5eng" })).status).toBe(400);
    expect((await call(route, { classId: "cls_g5eng", topic: "分" })).status).toBe(400);
    expect((await call(route, { classId: "cls_g5eng", topic: `  ${route.topic}  ` })).status).toBe(200);
  });
});

describe("the class an English tool works on", () => {
  const LISTENING = ROUTES[0];

  it("reads a class stored as ELA as an English class, with the English competencies", async () => {
    const { response, payload } = await sentToProvider(() =>
      call(LISTENING, { classId: "cls_g8ela", topic: "天气", notes: "" }),
    );
    const body = await readJson<{ data: { checkNote: string } }>(response);
    expect(payload.subject).toBe("ELA");
    expect(payload.subjectZh).toBe("英语");
    expect(payload.stage).toBe("初中");
    expect(payload.gradeLevel).toBe(8);
    expect(payload.competencies).toContain("语言能力");
    expect(payload.competencies).not.toContain("文化自信");
    expect(payload.wordsPerMinute).toBe(120);
    expect(body.data.checkNote).not.toContain("不是英语");
  });

  it("says when the class chosen is not an English class", async () => {
    const response = await call(LISTENING, { classId: "cls_g5math", topic: "天气", notes: "" });
    const body = await readJson<{ data: { title: string; checkNote: string } }>(response);
    expect(body.data.title).toContain("天气");
    expect(body.data.checkNote).toContain("不是英语");
    expect(body.data.checkNote).toContain("数学");
  });

  it("says for a class in 高中 that it holds no material for that stage", async () => {
    const response = await call(LISTENING, { classId: "cls_g10eng", topic: "天气", notes: "" });
    const body = await readJson<{ data: { checkNote: string } }>(response);
    expect(body.data.checkNote).toContain("没有高中专用的材料");
  });
});

describe("the figures worked out by rule", () => {
  const LISTENING = ROUTES[0];
  const READING = ROUTES[2];
  const WRITING = ROUTES[4];

  it("gives the length of a listening script and how long it takes to read", async () => {
    const { response, payload } = await sentToProvider(() =>
      call(LISTENING, { classId: "cls_g5eng", topic: "校园生活", notes: "" }),
    );
    const body = await readJson<{ figures: Record<string, number> }>(response);
    expect(payload.wordsPerMinute).toBe(100);
    expect(body.figures.wordsPerMinute).toBe(100);
    expect(body.figures.scriptWords).toBeGreaterThan(40);
    expect(body.figures.readingSeconds).toBe(Math.round((body.figures.scriptWords / 100) * 60));
    expect(body.figures.questionCount).toBe(4);
    // Every answer of the offline script is one of its options, so there is nothing to flag.
    expect(body.figures.answersOutsideOptions).toBeUndefined();
  });

  it("shows beside the draft a question whose answer is not one of its options", async () => {
    const draft = listeningScriptFeature.demo({
      topic: "校园生活",
      subject: "English",
      subjectZh: "英语",
      gradeLevel: 5,
      stage: "小学",
      stageId: "primary",
      isEnglish: true,
      competencies: ["语言能力"],
      notes: "",
      wordsPerMinute: 100,
    });
    const [first, second, ...rest] = draft.questions;
    // Whatever provider answered, the service counts the questions whose answer is not one of their options.
    const spy = vi.spyOn(demoProvider, "runTool").mockResolvedValueOnce({
      data: { ...draft, questions: [first, { ...second, answer: "At 7:50." }, ...rest] },
      model: "demo",
    });
    try {
      const body = await readJson<{ figures: Record<string, number> }>(
        await call(LISTENING, { classId: "cls_g5eng", topic: "校园生活", notes: "" }),
      );
      expect(body.figures.questionCount).toBe(4);
      expect(body.figures.answersOutsideOptions).toBe(1);
    } finally {
      spy.mockRestore();
    }
  });

  it("gives the length a reading passage must have, and the length it has", async () => {
    const { response, payload } = await sentToProvider(() =>
      call(READING, { classId: "cls_g8ela", topic: "环境", notes: "" }),
    );
    const body = await readJson<{ figures: Record<string, number | boolean> }>(response);
    expect(payload.minWords).toBe(150);
    expect(payload.maxWords).toBe(250);
    expect(body.figures.minWords).toBe(150);
    expect(body.figures.maxWords).toBe(250);
    expect(body.figures.passageWords).toBeGreaterThanOrEqual(150);
    expect(body.figures.passageWords).toBeLessThanOrEqual(250);
    expect(body.figures.withinRange).toBe(true);
    expect(body.figures.questionCount).toBe(5);

    const primary = await readJson<{ figures: Record<string, number | boolean> }>(
      await call(READING, { classId: "cls_g5eng", topic: "环境", notes: "" }),
    );
    expect(primary.figures.minWords).toBe(80);
    expect(primary.figures.maxWords).toBe(150);
    expect(primary.figures.withinRange).toBe(true);
  });

  it("gives the length a model composition has, against the length suggested for the stage", async () => {
    const junior = await readJson<{ figures: Record<string, number | boolean> }>(
      await call(WRITING, { classId: "cls_g8ela", topic: "书信", notes: "" }),
    );
    expect(junior.figures.minWords).toBe(80);
    expect(junior.figures.maxWords).toBe(120);
    expect(junior.figures.modelWords).toBeGreaterThanOrEqual(80);
    expect(junior.figures.modelWords).toBeLessThanOrEqual(120);
    expect(junior.figures.withinRange).toBe(true);

    const primary = await readJson<{ figures: Record<string, number | boolean> }>(
      await call(WRITING, { classId: "cls_g5eng", topic: "书信", notes: "" }),
    );
    expect(primary.figures.minWords).toBe(60);
    expect(primary.figures.maxWords).toBe(90);
    expect(primary.figures.withinRange).toBe(true);
  });

  it("gives no figures for the tools that work nothing out by rule", async () => {
    for (const route of [ROUTES[1], ROUTES[3], ROUTES[5]]) {
      const body = await readJson<{ figures?: unknown }>(
        await call(route, { classId: "cls_g5eng", topic: route.topic, notes: "" }),
      );
      expect(body.figures, route.feature).toBeUndefined();
    }
  });
});
