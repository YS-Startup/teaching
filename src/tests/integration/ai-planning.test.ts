import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as exitTicket } from "@/app/api/teacher/ai/exit-ticket/route";
import { POST as rubricDraft } from "@/app/api/teacher/ai/rubric-draft/route";
import { POST as vocabularyList } from "@/app/api/teacher/ai/vocabulary-list/route";
import { POST as misconceptions } from "@/app/api/teacher/ai/misconceptions/route";
import { POST as workedExample } from "@/app/api/teacher/ai/worked-example/route";
import { POST as readingPassage } from "@/app/api/teacher/ai/reading-passage/route";
import { POST as readabilityCheck } from "@/app/api/teacher/ai/readability-check/route";
import { POST as wordProblems } from "@/app/api/teacher/ai/word-problems/route";
import { POST as discussionQuestions } from "@/app/api/teacher/ai/discussion-questions/route";
import { getDb } from "@/lib/db/connection";
import { resetAiRateLimit } from "@/lib/ai-route";
import { demoProvider } from "@/lib/ai/providers/demo";
import { readabilityFigures } from "@/lib/domain/readability";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { Role } from "@/lib/types";

useTestDb();
beforeEach(() => resetAiRateLimit());

const draft = (body: Record<string, unknown>, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
  exitTicket(
    apiRequest("/api/teacher/ai/exit-ticket", {
      method: "POST",
      body,
      user: user ?? undefined,
    }),
  );

describe("exit ticket", () => {
  it("is for the teacher of the class only", async () => {
    const body = { classId: "cls_g5math", topic: "adding fractions" };
    expect((await draft(body, null)).status).toBe(401);
    expect((await draft(body, ACCOUNTS.student)).status).toBe(403);
    expect((await draft(body, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft(body, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's class: reported as missing, so nothing about it leaks.
    expect((await draft(body, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await draft(body)).status).toBe(200);
  });

  it("drafts for the class's subject and grade, and records the action", async () => {
    const response = await draft({ classId: "cls_g5math", topic: "adding fractions", notes: "Common denominators." });
    const body = await readJson<{
      data: { title: string; questions: { prompt: string }[] };
      provider: string;
      model: string;
      fallback: boolean;
    }>(response);
    expect(body.data.title).toContain("adding fractions");
    expect(body.data.questions.length).toBeGreaterThan(0);
    expect(body.provider).toBe("demo");
    expect(body.fallback).toBe(false);

    const audit = getDb()
      .prepare("SELECT actor_id, actor_role, feature, provider, status FROM ai_audit_log WHERE feature = 'exit_ticket'")
      .all() as unknown as { actor_id: string; actor_role: string; feature: string; provider: string; status: string }[];
    expect(audit).toEqual([
      { actor_id: ACCOUNTS.teacher.id, actor_role: "teacher", feature: "exit_ticket", provider: "demo", status: "ok" },
    ]);
  });

  it("needs a class and a topic", async () => {
    expect((await draft({ topic: "fractions" })).status).toBe(400);
    expect((await draft({ classId: "cls_g5math" })).status).toBe(400);
    expect((await draft({ classId: "cls_g5math", topic: "ab" })).status).toBe(400);
  });

  it("saves nothing", async () => {
    const before = getDb().prepare("SELECT COUNT(*) AS n FROM assignments").get() as { n: number };
    await draft({ classId: "cls_g5math", topic: "adding fractions" });
    const after = getDb().prepare("SELECT COUNT(*) AS n FROM assignments").get() as { n: number };
    expect(after.n).toBe(before.n);
  });
});

/** A student's full name, which no planning tool may send or write. */
const STUDENT_FULL_NAME = "Maya Lin";

interface TopicRoute {
  feature: string;
  path: string;
  post: (request: Request) => Promise<Response>;
  body: { classId: string; topic: string; notes: string };
  /** What the draft must hold for this tool. */
  check: (data: unknown) => void;
}

const TOPIC_ROUTES: TopicRoute[] = [
  {
    feature: "rubric_draft",
    path: "/api/teacher/ai/rubric-draft",
    post: rubricDraft,
    body: {
      classId: "cls_g5math",
      topic: "A paragraph about a place that matters to you",
      notes: "Six to eight sentences, read to a partner.",
    },
    check: (data) => {
      const draftData = data as { title: string; criteria: { criterion: string }[] };
      expect(draftData.title).toContain("A paragraph about a place");
      expect(draftData.criteria.length).toBeGreaterThan(0);
    },
  },
  {
    feature: "vocabulary_list",
    path: "/api/teacher/ai/vocabulary-list",
    post: vocabularyList,
    body: { classId: "cls_g5math", topic: "adding fractions with unlike denominators", notes: "" },
    check: (data) => {
      const draftData = data as { terms: { term: string; translations: { locale: string }[] }[] };
      expect(draftData.terms.length).toBeGreaterThan(0);
      expect(draftData.terms[0].translations.map((translation) => translation.locale)).toEqual(["es", "zh"]);
    },
  },
  {
    feature: "misconceptions",
    path: "/api/teacher/ai/misconceptions",
    post: misconceptions,
    body: { classId: "cls_g5math", topic: "adding fractions with unlike denominators", notes: "" },
    check: (data) => {
      const draftData = data as { items: { misconception: string }[] };
      expect(draftData.items.length).toBeGreaterThan(0);
    },
  },
  {
    feature: "worked_example",
    path: "/api/teacher/ai/worked-example",
    post: workedExample,
    body: { classId: "cls_g5math", topic: "adding fractions with unlike denominators", notes: "" },
    check: (data) => {
      const draftData = data as { steps: { say: string }[]; answer: string };
      expect(draftData.steps.length).toBeGreaterThan(0);
      expect(draftData.answer).toBe("1/2");
    },
  },
  {
    feature: "reading_passage",
    path: "/api/teacher/ai/reading-passage",
    post: readingPassage,
    body: { classId: "cls_g5math", topic: "ecosystems", notes: "" },
    check: (data) => {
      const draftData = data as { passage: string; questions: { prompt: string }[] };
      expect(draftData.passage.length).toBeGreaterThan(100);
      expect(draftData.questions.length).toBeGreaterThan(0);
    },
  },
  {
    feature: "word_problems",
    path: "/api/teacher/ai/word-problems",
    post: wordProblems,
    body: { classId: "cls_g5math", topic: "adding fractions with unlike denominators", notes: "Use a cooking context." },
    check: (data) => {
      const draftData = data as { problems: { prompt: string; answer: string }[] };
      expect(draftData.problems).toHaveLength(4);
      expect(draftData.problems[0].prompt).toContain("baker");
    },
  },
  {
    feature: "discussion_questions",
    path: "/api/teacher/ai/discussion-questions",
    post: discussionQuestions,
    body: { classId: "cls_g5math", topic: "adding fractions with unlike denominators", notes: "" },
    check: (data) => {
      const draftData = data as { questions: { question: string }[] };
      expect(draftData.questions).toHaveLength(4);
    },
  },
];

describe.each(TOPIC_ROUTES)("$feature", ({ feature, path, post, body, check }) => {
  const call = (requestBody: Record<string, unknown>, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
    post(apiRequest(path, { method: "POST", body: requestBody, user: user ?? undefined }));

  it("is for the teacher of the class only", async () => {
    expect((await call(body, null)).status).toBe(401);
    expect((await call(body, ACCOUNTS.student)).status).toBe(403);
    expect((await call(body, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(body, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's class: reported as missing, so nothing about it leaks.
    expect((await call(body, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(body)).status).toBe(200);
  });

  it("drafts from the class's subject and grade, and records the action", async () => {
    const response = await call(body);
    expect(response.status).toBe(200);
    const json = await readJson<{ data: unknown; provider: string; model: string; fallback: boolean }>(response);
    check(json.data);
    expect(json.provider).toBe("demo");
    expect(json.fallback).toBe(false);

    const audit = getDb()
      .prepare("SELECT actor_id, actor_role, feature, provider, status FROM ai_audit_log WHERE feature = ?")
      .all(feature) as unknown as { actor_id: string; actor_role: string; feature: string; provider: string; status: string }[];
    expect(audit).toEqual([
      { actor_id: ACCOUNTS.teacher.id, actor_role: "teacher", feature, provider: "demo", status: "ok" },
    ]);
  });

  it("sends only the topic, the subject, the grade and the notes, and no student's name", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    try {
      const response = await call(body);
      const payload = spy.mock.calls.at(-1)?.[1] as Record<string, unknown>;
      expect(payload).toEqual({
        topic: body.topic,
        subject: "Math",
        gradeLevel: 5,
        notes: body.notes,
      });
      expect(JSON.stringify(payload)).not.toContain(STUDENT_FULL_NAME);
      const json = await readJson<{ data: unknown }>(response);
      expect(JSON.stringify(json.data)).not.toContain(STUDENT_FULL_NAME);
    } finally {
      spy.mockRestore();
    }
  });

  it("needs a class and a topic", async () => {
    expect((await call({ topic: "fractions" })).status).toBe(400);
    expect((await call({ classId: "cls_g5math" })).status).toBe(400);
    expect((await call({ classId: "cls_g5math", topic: "ab" })).status).toBe(400);
  });

  it("saves nothing", async () => {
    const before = getDb().prepare("SELECT COUNT(*) AS n FROM assignments").get() as { n: number };
    await call(body);
    const after = getDb().prepare("SELECT COUNT(*) AS n FROM assignments").get() as { n: number };
    expect(after.n).toBe(before.n);
  });
});

describe("reading-level check", () => {
  const PASSAGE =
    "The plants in a pond make their own food from sunlight, and the animals in the pond depend on them for their energy. Before you start, you should utilize the ruler and determine the length of the leaf. It is approximately 4 cm long.";

  const call = (body: Record<string, unknown>, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
    readabilityCheck(
      apiRequest("/api/teacher/ai/readability-check", { method: "POST", body, user: user ?? undefined }),
    );

  it("is for the teacher of the class only", async () => {
    const body = { classId: "cls_g5math", text: PASSAGE };
    expect((await call(body, null)).status).toBe(401);
    expect((await call(body, ACCOUNTS.student)).status).toBe(403);
    expect((await call(body, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(body, ACCOUNTS.leader)).status).toBe(403);
    expect((await call(body, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(body)).status).toBe(200);
  });

  it("sends the text with the figures worked out by rule, and returns the figures beside the draft", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    try {
      const response = await call({ classId: "cls_g5math", text: PASSAGE });
      expect(response.status).toBe(200);
      const figures = readabilityFigures(PASSAGE);
      const payload = spy.mock.calls.at(-1)?.[1] as Record<string, unknown>;
      expect(payload).toEqual({ text: PASSAGE, subject: "Math", gradeLevel: 5, figures });
      expect(JSON.stringify(payload)).not.toContain(STUDENT_FULL_NAME);

      const json = await readJson<{
        data: { summary: string; hardSentences: { plainer: string }[]; jargon: { term: string }[]; teacherNote: string };
        figures: typeof figures;
      }>(response);
      expect(json.figures).toEqual(figures);
      expect(json.data.summary).toContain("3 sentences");
      expect(json.data.summary).toContain("not a placement");
      expect(json.data.hardSentences).toHaveLength(1);
      expect(json.data.jargon.map((entry) => entry.term)).toContain("utilize");
      expect(JSON.stringify(json.data)).not.toContain(STUDENT_FULL_NAME);
    } finally {
      spy.mockRestore();
    }
  });

  it("records the action", async () => {
    await call({ classId: "cls_g5math", text: PASSAGE });
    const audit = getDb()
      .prepare(
        "SELECT actor_id, actor_role, feature, provider, status FROM ai_audit_log WHERE feature = 'readability_check'",
      )
      .all() as unknown as { actor_id: string; actor_role: string; feature: string; provider: string; status: string }[];
    expect(audit).toEqual([
      {
        actor_id: ACCOUNTS.teacher.id,
        actor_role: "teacher",
        feature: "readability_check",
        provider: "demo",
        status: "ok",
      },
    ]);
  });

  it("needs a class and a text of at least 20 characters", async () => {
    expect((await call({ text: PASSAGE })).status).toBe(400);
    expect((await call({ classId: "cls_g5math" })).status).toBe(400);
    expect((await call({ classId: "cls_g5math", text: "Too short." })).status).toBe(400);
  });

  it("saves nothing", async () => {
    const before = getDb().prepare("SELECT COUNT(*) AS n FROM assignments").get() as { n: number };
    await call({ classId: "cls_g5math", text: PASSAGE });
    const after = getDb().prepare("SELECT COUNT(*) AS n FROM assignments").get() as { n: number };
    expect(after.n).toBe(before.n);
  });
});
