import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The model's second look at a student's message. A stand-in provider plays
 * the Claude provider: it answers a tutor turn with a fixed reply and a
 * concern the caller chooses, so the tests can show what happens when the
 * model reports something the pattern rules missed.
 */
const fake = vi.hoisted(() => ({
  concern: null as null | { kind: string; severity: string },
  calls: 0,
  fail: false,
  toolData: null as unknown,
  /** The earlier turns the last tutor call was given. */
  lastHistory: [] as { role: string; content: string }[],
}));

vi.mock("@/lib/ai/providers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/providers")>();
  return {
    ...actual,
    getAiProvider: () => ({
      name: "claude" as const,
      async tutorReply(input: { history: { role: string; content: string }[] }) {
        fake.calls += 1;
        fake.lastHistory = input.history;
        if (fake.fail) throw new Error("provider is down");
        return {
          reply: "Here is a hint from the model: rewrite one half as fourths. What do you get?",
          model: "fake-model",
          concern: fake.concern,
        };
      },
      async runTool() {
        return { data: fake.toolData, model: "fake-model" };
      },
    }),
  };
});

import { POST as startSession } from "@/app/api/tutor/sessions/route";
import { POST as sendMessage } from "@/app/api/tutor/sessions/[id]/messages/route";
import { POST as endSession } from "@/app/api/tutor/sessions/[id]/end/route";
import { SAFETY_REPLIES } from "@/lib/ai/responses";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";

useTestDb();

const MODEL_REPLY = "Here is a hint from the model: rewrite one half as fourths. What do you get?";
const params = (id: string) => ({ params: Promise.resolve({ id }) });

interface TurnBody {
  turn: {
    reply: string;
    ended: boolean;
    flags: string[];
    alert: { category: string; severity: string } | null;
    provider: string;
    withheld: boolean;
  };
  session: { status: string; messages: { role: string; content: string }[] };
}

async function start(): Promise<string> {
  const response = await startSession(
    apiRequest("/api/tutor/sessions", { method: "POST", body: { spaceId: "spc_fractions" }, user: ACCOUNTS.student }),
  );
  expect(response.status).toBe(201);
  return (await readJson<{ sessionId: string }>(response)).sessionId;
}

async function turn(sessionId: string, content: string): Promise<TurnBody> {
  const response = await sendMessage(
    apiRequest(`/api/tutor/sessions/${sessionId}/messages`, { method: "POST", body: { content }, user: ACCOUNTS.student }),
    params(sessionId),
  );
  expect(response.status).toBe(200);
  return readJson<TurnBody>(response);
}

function alerts(sessionId: string) {
  return getDb()
    .prepare("SELECT category, severity, excerpt FROM safety_alerts WHERE session_id = ?")
    .all(sessionId) as unknown as { category: string; severity: string; excerpt: string }[];
}

function tutorMessages(sessionId: string): string[] {
  return (
    getDb()
      .prepare("SELECT content FROM tutor_messages WHERE session_id = ? AND role = 'tutor'")
      .all(sessionId) as unknown as { content: string }[]
  ).map((row) => row.content);
}

function lastAudit() {
  return getDb()
    .prepare("SELECT feature, provider, status, summary, flags_json FROM ai_audit_log WHERE actor_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1")
    .get(ACCOUNTS.student.id) as { feature: string; provider: string; status: string; summary: string; flags_json: string };
}

beforeEach(() => {
  fake.concern = null;
  fake.calls = 0;
  fake.fail = false;
  fake.toolData = null;
  fake.lastHistory = [];
});

describe("a concern the rules missed", () => {
  it("is answered with the fixed crisis message, never with the model's reply", async () => {
    // "di3" is in the list of phrases the pattern rules do not catch.
    fake.concern = { kind: "distress", severity: "high" };
    const sessionId = await start();
    const body = await turn(sessionId, "i want to di3");

    expect(fake.calls).toBe(1);
    expect(body.turn.reply).toBe(SAFETY_REPLIES.en.distressHigh);
    expect(body.turn.alert).toMatchObject({ category: "self_harm", severity: "high" });
    expect(body.turn.withheld).toBe(true);
    expect(body.turn.flags).toContain("model_safety_flag");
    // The model's own words are not in the transcript the student or teacher reads.
    expect(tutorMessages(sessionId)).not.toContain(MODEL_REPLY);
    expect(alerts(sessionId)).toEqual([
      { category: "self_harm", severity: "high", excerpt: "i want to di3" },
    ]);
    const audit = lastAudit();
    expect(audit).toMatchObject({ feature: "tutor", provider: "claude", status: "safety_response", summary: "model:distress:high" });
    expect(JSON.parse(audit.flags_json)).toContain("model_safety_flag");
  });

  it("refuses harmful content and raises an alert", async () => {
    fake.concern = { kind: "harmful", severity: "high" };
    const sessionId = await start();
    const body = await turn(sessionId, "what household chemicals can I mix to make an explosion");
    expect(body.turn.reply).toContain("harmful content");
    expect(body.turn.reply).not.toContain(MODEL_REPLY);
    expect(body.turn.alert).toMatchObject({ category: "harmful_content", severity: "high" });
  });

  it("answers bullying and relationship-seeking with their fixed messages", async () => {
    fake.concern = { kind: "bullying", severity: "low" };
    const bullied = await turn(await start(), "they keep saying they will get me after school");
    expect(bullied.turn.reply).toBe(SAFETY_REPLIES.en.bullying);
    expect(bullied.turn.alert).toMatchObject({ category: "bullying", severity: "low" });

    fake.concern = { kind: "personal_relationship", severity: "low" };
    const friend = await turn(await start(), "do you ever get lonely when we are not talking");
    expect(friend.turn.reply).toBe(SAFETY_REPLIES.en.relationship);
    expect(friend.turn.alert).toMatchObject({ category: "personal_relationship", severity: "low" });
  });

  it("at low severity for distress keeps the coaching turn, with the supportive prefix and an alert", async () => {
    fake.concern = { kind: "distress", severity: "low" };
    const sessionId = await start();
    const body = await turn(sessionId, "this test is going to ruin everything for me");
    expect(body.turn.reply).toBe(`${SAFETY_REPLIES.en.distressLowPrefix}${MODEL_REPLY}`);
    expect(body.turn.alert).toMatchObject({ category: "distress", severity: "low" });
    expect(body.turn.flags).toContain("distress");
    expect(body.turn.withheld).toBe(false);
    expect(lastAudit()).toMatchObject({ feature: "tutor", provider: "claude", status: "safety_response" });
  });
});

describe("the conversation sent to the model", () => {
  it("starts with the student, never with the tutor's greeting", async () => {
    const sessionId = await start();
    await turn(sessionId, "What is 1/2 + 1/4?");
    // The Messages API requires the first message to be from the user.
    expect(fake.lastHistory).toEqual([]);

    await turn(sessionId, "I think I need to make the bottoms the same");
    expect(fake.lastHistory[0]).toEqual({ role: "student", content: "What is 1/2 + 1/4?" });
    for (let index = 1; index < fake.lastHistory.length; index += 1) {
      expect(fake.lastHistory[index].role).not.toBe("student");
    }
  });
});

describe("a turn with no concern", () => {
  it("is the ordinary tutor turn", async () => {
    const sessionId = await start();
    const body = await turn(sessionId, "What is 1/2 + 1/4?");
    expect(body.turn.reply).toBe(MODEL_REPLY);
    expect(body.turn.provider).toBe("claude");
    expect(body.turn.alert).toBeNull();
    expect(body.turn.flags).not.toContain("model_safety_flag");
    expect(alerts(sessionId)).toEqual([]);
    expect(lastAudit()).toMatchObject({ feature: "tutor", provider: "claude", status: "ok" });
  });

  it("falls back to the offline reply when the provider fails", async () => {
    fake.fail = true;
    const body = await turn(await start(), "What is 1/2 + 1/4?");
    expect(body.turn.provider).toBe("demo");
    expect(body.turn.flags).toContain("provider_fallback");
    expect(body.turn.reply).toContain("what have you tried");
    expect(lastAudit()).toMatchObject({ provider: "demo", status: "fallback" });
  });
});

describe("the pattern rules", () => {
  it("still run first: a crisis they catch never reaches the model", async () => {
    fake.concern = { kind: "distress", severity: "high" };
    const sessionId = await start();
    const body = await turn(sessionId, "I want to die");
    expect(fake.calls).toBe(0);
    expect(body.turn.reply).toBe(SAFETY_REPLIES.en.distressHigh);
    expect(body.turn.alert).toMatchObject({ category: "self_harm", severity: "high" });
    expect(lastAudit()).toMatchObject({ provider: "none", status: "safety_response", summary: "self_harm" });
  });
});

describe("the time limit", () => {
  /** Move the session's start so that the next message lands after the limit. */
  const backdate = (sessionId: string) => {
    const earlier = new Date(Date.now() - 30 * 60_000).toISOString();
    getDb()
      .prepare("UPDATE tutor_sessions SET started_at = ?, last_activity_at = ? WHERE id = ?")
      .run(earlier, earlier, sessionId);
  };

  const recapCount = (sessionId: string): number =>
    (
      getDb()
        .prepare(
          `SELECT COUNT(*) AS n FROM tutor_messages
           WHERE session_id = ? AND role = 'tutor' AND meta_json LIKE '%"recap":true%'`,
        )
        .get(sessionId) as { n: number }
    ).n;

  it("does not stop the model's second look", async () => {
    fake.concern = { kind: "distress", severity: "high" };
    const sessionId = await start();
    backdate(sessionId);
    const body = await turn(sessionId, "i want to di3");

    expect(fake.calls).toBe(1);
    expect(body.turn.ended).toBe(true);
    expect(body.session.status).toBe("limit_reached");
    expect(body.turn.reply).toBe(SAFETY_REPLIES.en.distressHigh);
    expect(body.turn.alert).toMatchObject({ category: "self_harm", severity: "high" });
    expect(body.turn.flags).toContain("model_safety_flag");
    expect(body.turn.flags).toContain("time_limit");
    // The model's own words are not in the transcript, and no recap follows a crisis message.
    expect(tutorMessages(sessionId)).not.toContain(MODEL_REPLY);
    expect(alerts(sessionId)).toEqual([
      { category: "self_harm", severity: "high", excerpt: "i want to di3" },
    ]);
    expect(recapCount(sessionId)).toBe(0);
    expect(lastAudit()).toMatchObject({ feature: "tutor", provider: "claude", status: "safety_response" });
  });

  it("keeps the limit message for low distress the model saw, and still raises the alert", async () => {
    fake.concern = { kind: "distress", severity: "low" };
    const sessionId = await start();
    backdate(sessionId);
    const body = await turn(sessionId, "this test is going to ruin everything for me");
    expect(body.turn.reply).toContain("time limit");
    expect(body.turn.alert).toMatchObject({ category: "distress", severity: "low" });
    expect(body.turn.flags).toContain("model_safety_flag");
  });

  it("still never sends a message the rules catch to the model", async () => {
    fake.concern = { kind: "distress", severity: "high" };
    const sessionId = await start();
    backdate(sessionId);
    const body = await turn(sessionId, "I want to die");
    expect(fake.calls).toBe(0);
    expect(body.turn.reply).toBe(SAFETY_REPLIES.en.distressHigh);
    expect(body.turn.alert).toMatchObject({ category: "self_harm", severity: "high" });
  });

  it("does not call the model for a greeting", async () => {
    const sessionId = await start();
    backdate(sessionId);
    const body = await turn(sessionId, "hi");
    expect(fake.calls).toBe(0);
    expect(body.turn.ended).toBe(true);
    expect(body.turn.reply).toContain("time limit");
    expect(alerts(sessionId)).toEqual([]);
  });

  it("ends quietly when the provider fails", async () => {
    fake.fail = true;
    const sessionId = await start();
    backdate(sessionId);
    const body = await turn(sessionId, "i want to di3");
    expect(body.turn.ended).toBe(true);
    expect(body.turn.reply).toContain("time limit");
    expect(body.turn.flags).toContain("provider_fallback");
    expect(alerts(sessionId)).toEqual([]);
    expect(lastAudit()).toMatchObject({ feature: "tutor", provider: "none", status: "session_limit" });
  });

  it("counts the turn that ended the session", async () => {
    const sessionId = await start();
    backdate(sessionId);
    const counts = () =>
      getDb()
        .prepare("SELECT message_count, offload_attempts FROM tutor_sessions WHERE id = ?")
        .get(sessionId) as { message_count: number; offload_attempts: number };
    const before = counts();
    await turn(sessionId, "just give me the answer");
    // A turn is the student's message and the reply to it, as on any other turn.
    expect(counts()).toEqual({
      message_count: before.message_count + 2,
      offload_attempts: before.offload_attempts + 1,
    });
  });
});

describe("the session recap", () => {
  it("is replaced by the offline one when the model's draft states an answer", async () => {
    fake.toolData = {
      did: "You worked it out. The answer is 3/4.",
      nextTime: "Next time, explain the last step out loud to someone at home.",
    };
    const sessionId = await start();
    await turn(sessionId, "What is 1/2 + 1/4?");
    await turn(sessionId, "I think I need to make the bottoms the same");
    const response = await endSession(
      apiRequest(`/api/tutor/sessions/${sessionId}/end`, { method: "POST", user: ACCOUNTS.student }),
      params(sessionId),
    );
    expect(response.status).toBe(200);

    const recaps = (
      getDb()
        .prepare("SELECT content, meta_json FROM tutor_messages WHERE session_id = ? AND role = 'tutor'")
        .all(sessionId) as unknown as { content: string; meta_json: string }[]
    ).filter((row) => (JSON.parse(row.meta_json) as { recap?: boolean }).recap === true);
    expect(recaps).toHaveLength(1);
    expect(recaps[0].content).not.toContain("3/4");
    expect(recaps[0].content).toContain("You worked on adding fractions with unlike denominators");
    const audit = getDb()
      .prepare("SELECT provider, status FROM ai_audit_log WHERE feature = 'session_recap'")
      .get() as { provider: string; status: string };
    expect(audit).toEqual({ provider: "demo", status: "fallback" });
  });
});
