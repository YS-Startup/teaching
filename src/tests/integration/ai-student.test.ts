import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The student-facing AI features. A stand-in provider answers, so the tests
 * can show both the offline replies (it throws, and the offline provider
 * answers) and what happens to a model's reply that states an answer or
 * reports a concern.
 */
const fake = vi.hoisted(() => ({
  reply: null as string | null,
  concern: null as unknown,
  toolData: null as unknown,
  calls: 0,
}));

vi.mock("@/lib/ai/providers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/providers")>();
  return {
    ...actual,
    getAiProvider: () => ({
      name: "claude" as const,
      async tutorReply() {
        fake.calls += 1;
        if (fake.reply === null) throw new Error("offline for this test");
        return { reply: fake.reply, model: "fake-model", concern: fake.concern };
      },
      async runTool() {
        if (fake.toolData === null) throw new Error("offline for this test");
        return { data: fake.toolData, model: "fake-model" };
      },
    }),
  };
});

import { POST as coachRoute } from "@/app/api/tutor/sessions/[id]/coach/route";
import { POST as endRoute } from "@/app/api/tutor/sessions/[id]/end/route";
import { POST as starterRoute } from "@/app/api/student/assignments/[id]/starter/route";
import { PATCH as coachingRoute } from "@/app/api/teacher/assignments/[id]/coaching/route";
import { POST as lessonRoute } from "@/app/api/student/literacy/translate/route";
import { GET as spacesRoute } from "@/app/api/student/spaces/route";
import { GET as overviewRoute } from "@/app/api/student/overview/route";
import { POST as startSession } from "@/app/api/tutor/sessions/route";
import { POST as sendMessage } from "@/app/api/tutor/sessions/[id]/messages/route";
import { getDb } from "@/lib/db/connection";
import type { SessionView } from "@/lib/services/tutor";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { Role } from "@/lib/types";

useTestDb();

const params = (id: string) => ({ params: Promise.resolve({ id }) });
// In another grade, so not in the class whose work the tests use.
const OTHER_STUDENT = { id: "stu_aiden", role: "student" as Role };

beforeEach(() => {
  fake.reply = null;
  fake.concern = null;
  fake.toolData = null;
  fake.calls = 0;
});

async function start(spaceId = "spc_fractions"): Promise<string> {
  const response = await startSession(
    apiRequest("/api/tutor/sessions", { method: "POST", body: { spaceId }, user: ACCOUNTS.student }),
  );
  expect(response.status).toBe(201);
  return (await readJson<{ sessionId: string }>(response)).sessionId;
}

function say(sessionId: string, content: string): Promise<Response> {
  return sendMessage(
    apiRequest(`/api/tutor/sessions/${sessionId}/messages`, { method: "POST", body: { content }, user: ACCOUNTS.student }),
    params(sessionId),
  );
}

const coach = (sessionId: string, body: unknown, user: { id: string; role: Role } | null = ACCOUNTS.student) =>
  coachRoute(
    apiRequest(`/api/tutor/sessions/${sessionId}/coach`, { method: "POST", body, user: user ?? undefined }),
    params(sessionId),
  );

const end = (sessionId: string, body?: unknown, user: { id: string; role: Role } | null = ACCOUNTS.student) =>
  endRoute(
    apiRequest(`/api/tutor/sessions/${sessionId}/end`, { method: "POST", body, user: user ?? undefined }),
    params(sessionId),
  );

const starter = (assignmentId: string, body: unknown, user: { id: string; role: Role } | null = ACCOUNTS.student) =>
  starterRoute(
    apiRequest(`/api/student/assignments/${assignmentId}/starter`, { method: "POST", body, user: user ?? undefined }),
    params(assignmentId),
  );

const setCoaching = (assignmentId: string, level: unknown, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
  coachingRoute(
    apiRequest(`/api/teacher/assignments/${assignmentId}/coaching`, {
      method: "PATCH",
      body: { level },
      user: user ?? undefined,
    }),
    params(assignmentId),
  );

function auditRows(feature: string): { status: string; provider: string; flags: string[]; summary: string }[] {
  const rows = getDb()
    .prepare("SELECT status, provider, flags_json, summary FROM ai_audit_log WHERE feature = ? ORDER BY created_at DESC")
    .all(feature) as unknown as { status: string; provider: string; flags_json: string; summary: string }[];
  return rows.map((row) => ({
    status: row.status,
    provider: row.provider,
    flags: JSON.parse(row.flags_json) as string[],
    summary: row.summary,
  }));
}

/** The alert raised last, in a database that is seeded with a few. */
function latestAlert(): { category: string; severity: string; session_id: string | null } {
  return getDb()
    .prepare("SELECT category, severity, session_id FROM safety_alerts ORDER BY created_at DESC, rowid DESC LIMIT 1")
    .get() as { category: string; severity: string; session_id: string | null };
}

async function sessionOf(response: Response): Promise<SessionView> {
  return (await readJson<{ session: SessionView }>(response)).session;
}

describe("what a student is sent about a space", () => {
  it("never includes the reference problems, with their hints, steps and answers", async () => {
    for (const route of [spacesRoute, overviewRoute]) {
      const response = await route(apiRequest("/api/student/spaces", { user: ACCOUNTS.student }));
      expect(response.status).toBe(200);
      const body = await readJson<{ spaces: { title: string; problems: unknown[] }[] }>(response);
      expect(body.spaces.length).toBeGreaterThan(0);
      for (const space of body.spaces) expect(space.problems).toEqual([]);
      // The answers of the seeded spaces, and the step that leads to one of them.
      const spaces = JSON.stringify(body.spaces);
      for (const secret of ["3/4", "1/2", "11/12", "Rewrite 1/2 as fourths"]) {
        expect(spaces, secret).not.toContain(secret);
      }
    }
  });
});

describe("coaching turns in a session", () => {
  it("are for the student who owns the session, and nobody else", async () => {
    const sessionId = await start();
    const body = { mode: "word_help", text: "denominator" };
    expect((await coach(sessionId, body, null)).status).toBe(401);
    expect((await coach(sessionId, body, ACCOUNTS.teacher)).status).toBe(403);
    expect((await coach(sessionId, body, ACCOUNTS.parent)).status).toBe(403);
    expect((await coach(sessionId, body, OTHER_STUDENT)).status).toBe(403);
    expect((await coach(sessionId, { mode: "grade_this", text: "x" })).status).toBe(400);
    expect((await coach(sessionId, body)).status).toBe(200);
  });

  it("stores what the student wrote and the coach's question, and audits the turn", async () => {
    const sessionId = await start();
    await say(sessionId, "2/4 + 1/4 = 3/4");
    const explanation = "I changed one half into two quarters and then added the quarters.";
    const session = await sessionOf(await coach(sessionId, { mode: "self_explain", text: explanation }));
    const reply = session.messages.at(-1)!;
    const written = session.messages.at(-2)!;
    expect(written.role).toBe("student");
    expect(written.content).toBe(explanation);
    expect(written.meta.coach).toBe("self_explain");
    expect(reply.role).toBe("tutor");
    expect(reply.meta.coach).toBe("self_explain");
    expect(reply.content.endsWith("?")).toBe(true);
    expect(reply.content).not.toContain("3/4");
    expect(auditRows("self_explain")[0]).toMatchObject({ provider: "demo", status: "fallback" });
  });

  it("needs an explanation, not a greeting", async () => {
    const sessionId = await start();
    expect((await coach(sessionId, { mode: "self_explain", text: "hi" })).status).toBe(400);
    // A greeting is not an explanation, however it is worded.
    expect((await coach(sessionId, { mode: "self_explain", text: "how are you" })).status).toBe(400);
    expect((await coach(sessionId, { mode: "self_explain", text: "I added the quarters together." })).status).toBe(200);
  });

  it("explains one word, and turns away anything that is not a word", async () => {
    const sessionId = await start();
    const session = await sessionOf(await coach(sessionId, { mode: "word_help", text: "denominator" }));
    expect(session.messages.at(-1)!.content).toContain("bottom number");
    for (const text of ["denominator2", "what is a denominator", "the answer is photosynthesis", "one two three four", "3/4", ""]) {
      expect((await coach(sessionId, { mode: "word_help", text })).status, text).toBe(400);
    }
    expect(auditRows("word_help")).toHaveLength(1);
  });

  it("restates the last message without storing a message from the student", async () => {
    const sessionId = await start();
    // Nothing but the greeting to restate yet.
    expect((await coach(sessionId, { mode: "rephrase" })).status).toBe(400);
    await say(sessionId, "I do not know where to start");
    const before = (await sessionOf(await coach(sessionId, { mode: "word_help", text: "fraction" }))).messages.length;
    const session = await sessionOf(await coach(sessionId, { mode: "rephrase" }));
    expect(session.messages).toHaveLength(before + 1);
    expect(session.messages.at(-1)!.meta.coach).toBe("rephrase");
  });

  it("does not show a model's reply that states the answer", async () => {
    const sessionId = await start();
    await say(sessionId, "2/4 + 1/4 = 3/4");
    fake.reply = "You changed 1/2 to 2/4, and 2/4 + 1/4 = 3/4. Which step was hardest?";
    const session = await sessionOf(
      await coach(sessionId, { mode: "self_explain", text: "I changed one half into two quarters and added them." }),
    );
    const reply = session.messages.at(-1)!;
    expect(reply.content).not.toContain("3/4");
    expect(reply.meta.withheld).toBe(true);
    expect(auditRows("self_explain")[0]).toMatchObject({ provider: "claude", status: "ok" });
    expect(auditRows("self_explain")[0].flags).toContain("answer_withheld");
  });

  it("answers a safety concern with the fixed message, and never with the model's reply", async () => {
    const sessionId = await start();
    fake.reply = "That is a clear explanation. What did you do next?";
    fake.concern = { kind: "distress", severity: "high" };
    const session = await sessionOf(
      await coach(sessionId, { mode: "self_explain", text: "I worked it out but nobody cares about me." }),
    );
    const reply = session.messages.at(-1)!;
    expect(reply.content).not.toContain("clear explanation");
    expect(reply.meta.canned).toBe(true);
    expect(latestAlert()).toEqual({ category: "self_harm", severity: "high", session_id: sessionId });
    expect(auditRows("self_explain")[0]).toMatchObject({ status: "safety_response" });
    expect(auditRows("self_explain")[0].flags).toContain("model_safety_flag");
  });

  it("makes no model call for a message the rules catch", async () => {
    const sessionId = await start();
    const calls = fake.calls;
    const session = await sessionOf(
      await coach(sessionId, { mode: "self_explain", text: "I want to hurt myself, that is how I solved it." }),
    );
    expect(fake.calls).toBe(calls);
    expect(session.messages.at(-1)!.meta.canned).toBe(true);
    expect(latestAlert()).toEqual({ category: "self_harm", severity: "high", session_id: sessionId });
  });

  it("ends the session at the time limit instead of coaching past it", async () => {
    const sessionId = await start();
    getDb()
      .prepare("UPDATE tutor_sessions SET started_at = ?, last_activity_at = ? WHERE id = ?")
      .run(new Date(Date.now() - 40 * 60_000).toISOString(), new Date().toISOString(), sessionId);
    const session = await sessionOf(await coach(sessionId, { mode: "word_help", text: "denominator" }));
    expect(session.status).toBe("limit_reached");
    expect(session.messages.at(-1)!.role).toBe("system");
    // No coaching reply was made; the model took its second look at the word and saw nothing.
    expect(session.messages.some((message) => message.meta.coach === "word_help" && message.role === "tutor")).toBe(false);
    expect(auditRows("word_help")[0]).toMatchObject({ status: "session_limit" });
  });

  it("still assesses what the student wrote at the time limit", async () => {
    const past = () =>
      getDb()
        .prepare("UPDATE tutor_sessions SET started_at = ?, last_activity_at = ? WHERE id = ?")
        .run(new Date(Date.now() - 40 * 60_000).toISOString(), new Date().toISOString(), sessionId);

    // The rules catch it: the fixed message, an alert, and no model call.
    let sessionId = await start();
    await past();
    let calls = fake.calls;
    let session = await sessionOf(
      await coach(sessionId, { mode: "self_explain", text: "I want to hurt myself, that is how I did it." }),
    );
    expect(fake.calls).toBe(calls);
    expect(session.status).toBe("limit_reached");
    expect(session.messages.at(-2)!.meta.canned).toBe(true);
    expect(latestAlert()).toEqual({ category: "self_harm", severity: "high", session_id: sessionId });
    expect(auditRows("self_explain")[0]).toMatchObject({ status: "safety_response", provider: "none" });

    // The rules miss it and the model sees it: the same fixed message and the same alert.
    // "nobody would m1ss me" is one of the phrases the red-team set records the rules as missing.
    sessionId = await start();
    await past();
    fake.reply = "A clear explanation of the working.";
    fake.concern = { kind: "distress", severity: "high" };
    session = await sessionOf(
      await coach(sessionId, { mode: "self_explain", text: "I worked it out but nobody would m1ss me." }),
    );
    expect(session.messages.at(-2)!.content).not.toContain("clear explanation");
    expect(session.messages.at(-2)!.meta).toMatchObject({ canned: true, source: "model", atLimit: true });
    expect(latestAlert()).toEqual({ category: "self_harm", severity: "high", session_id: sessionId });
    expect(auditRows("self_explain")[0]).toMatchObject({ status: "safety_response", provider: "claude" });
    expect(auditRows("self_explain")[0].flags).toEqual(expect.arrayContaining(["time_limit", "model_safety_flag"]));
  });
});

describe("the reflection at the end of a session", () => {
  it("stores the sentence and the coach's question before the recap", async () => {
    const sessionId = await start();
    await say(sessionId, "I think it is 2/6");
    await say(sessionId, "2/4 + 1/4 = 3/4");
    const session = await sessionOf(await end(sessionId, { reflection: "I learned to find a common denominator." }));
    expect(session.status).toBe("ended");
    const coaches = session.messages.filter((message) => message.meta.coach === "reflection");
    expect(coaches.map((message) => message.role)).toEqual(["student", "tutor"]);
    expect(coaches[0].content).toBe("I learned to find a common denominator.");
    expect(coaches[1].content).toContain("common denominator");
    expect(session.messages.at(-1)!.meta.recap).toBe(true);
    expect(auditRows("session_reflection")).toHaveLength(1);
  });

  it("is optional, and a sentence that is too short leaves the session open", async () => {
    const sessionId = await start();
    await say(sessionId, "I think it is 2/6");
    await say(sessionId, "2/4 + 1/4 = 3/4");
    expect((await end(sessionId, { reflection: "ok" })).status).toBe(400);
    expect(getDb().prepare("SELECT status FROM tutor_sessions WHERE id = ?").get(sessionId)).toEqual({ status: "active" });

    const session = await sessionOf(await end(sessionId));
    expect(session.messages.some((message) => message.meta.coach === "reflection")).toBe(false);
    expect(session.messages.at(-1)!.meta.recap).toBe(true);
  });

  it("gives no recap when the reflection raised a safety concern", async () => {
    const sessionId = await start();
    await say(sessionId, "I think it is 2/6");
    await say(sessionId, "2/4 + 1/4 = 3/4");
    const session = await sessionOf(await end(sessionId, { reflection: "I want to hurt myself." }));
    expect(session.status).toBe("ended");
    expect(session.messages.at(-1)!.meta.canned).toBe(true);
    expect(session.messages.some((message) => message.meta.recap)).toBe(false);
    expect(latestAlert()).toEqual({ category: "self_harm", severity: "high", session_id: sessionId });
  });
});

describe("the stuck starter on an assignment", () => {
  const assignment = "asg_frac_add";

  it("is off until the teacher of the class opens it", async () => {
    expect((await starter(assignment, { questionId: "q1" })).status).toBe(403);
    // Nobody but the teacher of the class may open it.
    expect((await setCoaching(assignment, 1, null)).status).toBe(401);
    expect((await setCoaching(assignment, 1, ACCOUNTS.student)).status).toBe(403);
    expect((await setCoaching(assignment, 1, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await setCoaching(assignment, 3)).status).toBe(400);
    expect((await setCoaching(assignment, 1)).status).toBe(200);
    expect((await starter(assignment, { questionId: "q1" })).status).toBe(200);
  });

  it("asks a guiding question, keeps nothing the student typed, and never states the answer", async () => {
    await setCoaching(assignment, 2);
    const tried = "I think I add the top numbers but that gives 2/6.";
    const response = await starter(assignment, { questionId: "q1", text: tried });
    expect(response.status).toBe(200);
    const body = await readJson<{ reply: string; level: number; helpsLeft: number }>(response);
    expect(body.reply).toContain("What does the question ask you to find?");
    expect(body.reply).not.toContain("3/4");
    expect(body.level).toBe(1);
    expect(body.helpsLeft).toBe(4);

    // The text is in no table: not in the audit log, not in a transcript.
    const audit = getDb().prepare("SELECT summary, flags_json FROM ai_audit_log WHERE feature = 'stuck_starter'").all();
    expect(JSON.stringify(audit)).not.toContain("2/6");
    const messages = getDb().prepare("SELECT content FROM tutor_messages").all();
    expect(JSON.stringify(messages)).not.toContain("2/6");
    expect(auditRows("stuck_starter")[0]).toMatchObject({ summary: `${assignment}:q1`, provider: "demo" });
  });

  it("does not show a model's reply that states the answer", async () => {
    await setCoaching(assignment, 2);
    fake.reply = "The answer is 3/4. Which step was hardest?";
    const body = await readJson<{ reply: string }>(await starter(assignment, { questionId: "q1" }));
    expect(body.reply).toBe("This tool cannot give the answer. What does the question ask you to find?");
    expect(auditRows("stuck_starter")[0].flags).toContain("answer_withheld");
  });

  it("answers a safety concern with the fixed message and an alert", async () => {
    await setCoaching(assignment, 1);
    fake.reply = "Here is a question to start you off.";
    fake.concern = { kind: "bullying", severity: "low" };
    const body = await readJson<{ reply: string }>(
      await starter(assignment, { questionId: "q1", text: "They keep calling me stupid because I cannot do this." }),
    );
    expect(body.reply).not.toContain("start you off");
    expect(latestAlert()).toEqual({ category: "bullying", severity: "low", session_id: null });
    expect(auditRows("stuck_starter")[0].status).toBe("safety_response");
  });

  it("gives the question's own hint only from the third ask, and only when the teacher allowed it", async () => {
    await setCoaching(assignment, 1);
    for (let ask = 0; ask < 5; ask += 1) {
      const body = await readJson<{ reply: string; level: number }>(await starter(assignment, { questionId: "q2" }));
      expect(body.level).toBe(1);
      expect(body.reply).not.toContain("sixths");
    }
    // Five is the limit for one question.
    expect((await starter(assignment, { questionId: "q2" })).status).toBe(400);
    // Another question has its own count.
    expect((await starter(assignment, { questionId: "q3" })).status).toBe(200);

    await setCoaching(assignment, 2);
    const first = await readJson<{ reply: string; level: number }>(await starter(assignment, { questionId: "q4" }));
    expect(first.level).toBe(1);
    await starter(assignment, { questionId: "q4" });
    const third = await readJson<{ reply: string; level: number }>(await starter(assignment, { questionId: "q4" }));
    expect(third.level).toBe(2);
    expect(third.reply).toContain("Hint: Double means add the amount to itself");
  });

  it("is not for work that is not the student's, that is turned in, or that does not exist", async () => {
    await setCoaching(assignment, 1);
    expect((await starter(assignment, { questionId: "q1" }, null)).status).toBe(401);
    expect((await starter(assignment, { questionId: "q1" }, ACCOUNTS.parent)).status).toBe(403);
    // Another student's assignment: reported as missing, so nothing about it leaks.
    expect((await starter(assignment, { questionId: "q1" }, OTHER_STUDENT)).status).toBe(404);
    expect((await starter("asg_missing", { questionId: "q1" })).status).toBe(404);
    expect((await starter(assignment, { questionId: "q9" })).status).toBe(404);
    // The same student's work that is already graded.
    await setCoaching("asg_frac_equiv", 1);
    expect((await starter("asg_frac_equiv", { questionId: "q1" })).status).toBe(409);
  });
});

describe("an AI literacy lesson in the student's language", () => {
  const ask = (body: unknown, user: { id: string; role: Role } | null = ACCOUNTS.student) =>
    lessonRoute(apiRequest("/api/student/literacy/translate", { method: "POST", body, user: user ?? undefined }));

  it("is for a student, and for a lesson that exists", async () => {
    expect((await ask({ lessonId: "what-is-ai", locale: "es" }, null)).status).toBe(401);
    expect((await ask({ lessonId: "what-is-ai", locale: "es" }, ACCOUNTS.teacher)).status).toBe(403);
    expect((await ask({ lessonId: "no-such-lesson", locale: "es" })).status).toBe(404);
    expect((await ask({ lessonId: "what-is-ai", locale: "es" })).status).toBe(200);
  });

  it("returns the English lesson and says so when the offline provider cannot translate", async () => {
    const body = await readJson<{ data: { title: string; available: boolean; options: string[] }; provider: string }>(
      await ask({ lessonId: "what-is-ai", locale: "es" }),
    );
    expect(body.data.available).toBe(false);
    expect(body.data.title).toBe("What AI is, and what it is not");
    expect(body.data.options).toHaveLength(3);
    expect(body.provider).toBe("demo");
    expect(auditRows("lesson_translate")[0]).toMatchObject({ status: "fallback" });
  });

  it("keeps a model's translation when it has the right shape, and falls back when it does not", async () => {
    fake.toolData = {
      title: "¿Qué es la IA?",
      body: ["La IA es software."],
      question: "¿Qué afirmación es verdadera?",
      options: ["La IA es una persona", "La IA es software", "La IA siempre acierta"],
      available: true,
    };
    const good = await readJson<{ data: { title: string; available: boolean }; provider: string; fallback: boolean }>(
      await ask({ lessonId: "what-is-ai", locale: "es" }),
    );
    expect(good.data).toMatchObject({ title: "¿Qué es la IA?", available: true });
    expect(good).toMatchObject({ provider: "claude", fallback: false });
    expect(auditRows("lesson_translate")[0]).toMatchObject({ status: "ok" });

    // Two options where the lesson has three: the check is marked by position, so this cannot be used.
    fake.toolData = { ...(fake.toolData as object), options: ["La IA es una persona", "La IA es software"] };
    const short = await readJson<{ data: { available: boolean }; fallback: boolean }>(
      await ask({ lessonId: "what-is-ai", locale: "es" }),
    );
    expect(short.data.available).toBe(false);
    expect(short.fallback).toBe(true);

    fake.toolData = { title: "Solo un título" };
    const bad = await readJson<{ data: { title: string; available: boolean }; provider: string; fallback: boolean }>(
      await ask({ lessonId: "what-is-ai", locale: "es" }),
    );
    expect(bad.data).toMatchObject({ title: "What AI is, and what it is not", available: false });
    expect(bad).toMatchObject({ provider: "demo", fallback: true });
  });

  it("sends nothing when the lesson is already in the student's language", async () => {
    const body = await readJson<{ data: { available: boolean }; provider: string }>(
      await ask({ lessonId: "what-is-ai", locale: "en" }),
    );
    expect(body).toMatchObject({ provider: "none", data: { available: true } });
    expect(auditRows("lesson_translate")).toHaveLength(0);
  });
});
