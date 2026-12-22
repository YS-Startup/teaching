import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as classAiUse } from "@/app/api/teacher/classes/[id]/ai-use/route";
import { POST as coverLesson } from "@/app/api/teacher/classes/[id]/cover-lesson/route";
import { POST as sendUpdate } from "@/app/api/teacher/classes/[id]/update/route";
import { POST as classUpdate } from "@/app/api/teacher/ai/class-update/route";
import { POST as spaceInstructions } from "@/app/api/teacher/ai/space-instructions/route";
import { POST as spaceProblems } from "@/app/api/teacher/ai/space-problems/route";
import { POST as teacherReply } from "@/app/api/tutor/sessions/[id]/teacher-reply/route";
import { POST as createSpaceRoute } from "@/app/api/teacher/spaces/route";
import { PATCH as updateSpaceRoute } from "@/app/api/teacher/spaces/[id]/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { demoProvider } from "@/lib/ai/providers/demo";
import { getDb } from "@/lib/db/connection";
import type { Role } from "@/lib/types";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";

useTestDb();

type Account = { id: string; role: Role };
type Handler = (request: Request, context?: { params: Promise<{ id: string }> }) => Promise<Response>;
type AiBody<T> = { data: T; provider: string; model: string; fallback: boolean };

const params = (id: string) => ({ params: Promise.resolve({ id }) });

/** POST to a route that takes no path parameter. */
const post = (handler: (request: Request) => Promise<Response>, url: string, body: unknown, user: Account | null = ACCOUNTS.teacher) =>
  handler(apiRequest(url, { method: "POST", body, user: user ?? undefined }));

/** POST to a route whose path parameter is an id. */
const postTo = (handler: Handler, url: string, id: string, body: unknown = {}, user: Account | null = ACCOUNTS.teacher) =>
  handler(apiRequest(url, { method: "POST", body, user: user ?? undefined }), params(id));

/** What a teacher sends with the space form. */
const STRICT = { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 3 };
/** The guardrails of the seeded fractions space. */
const SEED_GUARDRAILS = { noDirectAnswers: true, workedExampleAfterAttempt: true, maxHintLevel: 3 };

/** Names of students in the seeded classes. None may reach a provider or a draft. */
const STUDENT_NAMES = ["Maya Lin", "Ethan Wright", "Zara Ahmed", "Mateo Cruz", "Hannah Novak", "Kai Nakamura", "Leo Lin"];

function auditRows(feature: string) {
  return getDb()
    .prepare("SELECT actor_id, actor_role, feature, provider, status, flags_json FROM ai_audit_log WHERE feature = ? ORDER BY rowid")
    .all(feature) as unknown as { actor_id: string; actor_role: string; feature: string; provider: string; status: string; flags_json: string }[];
}

function count(table: string, where = "1 = 1"): number {
  return (getDb().prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`).get() as { n: number }).n;
}

/** Run an action while watching the provider, and return the payload it was handed for one tool. */
async function withPayload<T>(
  tool: string,
  action: () => Promise<T>,
): Promise<{ payload: Record<string, unknown>; result: unknown }> {
  const spy = vi.spyOn(demoProvider, "runTool");
  try {
    const result = await action();
    const call = spy.mock.calls.filter(([name]) => name === tool).at(-1);
    if (!call) throw new Error(`the provider was not asked for ${tool}`);
    return { payload: call[1], result };
  } finally {
    spy.mockRestore();
  }
}

function expectNoStudent(text: string): void {
  for (const name of STUDENT_NAMES) expect(text).not.toContain(name);
}

beforeEach(() => {
  resetAiRateLimit();
});

describe("study-partner problems", () => {
  const url = "/api/teacher/ai/space-problems";
  const body = {
    classId: "cls_g5math",
    title: "Fractions: adding with unlike denominators",
    topic: "adding fractions with unlike denominators",
    guardrails: STRICT,
    instructions: "Ask for a common denominator first.",
  };

  it("is for the teacher of the class only", async () => {
    expect((await post(spaceProblems, url, body, null)).status).toBe(401);
    for (const account of [ACCOUNTS.student, ACCOUNTS.parent, ACCOUNTS.leader]) {
      expect((await post(spaceProblems, url, body, account)).status).toBe(403);
    }
    // Another teacher's class: reported as missing, so nothing about it leaks.
    expect((await post(spaceProblems, url, body, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await post(spaceProblems, url, body)).status).toBe(200);
  });

  it("drafts problems that a space could store, and records the action", async () => {
    const result = await readJson<AiBody<{ problems: { id: string; prompt: string; answer: string; hints: string[] }[]; teacherNote: string }>>(
      await post(spaceProblems, url, body),
    );
    expect(result.provider).toBe("demo");
    expect(result.fallback).toBe(false);
    expect(result.data.problems).toHaveLength(3);
    for (const problem of result.data.problems) {
      expect(problem.prompt.length).toBeGreaterThan(0);
      expect(problem.answer.length).toBeGreaterThan(0);
      expect(problem.hints.length).toBeGreaterThan(0);
    }
    expect(auditRows("space_problems")).toEqual([
      { actor_id: ACCOUNTS.teacher.id, actor_role: "teacher", feature: "space_problems", provider: "demo", status: "ok", flags_json: "[]" },
    ]);
  });

  it("sends the space and the class, and nothing about a student", async () => {
    const { payload, result } = await withPayload("space_problems", () => post(spaceProblems, url, body));
    expect(payload).toEqual({
      title: "Fractions: adding with unlike denominators",
      topic: "adding fractions with unlike denominators",
      subject: "Math",
      gradeLevel: 5,
      guardrails: STRICT,
      instructions: "Ask for a common denominator first.",
    });
    expectNoStudent(JSON.stringify(payload) + JSON.stringify(result));
  });

  it("needs a class, a topic and a usable guardrail", async () => {
    const withPatch = (patch: Record<string, unknown>) => post(spaceProblems, url, { ...body, ...patch });
    expect((await withPatch({ classId: "" })).status).toBe(400);
    expect((await withPatch({ topic: "ab" })).status).toBe(400);
    expect((await withPatch({ guardrails: { ...STRICT, maxHintLevel: 4 } })).status).toBe(400);
  });

  it("saves nothing", async () => {
    const before = getDb().prepare("SELECT problems_json FROM tutor_spaces WHERE id = 'spc_fractions'").get() as { problems_json: string };
    await post(spaceProblems, url, body);
    const after = getDb().prepare("SELECT problems_json FROM tutor_spaces WHERE id = 'spc_fractions'").get() as { problems_json: string };
    expect(after.problems_json).toBe(before.problems_json);
    expect(count("tutor_spaces")).toBe(6);
  });
});

describe("coaching instructions", () => {
  const url = "/api/teacher/ai/space-instructions";
  const body = {
    classId: "cls_g5math",
    title: "Fractions: adding with unlike denominators",
    topic: "adding fractions with unlike denominators",
    guardrails: { ...STRICT, maxHintLevel: 2 },
    instructions: "Use the pizza example.",
  };

  it("is for the teacher of the class only", async () => {
    expect((await post(spaceInstructions, url, body, null)).status).toBe(401);
    for (const account of [ACCOUNTS.student, ACCOUNTS.parent, ACCOUNTS.leader]) {
      expect((await post(spaceInstructions, url, body, account)).status).toBe(403);
    }
    expect((await post(spaceInstructions, url, body, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await post(spaceInstructions, url, body)).status).toBe(200);
  });

  it("drafts instructions that stay inside the guardrails, and records the action", async () => {
    const result = await readJson<AiBody<{ instructions: string; rationale: string; teacherNote: string }>>(
      await post(spaceInstructions, url, body),
    );
    expect(result.data.instructions).toContain("Use the pizza example.");
    expect(result.data.instructions).toContain("Do not state the final answer");
    expect(result.data.instructions).toContain("no worked steps");
    expect(result.data.rationale).toContain("up to hint step 2");
    expect(result.provider).toBe("demo");
    expect(auditRows("space_instructions")).toEqual([
      { actor_id: ACCOUNTS.teacher.id, actor_role: "teacher", feature: "space_instructions", provider: "demo", status: "ok", flags_json: "[]" },
    ]);
  });

  it("sends the space and the class, and nothing about a student", async () => {
    const { payload } = await withPayload("space_instructions", () => post(spaceInstructions, url, body));
    expect(payload).toEqual({
      title: "Fractions: adding with unlike denominators",
      topic: "adding fractions with unlike denominators",
      subject: "Math",
      gradeLevel: 5,
      guardrails: { ...STRICT, maxHintLevel: 2 },
      instructions: "Use the pizza example.",
    });
    expectNoStudent(JSON.stringify(payload));
  });

  it("saves nothing", async () => {
    const before = getDb().prepare("SELECT instructions FROM tutor_spaces WHERE id = 'spc_fractions'").get() as { instructions: string };
    await post(spaceInstructions, url, body);
    const after = getDb().prepare("SELECT instructions FROM tutor_spaces WHERE id = 'spc_fractions'").get() as { instructions: string };
    expect(after.instructions).toBe(before.instructions);
  });
});

describe("cover lesson", () => {
  const url = "/api/teacher/classes/cls_g5math/cover-lesson";

  it("is for the teacher of the class only", async () => {
    expect((await postTo(coverLesson, url, "cls_g5math", {}, null)).status).toBe(401);
    for (const account of [ACCOUNTS.student, ACCOUNTS.parent, ACCOUNTS.leader]) {
      expect((await postTo(coverLesson, url, "cls_g5math", {}, account)).status).toBe(403);
    }
    expect((await postTo(coverLesson, url, "cls_g5math", {}, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await postTo(coverLesson, "/api/teacher/classes/cls_g7math/cover-lesson", "cls_g7math")).status).toBe(404);
    expect((await postTo(coverLesson, url, "cls_g5math")).status).toBe(200);
  });

  it("drafts a 45-minute lesson from the work due and the open spaces", async () => {
    const result = await readJson<AiBody<{ title: string; timeline: { minutes: number; title: string }[]; whatToCollect: string[] }>>(
      await postTo(coverLesson, url, "cls_g5math"),
    );
    expect(result.provider).toBe("demo");
    expect(result.data.title).toContain("Grade 5 Math");
    expect(result.data.timeline.reduce((sum, step) => sum + step.minutes, 0)).toBe(45);
    expect(result.data.timeline.some((step) => step.title.includes("Adding fractions with unlike denominators"))).toBe(true);
    expect(result.data.timeline.some((step) => step.title.includes("Fractions: adding with unlike denominators"))).toBe(true);
    expect(auditRows("cover_lesson")).toEqual([
      { actor_id: ACCOUNTS.teacher.id, actor_role: "teacher", feature: "cover_lesson", provider: "demo", status: "ok", flags_json: "[]" },
    ]);
  });

  it("sends the class, the work, the spaces and the roster size, and no student", async () => {
    const { payload, result: response } = await withPayload("cover_lesson", () => postTo(coverLesson, url, "cls_g5math"));
    const result = await readJson(response as Response);
    const sent = payload as {
      className: string;
      subject: string;
      gradeLevel: number;
      period: string;
      rosterSize: number;
      workDue: { title: string; dueDate: string; description: string }[];
      spaces: { title: string; guardrails: unknown; timeLimitMinutes: number }[];
    };
    expect(sent.className).toBe("Grade 5 Math");
    expect(sent.subject).toBe("Math");
    expect(sent.gradeLevel).toBe(5);
    expect(sent.period).toBe("1");
    expect(sent.rosterSize).toBe(6);
    expect(sent.workDue.map((item) => item.title)).toContain("Adding fractions with unlike denominators");
    expect(sent.workDue[0].description.length).toBeGreaterThan(0);
    // The open spaces only: the draft space is not open yet.
    expect(sent.spaces.map((space) => space.title)).toEqual(["Fractions: adding with unlike denominators"]);
    expect(sent.spaces[0].guardrails).toEqual(SEED_GUARDRAILS);
    expect(sent.spaces[0].timeLimitMinutes).toBe(20);

    const text = JSON.stringify(sent) + JSON.stringify(result);
    expectNoStudent(text);
    // No question, answer key or rubric: those are for the class.
    expect(text).not.toContain("correctIndex");
    expect(text).not.toContain("rubric");
  });

  it("saves nothing", async () => {
    const before = count("assignments") + count("tutor_spaces");
    await postTo(coverLesson, url, "cls_g5math");
    expect(count("assignments") + count("tutor_spaces")).toBe(before);
  });
});

describe("class study-partner use", () => {
  const url = "/api/teacher/classes/cls_g5math/ai-use";

  it("is for the teacher of the class only", async () => {
    expect((await postTo(classAiUse, url, "cls_g5math", {}, null)).status).toBe(401);
    for (const account of [ACCOUNTS.student, ACCOUNTS.parent, ACCOUNTS.leader]) {
      expect((await postTo(classAiUse, url, "cls_g5math", {}, account)).status).toBe(403);
    }
    expect((await postTo(classAiUse, url, "cls_g5math", {}, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await postTo(classAiUse, url, "cls_g5math")).status).toBe(200);
  });

  it("counts the last 30 days per space and returns the counts beside the draft", async () => {
    const result = await readJson<
      AiBody<{ overview: string; patterns: { pattern: string; detail: string }[]; suggestions: string[] }> & {
        usage: {
          title: string;
          topic: string;
          guardrails: unknown;
          sessions: number;
          minutes: number;
          students: number;
          messages: number;
          answerRequests: number;
          solutionsShown: number;
          helpRequests: number;
          highestHintStep: number;
        }[];
      }
    >(await postTo(classAiUse, url, "cls_g5math"));
    expect(result.usage).toHaveLength(2);
    expect(result.usage[0]).toEqual({
      title: "Fractions: adding with unlike denominators",
      topic: "adding fractions with unlike denominators",
      guardrails: SEED_GUARDRAILS,
      sessions: 4,
      minutes: 51,
      students: 4,
      messages: 14,
      answerRequests: 6,
      solutionsShown: 2,
      helpRequests: 1,
      highestHintStep: 2,
    });
    // The draft space has had no sessions.
    expect(result.usage[1].title).toBe("Multiplication review (not open yet)");
    expect(result.usage[1].sessions).toBe(0);
    expect(result.data.overview).toContain("51 minutes in 4 sessions");
    expect(result.data.patterns.length).toBeGreaterThan(0);
    expect(result.data.suggestions.length).toBeGreaterThan(0);
    expect(auditRows("class_ai_use")).toEqual([
      { actor_id: ACCOUNTS.teacher.id, actor_role: "teacher", feature: "class_ai_use", provider: "demo", status: "ok", flags_json: "[]" },
    ]);
  });

  it("sends counts and the space settings, and no student", async () => {
    const { payload, result: response } = await withPayload("class_ai_use", () => postTo(classAiUse, url, "cls_g5math"));
    const result = await readJson(response as Response);
    const sent = payload as { className: string; days: number; spaces: Record<string, unknown>[] };
    expect(sent.className).toBe("Grade 5 Math");
    expect(sent.days).toBe(30);
    expect(sent.spaces).toHaveLength(2);
    expect(Object.keys(sent.spaces[0]).sort()).toEqual([
      "answerRequests",
      "guardrails",
      "helpRequests",
      "highestHintStep",
      "messages",
      "minutes",
      "sessions",
      "solutionsShown",
      "students",
      "title",
      "topic",
    ]);
    expectNoStudent(JSON.stringify(sent) + JSON.stringify(result));
  });

  it("says so when the class has no space", async () => {
    const response = await postTo(classAiUse, "/api/teacher/classes/cls_g6math/ai-use", "cls_g6math", {}, ACCOUNTS.otherTeacher);
    expect(response.status).toBe(400);
    expect(auditRows("class_ai_use")).toHaveLength(0);
  });
});

describe("teacher message into a session", () => {
  const url = "/api/tutor/sessions/ses_ethan_live/teacher-reply";

  it("is for the teacher of the session's class only", async () => {
    expect((await postTo(teacherReply, url, "ses_ethan_live", {}, null)).status).toBe(401);
    for (const account of [ACCOUNTS.student, ACCOUNTS.parent, ACCOUNTS.leader]) {
      expect((await postTo(teacherReply, url, "ses_ethan_live", {}, account)).status).toBe(403);
    }
    // Another teacher's session is reported as missing, so nothing about it leaks.
    expect((await postTo(teacherReply, url, "ses_ethan_live", {}, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await postTo(teacherReply, "/api/tutor/sessions/ses_leo_1/teacher-reply", "ses_leo_1")).status).toBe(404);
    expect((await postTo(teacherReply, url, "ses_ethan_live")).status).toBe(200);
  });

  it("drafts a question from the last turns, and sends nothing into the session", async () => {
    const messagesBefore = count("tutor_messages", "session_id = 'ses_ethan_live'");
    const { payload, result } = await withPayload("teacher_reply", () => postTo(teacherReply, url, "ses_ethan_live"));
    const body = await readJson<AiBody<{ message: string; why: string }> & { replaced: boolean }>(result as Response);
    expect(body.data.message.endsWith("?")).toBe(true);
    expect(body.replaced).toBe(false);
    expect(body.provider).toBe("demo");

    const sent = payload as { topic: string; hintStep: number; guardrails: unknown; turns: { role: string; text: string }[] };
    expect(sent.topic).toBe("adding fractions with unlike denominators");
    expect(sent.hintStep).toBe(1);
    expect(sent.guardrails).toEqual(SEED_GUARDRAILS);
    // The six turns of the conversation, as stored; the fixed system notice is left out.
    expect(sent.turns).toHaveLength(6);
    expect(sent.turns.at(-1)?.text).toContain("Can my teacher help?");
    expectNoStudent(JSON.stringify(sent) + JSON.stringify(body));

    expect(count("tutor_messages", "session_id = 'ses_ethan_live'")).toBe(messagesBefore);
    expect(auditRows("teacher_reply")).toEqual([
      { actor_id: ACCOUNTS.teacher.id, actor_role: "teacher", feature: "teacher_reply", provider: "demo", status: "ok", flags_json: "[]" },
    ]);
  });

  it("replaces a draft that states the answer with a question", async () => {
    vi.spyOn(demoProvider, "runTool").mockResolvedValueOnce({
      data: { message: "The final answer is 11/12. Write that down.", why: "It moves the student on." },
      model: "stand-in",
    });
    const body = await readJson<AiBody<{ message: string; why: string }> & { replaced: boolean }>(
      await postTo(teacherReply, url, "ses_ethan_live"),
    );
    expect(body.replaced).toBe(true);
    expect(body.data.message).not.toContain("11/12");
    expect(body.data.message.endsWith("?")).toBe(true);
    expect(body.data.why).toContain("replaced with a question");
    expect(JSON.parse(auditRows("teacher_reply")[0].flags_json)).toEqual(["answer_withheld"]);
    vi.restoreAllMocks();
  });

  it("replaces a draft that states an answer the conversation does not name", async () => {
    // No keyword of the problem in the last turns, and no phrase such as "the answer is": only the
    // number itself gives it away, so the draft is checked against every problem in the space.
    vi.spyOn(demoProvider, "runTool").mockResolvedValueOnce({
      data: { message: "Add 8/12 and 3/12: you get 11/12.", why: "It moves the student on." },
      model: "stand-in",
    });
    const body = await readJson<AiBody<{ message: string; why: string }> & { replaced: boolean }>(
      await postTo(teacherReply, url, "ses_ethan_live"),
    );
    expect(body.replaced).toBe(true);
    expect(body.data.message).not.toContain("11/12");
    expect(body.data.message.endsWith("?")).toBe(true);
    vi.restoreAllMocks();
  });

  it("cannot draft for a session that has ended", async () => {
    expect((await postTo(teacherReply, "/api/tutor/sessions/ses_maya_1/teacher-reply", "ses_maya_1")).status).toBe(404);
  });
});

describe("class update", () => {
  const url = "/api/teacher/ai/class-update";
  const sendUrl = "/api/teacher/classes/cls_g5math/update";
  const draftBody = { classId: "cls_g5math", notes: "Bring a pencil case on Monday." };
  const sendBody = {
    subject: "Grade 5 Math: what we are learning and what is due",
    body: {
      en: "Hello families, we are working on fractions.",
      es: "Estimadas familias, estamos trabajando con fracciones.",
      zh: "各位家长，我们正在学习分数。",
    },
  };

  it("drafts for the teacher of the class only", async () => {
    expect((await post(classUpdate, url, draftBody, null)).status).toBe(401);
    for (const account of [ACCOUNTS.student, ACCOUNTS.parent, ACCOUNTS.leader]) {
      expect((await post(classUpdate, url, draftBody, account)).status).toBe(403);
    }
    expect((await post(classUpdate, url, draftBody, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await post(classUpdate, url, draftBody)).status).toBe(200);
  });

  it("drafts the same update in three languages from the work set and due", async () => {
    const { payload, result } = await withPayload("class_update", () => post(classUpdate, url, draftBody));
    const body = await readJson<AiBody<{ subject: string; body: { en: string; es: string; zh: string }; teacherNote: string }>>(result as Response);
    expect(body.data.subject).toContain("Grade 5 Math");
    expect(body.data.body.en).toContain("Hello families,");
    expect(body.data.body.es).toContain("Estimadas familias:");
    expect(body.data.body.zh).toContain("各位家长：");
    expect(body.data.body.en).toContain("Due soon: Adding fractions with unlike denominators");
    for (const locale of ["en", "es", "zh"] as const) {
      expect(body.data.body[locale]).toContain("Bring a pencil case on Monday.");
    }

    const sent = payload as { className: string; subject: string; gradeLevel: number; workDue: { title: string }[]; spaceTopics: string[]; notes: string };
    expect(sent.className).toBe("Grade 5 Math");
    expect(sent.subject).toBe("Math");
    expect(sent.gradeLevel).toBe(5);
    expect(sent.workDue.map((item) => item.title)).toEqual([
      "Adding fractions with unlike denominators",
      "Fraction word problems",
    ]);
    expect(sent.spaceTopics).toEqual(["adding fractions with unlike denominators"]);
    expect(sent.notes).toBe("Bring a pencil case on Monday.");
    expectNoStudent(JSON.stringify(sent) + JSON.stringify(body));
    expect(auditRows("class_update")).toEqual([
      { actor_id: ACCOUNTS.teacher.id, actor_role: "teacher", feature: "class_update", provider: "demo", status: "ok", flags_json: "[]" },
    ]);
  });

  it("sends nothing when it only drafts", async () => {
    const before = count("messages");
    await post(classUpdate, url, draftBody);
    expect(count("messages")).toBe(before);
  });

  it("sends for the teacher of the class only", async () => {
    expect((await postTo(sendUpdate, sendUrl, "cls_g5math", sendBody, null)).status).toBe(401);
    for (const account of [ACCOUNTS.student, ACCOUNTS.parent, ACCOUNTS.leader]) {
      expect((await postTo(sendUpdate, sendUrl, "cls_g5math", sendBody, account)).status).toBe(403);
    }
    expect((await postTo(sendUpdate, sendUrl, "cls_g5math", sendBody, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await postTo(sendUpdate, "/api/teacher/classes/cls_g7math/update", "cls_g7math", sendBody)).status).toBe(404);
  });

  it("needs a subject and all three languages", async () => {
    const before = count("messages");
    const withPatch = (patch: Record<string, unknown>) => postTo(sendUpdate, sendUrl, "cls_g5math", { ...sendBody, ...patch });
    expect((await withPatch({ subject: "  " })).status).toBe(400);
    expect((await withPatch({ body: { en: "a", es: "b" } })).status).toBe(400);
    expect((await withPatch({ body: { en: "a", es: "b", zh: "  " } })).status).toBe(400);
    expect(count("messages")).toBe(before);
  });

  it("posts one message to the primary guardian of each student, in that guardian's language", async () => {
    // A second guardian whose language is Spanish, so the routing can be seen.
    getDb()
      .prepare("INSERT INTO guardian_links (parent_id, student_id, relationship, is_primary) VALUES ('par_rosa', 'stu_ethan', 'Parent', 1)")
      .run();
    const response = await postTo(sendUpdate, sendUrl, "cls_g5math", sendBody);
    expect(response.status).toBe(200);
    // Six students, three of them with a guardian on file: the count must not look like the whole class.
    expect(await readJson(response)).toEqual({ sent: 3, students: 6 });

    const rows = getDb()
      .prepare(
        `SELECT recipient_id, student_id, subject, body, translated_body, source_locale, target_locale, ai_assisted
         FROM messages WHERE sender_id = ? AND subject = ? ORDER BY recipient_id`,
      )
      .all(ACCOUNTS.teacher.id, sendBody.subject) as unknown as {
      recipient_id: string;
      student_id: string;
      subject: string;
      body: string;
      translated_body: string | null;
      source_locale: string;
      target_locale: string | null;
      ai_assisted: number;
    }[];
    expect(rows).toEqual([
      {
        recipient_id: "par_amina",
        student_id: "stu_zara",
        subject: sendBody.subject,
        body: sendBody.body.en,
        translated_body: null,
        source_locale: "en",
        target_locale: null,
        ai_assisted: 1,
      },
      {
        recipient_id: "par_jordan",
        student_id: "stu_maya",
        subject: sendBody.subject,
        body: sendBody.body.en,
        translated_body: null,
        source_locale: "en",
        target_locale: null,
        ai_assisted: 1,
      },
      {
        recipient_id: "par_rosa",
        student_id: "stu_ethan",
        subject: sendBody.subject,
        body: sendBody.body.en,
        translated_body: sendBody.body.es,
        source_locale: "en",
        target_locale: "es",
        ai_assisted: 1,
      },
    ]);
    expect(auditRows("class_update").at(-1)).toMatchObject({ actor_id: ACCOUNTS.teacher.id, status: "sent", provider: "none" });
  });

  it("sends the Chinese version to a guardian whose language is Chinese", async () => {
    const response = await postTo(sendUpdate, "/api/teacher/classes/cls_g6math/update", "cls_g6math", sendBody, ACCOUNTS.otherTeacher);
    // Ruby Chen's guardian reads Chinese and Ibrahim Diallo's reads English.
    expect(await readJson(response)).toEqual({ sent: 2, students: 6 });
    const row = getDb()
      .prepare("SELECT recipient_id, body, translated_body, target_locale, ai_assisted FROM messages WHERE recipient_id = 'par_wei' AND subject = ?")
      .get(sendBody.subject) as { recipient_id: string; body: string; translated_body: string; target_locale: string; ai_assisted: number };
    expect(row).toEqual({
      recipient_id: "par_wei",
      body: sendBody.body.en,
      translated_body: sendBody.body.zh,
      target_locale: "zh",
      ai_assisted: 1,
    });
  });
});

describe("saving a space with reference problems", () => {
  const problems = [
    { id: "p1", prompt: "What is 1/2 + 1/4?", keywords: ["1/2"], hints: ["Rewrite 1/2 as fourths."], steps: ["Change 1/2 to 2/4."], answer: "3/4" },
    { id: "p2", prompt: "What is 1/3 + 1/6?", keywords: [], hints: [], steps: [], answer: "1/2" },
  ];
  const base = { classId: "cls_g5math", title: "Fractions", topic: "adding fractions", guardrails: STRICT, timeLimitMinutes: 20 };
  const create = (body: unknown, user: Account | null = ACCOUNTS.teacher) =>
    createSpaceRoute(apiRequest("/api/teacher/spaces", { method: "POST", body, user: user ?? undefined }));
  const update = (id: string, body: unknown, user: Account | null = ACCOUNTS.teacher) =>
    updateSpaceRoute(apiRequest(`/api/teacher/spaces/${id}`, { method: "PATCH", body, user: user ?? undefined }), params(id));
  const problemCount = (id: string) =>
    (getDb().prepare("SELECT problems_json FROM tutor_spaces WHERE id = ?").get(id) as { problems_json: string }).problems_json;

  it("stores the problems the form sends, and keeps them for the teacher's own class only", async () => {
    expect((await create({ ...base, problems }, ACCOUNTS.otherTeacher)).status).toBe(403);
    const created = await readJson<{ space: { id: string; problemCount: number; problems: { id: string; answer: string }[] } }>(
      await create({ ...base, problems }),
    );
    expect(created.space.problemCount).toBe(2);
    expect(created.space.problems.map((problem) => problem.answer)).toEqual(["3/4", "1/2"]);

    // An update that says nothing about problems leaves them alone.
    expect((await update(created.space.id, { title: "Fractions II" })).status).toBe(200);
    expect(JSON.parse(problemCount(created.space.id))).toHaveLength(2);
    // An update with problems replaces them.
    expect((await update(created.space.id, { problems: [problems[1]] })).status).toBe(200);
    expect(JSON.parse(problemCount(created.space.id))).toHaveLength(1);

    // Another teacher's space cannot be changed.
    expect((await update("spc_fractions", { problems }, ACCOUNTS.otherTeacher)).status).toBe(403);
  });

  it("refuses a problem without an answer, and a list that is too long", async () => {
    const created = await readJson<{ space: { id: string } }>(await create(base));
    expect((await update(created.space.id, { problems: [{ prompt: "No answer" }] })).status).toBe(400);
    expect((await update(created.space.id, { problems: [{ ...problems[0], keywords: Array(21).fill("x") }] })).status).toBe(400);
    expect((await update(created.space.id, { problems: [{ ...problems[0], hints: Array(11).fill("x") }] })).status).toBe(400);
    expect((await update(created.space.id, { problems: Array(21).fill(problems[0]) })).status).toBe(400);
    expect(JSON.parse(problemCount(created.space.id))).toEqual([]);
  });

  it("gives every problem its own id, whatever ids were sent", async () => {
    const created = await readJson<{ space: { id: string } }>(
      await create({ ...base, problems: [{ ...problems[0], id: "same" }, { ...problems[1], id: "same" }] }),
    );
    const stored = JSON.parse(problemCount(created.space.id)) as { id: string }[];
    expect(stored.map((problem) => problem.id)).toEqual(["p1", "p2"]);
  });
});
