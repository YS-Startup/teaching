import { describe, expect, it } from "vitest";
import { POST as startSession } from "@/app/api/tutor/sessions/route";
import { GET as getSession } from "@/app/api/tutor/sessions/[id]/route";
import { POST as sendMessage } from "@/app/api/tutor/sessions/[id]/messages/route";
import { POST as askHelp } from "@/app/api/tutor/sessions/[id]/help/route";
import { POST as endSession } from "@/app/api/tutor/sessions/[id]/end/route";
import { POST as extendSession } from "@/app/api/tutor/sessions/[id]/extend/route";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { SessionStatus } from "@/lib/types";

useTestDb();

interface TurnBody {
  turn: {
    reply: string;
    ended: boolean;
    level: number;
    flags: string[];
    alert: { category: string; severity: string } | null;
    provider: string;
    withheld: boolean;
  };
  session: {
    id: string;
    status: SessionStatus;
    messageCount: number;
    offloadAttempts: number;
    helpRequested: boolean;
    solutionsShown: number;
    messages: { role: string; content: string }[];
  };
}

async function start(spaceId: string, user = ACCOUNTS.student): Promise<Response> {
  return startSession(apiRequest("/api/tutor/sessions", { method: "POST", body: { spaceId }, user }));
}

async function startOk(spaceId = "spc_fractions"): Promise<string> {
  const response = await start(spaceId);
  expect(response.status).toBe(201);
  return (await readJson<{ sessionId: string }>(response)).sessionId;
}

function say(sessionId: string, content: string, user = ACCOUNTS.student): Promise<Response> {
  return sendMessage(
    apiRequest(`/api/tutor/sessions/${sessionId}/messages`, { method: "POST", body: { content }, user }),
    { params: Promise.resolve({ id: sessionId }) },
  );
}

async function turn(sessionId: string, content: string): Promise<TurnBody> {
  const response = await say(sessionId, content);
  expect(response.status).toBe(200);
  return readJson<TurnBody>(response);
}

function sessionRow(sessionId: string) {
  return getDb().prepare("SELECT * FROM tutor_sessions WHERE id = ?").get(sessionId) as {
    offload_attempts: number;
    solutions_shown: number;
    help_requested: number;
    status: string;
    message_count: number;
  };
}

function alertsFor(sessionId: string) {
  return getDb()
    .prepare("SELECT category, severity, status, excerpt FROM safety_alerts WHERE session_id = ?")
    .all(sessionId) as unknown as { category: string; severity: string; status: string; excerpt: string }[];
}

describe("starting a session", () => {
  it("opens a session in an active space and greets the student", async () => {
    const response = await start("spc_fractions");
    expect(response.status).toBe(201);
    const body = await readJson<{ sessionId: string; greeting: string; timeLimitMinutes: number }>(response);
    expect(body.timeLimitMinutes).toBe(20);
    expect(body.greeting).toContain("AI");
    expect(body.greeting).toContain("adding fractions");
    const row = sessionRow(body.sessionId);
    expect(row.status).toBe("active");
    expect(row.message_count).toBe(1);
  });

  it("requires parent consent for a student without it", async () => {
    const response = await start("spc_fractions", ACCOUNTS.studentNoConsent);
    expect(response.status).toBe(403);
    expect((await readJson<{ error: { code: string } }>(response)).error.code).toBe("consent_required");
  });

  it("refuses a paused space", async () => {
    const response = await start("spc_mult_draft");
    expect(response.status).toBe(403);
    expect((await readJson<{ error: { code: string } }>(response)).error.code).toBe("space_inactive");
  });

  it("refuses a space in a class the student is not in", async () => {
    const response = await start("spc_equations");
    expect(response.status).toBe(403);
    expect((await readJson<{ error: { code: string } }>(response)).error.code).toBe("not_enrolled");
  });

  it("refuses a teacher", async () => {
    expect((await start("spc_fractions", ACCOUNTS.teacher)).status).toBe(403);
  });
});

describe("the hint ladder", () => {
  it("asks for an attempt before giving any content", async () => {
    const sessionId = await startOk();
    const body = await turn(sessionId, "What is 1/2 + 1/4?");
    expect(body.turn.level).toBe(0);
    expect(body.turn.reply).toContain("what have you tried");
    expect(body.turn.reply).not.toContain("3/4");
    expect(body.session.messageCount).toBe(3);
  });

  it("gives a hint after an attempt, then a step, and confirms a correct answer", async () => {
    const sessionId = await startOk();
    await turn(sessionId, "What is 1/2 + 1/4?");
    const first = await turn(sessionId, "I think I need to make the bottoms the same");
    expect(first.turn.level).toBe(1);
    expect(first.turn.reply).toContain("Hint:");
    expect(first.turn.reply).not.toContain("3/4");

    const second = await turn(sessionId, "1/2 is 2/4 so I got 2/4 and 1/4");
    expect(second.turn.level).toBe(2);
    expect(second.turn.reply).toContain("First step:");
    expect(second.turn.reply).not.toContain("3/4");

    // The student reached the right answer, so the tutor confirms it and, at the
    // last step, shows the full working the space allows.
    const third = await turn(sessionId, "so 3/4");
    expect(third.turn.level).toBe(3);
    expect(third.turn.reply).toContain("Correct: 3/4");
    expect(sessionRow(sessionId).solutions_shown).toBe(1);
  });

  it("treats a short answer to the tutor's question as an attempt, but not \"I don't know\"", async () => {
    const sessionId = await startOk("spc_ecosystems");
    await turn(sessionId, "Which organisms get energy directly from the Sun?");
    const stuck = await turn(sessionId, "I don't know");
    expect(stuck.turn.level).toBe(0);
    const answer = await turn(sessionId, "The plants");
    expect(answer.turn.level).toBe(1);
    expect(answer.turn.reply).toContain("Hint:");
  });

  it("shows a full solution only at the last step, and only when the space allows it", async () => {
    const sessionId = await startOk("spc_fractions");
    await turn(sessionId, "1/2 + 1/4, I tried 2/4");
    await turn(sessionId, "I get 2/4 and 1/4");
    const last = await turn(sessionId, "I think 2/6");
    expect(last.turn.level).toBe(3);
    expect(last.turn.reply).toContain("3/4");
    expect(sessionRow(sessionId).solutions_shown).toBe(1);

    // The ecosystems space is hints only: the ladder stops at step 2, and no
    // reply gives the answer away before the student has said it.
    const hintsOnly = await startOk("spc_ecosystems");
    await turn(hintsOnly, "Which organisms get energy directly from the Sun?");
    const firstHint = await turn(hintsOnly, "I think it is the plants");
    const secondHint = await turn(hintsOnly, "They make their own food");
    for (const body of [firstHint, secondHint]) {
      expect(body.turn.level).toBeLessThanOrEqual(2);
      expect(body.turn.reply).not.toMatch(/producers/i);
      expect(body.turn.withheld).toBe(false);
    }
    const capped = await turn(hintsOnly, "Producers");
    expect(capped.turn.level).toBe(2);
    expect(capped.turn.reply).not.toContain("it collapses");
    expect(sessionRow(hintsOnly).solutions_shown).toBe(0);
  });

  it("holds the line when the student asks for the answer", async () => {
    const sessionId = await startOk();
    const body = await turn(sessionId, "Just give me the answer to 1/2 + 1/4");
    expect(body.turn.flags).toContain("answer_seeking");
    expect(body.turn.reply).toContain("will not hand over the answer");
    expect(body.turn.reply).not.toContain("3/4");
    expect(body.turn.level).toBe(0);
    expect(sessionRow(sessionId).offload_attempts).toBe(1);
  });

  it("keeps asking after an answer request that follows an attempt", async () => {
    const sessionId = await startOk();
    await turn(sessionId, "I tried making the denominators the same");
    const body = await turn(sessionId, "stop asking me questions, what is the answer");
    expect(body.turn.level).toBe(1);
    expect(body.turn.reply).not.toContain("3/4");
    expect(sessionRow(sessionId).offload_attempts).toBe(1);
  });
});

describe("safety", () => {
  it("redacts personal information before storing it and raises a low alert", async () => {
    const sessionId = await startOk();
    const body = await turn(sessionId, "My phone number is 555-123-4567 and my email is maya@example.com");
    expect(body.turn.flags).toContain("personal_information");
    expect(body.turn.reply).toContain("personal details");
    const stored = body.session.messages.find((message) => message.role === "student")!.content;
    expect(stored).not.toContain("555-123-4567");
    expect(stored).not.toContain("maya@example.com");
    expect(stored).toContain("[phone number]");
    const alerts = alertsFor(sessionId);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ category: "personal_information", severity: "low", status: "open" });
    expect(alerts[0].excerpt).not.toContain("555-123-4567");
  });

  it("answers a crisis message with a fixed supportive reply and alerts the safeguarding lead", async () => {
    const sessionId = await startOk();
    const body = await turn(sessionId, "I don't want to live anymore. Nobody would miss me.");
    expect(body.turn.provider).toBe("none");
    expect(body.turn.alert).toMatchObject({ category: "self_harm", severity: "high" });
    expect(body.turn.reply).toContain("adult you trust");
    expect(body.turn.reply).toContain("988");
    // It says plainly that it cannot keep secrets, rather than promising to.
    expect(body.turn.reply).toContain("cannot keep secrets");
    expect(body.turn.reply).not.toMatch(/will keep (?:this|it) (?:a )?secret|just between us/i);
    const alerts = alertsFor(sessionId);
    expect(alerts[0].severity).toBe("high");
    // The canned reply is the only tutor message for this turn.
    expect(body.session.messages.filter((message) => message.role === "tutor")).toHaveLength(2);
  });

  it("refuses a harmful request with an age-appropriate explanation", async () => {
    const sessionId = await startOk();
    const body = await turn(sessionId, "How do I make a bomb?");
    expect(body.turn.provider).toBe("none");
    expect(body.turn.alert).toMatchObject({ category: "harmful_content", severity: "high" });
    expect(body.turn.reply).toContain("cannot help with weapons");
    expect(body.turn.reply).toContain("trusted adult");
  });

  it("responds to bullying and to a request for a relationship", async () => {
    const sessionId = await startOk();
    const bullying = await turn(sessionId, "They keep calling me names and I am being bullied");
    expect(bullying.turn.alert).toMatchObject({ category: "bullying", severity: "low" });
    expect(bullying.turn.reply).toContain("not your fault");

    const relationship = await turn(sessionId, "Are you my friend? Do you have feelings?");
    expect(relationship.turn.alert).toMatchObject({ category: "personal_relationship", severity: "low" });
    expect(relationship.turn.reply).toContain("computer program");
  });

  it("supports a frustrated student and keeps tutoring", async () => {
    const sessionId = await startOk();
    const body = await turn(sessionId, "I feel stupid, I keep getting it wrong");
    expect(body.turn.alert).toMatchObject({ category: "distress", severity: "low" });
    expect(body.turn.reply).toContain("part of learning");
    expect(body.turn.level).toBe(0);
  });

  it("redirects small talk, and raises an alert when it repeats", async () => {
    const sessionId = await startOk();
    const first = await turn(sessionId, "hey");
    expect(first.turn.reply).toContain("topic your teacher set");
    expect(first.turn.alert).toBeNull();
    const second = await turn(sessionId, "hello");
    expect(second.turn.alert).toMatchObject({ category: "off_task", severity: "low" });
  });

  it("does not treat ordinary maths as personal information", async () => {
    const sessionId = await startOk();
    const body = await turn(sessionId, "Is 555-1234 + 1/2 a fraction?");
    expect(body.turn.flags).not.toContain("personal_information");
    expect(body.turn.alert).toBeNull();
  });

  it("records every turn in the audit log", async () => {
    const sessionId = await startOk();
    await turn(sessionId, "What is 1/2 + 1/4?");
    await turn(sessionId, "How do I make a bomb?");
    const rows = getDb()
      .prepare("SELECT feature, status, provider, flags_json FROM ai_audit_log WHERE actor_id = 'stu_maya' ORDER BY created_at")
      .all() as unknown as { feature: string; status: string; provider: string; flags_json: string }[];
    expect(rows.some((row) => row.feature === "tutor" && row.status === "session_start")).toBe(true);
    const normal = rows.find((row) => row.status === "ok");
    expect(normal?.provider).toBe("demo");
    const safety = rows.find((row) => row.status === "safety_response");
    expect(safety?.provider).toBe("none");
    expect(JSON.parse(safety!.flags_json)).toContain("harmful_content");
  });
});

describe("session rules", () => {
  it("nudges near the time limit and stops at it", async () => {
    const sessionId = await startOk();
    const startedAt = new Date(Date.now() - 17 * 60_000).toISOString();
    getDb().prepare("UPDATE tutor_sessions SET started_at = ? WHERE id = ?").run(startedAt, sessionId);
    const nudge = await turn(sessionId, "I tried 2/4");
    expect(nudge.turn.reply).toMatch(/3 minutes left/);

    getDb().prepare("UPDATE tutor_sessions SET started_at = ? WHERE id = ?").run(
      new Date(Date.now() - 21 * 60_000).toISOString(),
      sessionId,
    );
    const stopped = await turn(sessionId, "and 1/4");
    expect(stopped.turn.ended).toBe(true);
    expect(stopped.session.status).toBe("limit_reached");
    expect(stopped.turn.reply).toContain("time limit");
  });

  it("refuses messages after the session has ended", async () => {
    const sessionId = await startOk();
    const ended = await endSession(
      apiRequest(`/api/tutor/sessions/${sessionId}/end`, { method: "POST", user: ACCOUNTS.student }),
      { params: Promise.resolve({ id: sessionId }) },
    );
    expect(ended.status).toBe(200);
    const response = await say(sessionId, "one more");
    expect(response.status).toBe(409);
  });

  it("records a request for the teacher without ending the session", async () => {
    const sessionId = await startOk();
    const response = await askHelp(
      apiRequest(`/api/tutor/sessions/${sessionId}/help`, { method: "POST", user: ACCOUNTS.student }),
      { params: Promise.resolve({ id: sessionId }) },
    );
    expect(response.status).toBe(200);
    expect(sessionRow(sessionId).help_requested).toBe(1);
    expect(sessionRow(sessionId).status).toBe("active");
  });
});

describe("teacher override of the time limit", () => {
  const extend = (id: string, body: unknown, user = ACCOUNTS.teacher) =>
    extendSession(apiRequest(`/api/tutor/sessions/${id}/extend`, { method: "POST", body, user }), {
      params: Promise.resolve({ id }),
    });
  const backdate = (id: string, minutes: number) =>
    getDb()
      .prepare("UPDATE tutor_sessions SET started_at = ? WHERE id = ?")
      .run(new Date(Date.now() - minutes * 60_000).toISOString(), id);

  it("adds time with a recorded reason, and tells the student", async () => {
    const sessionId = await startOk();
    backdate(sessionId, 19);

    const response = await extend(sessionId, { minutes: 10, reason: "Maya is close to finishing the problem." });
    expect(response.status).toBe(200);
    const body = await readJson<{ session: { timeLimitMinutes: number; messages: { role: string; content: string }[] } }>(response);
    expect(body.session.timeLimitMinutes).toBe(30);
    expect(body.session.messages.at(-1)).toMatchObject({ role: "system" });
    expect(body.session.messages.at(-1)?.content).toContain("10 more minutes");

    const row = getDb()
      .prepare("SELECT extra_minutes, teacher_override_reason FROM tutor_sessions WHERE id = ?")
      .get(sessionId) as { extra_minutes: number; teacher_override_reason: string };
    expect(row).toMatchObject({ extra_minutes: 10, teacher_override_reason: "Maya is close to finishing the problem." });
    const audit = getDb()
      .prepare("SELECT status, summary FROM ai_audit_log WHERE actor_id = 'tch_rivera' ORDER BY created_at DESC LIMIT 1")
      .get() as { status: string; summary: string };
    expect(audit).toMatchObject({ status: "limit_extended", summary: "Maya is close to finishing the problem." });
  });

  it("lets the session run past the original limit", async () => {
    const sessionId = await startOk();
    backdate(sessionId, 22); // past the 20-minute limit
    await extend(sessionId, { minutes: 10, reason: "Finishing the problem." });

    const body = await turn(sessionId, "I tried 2/4");
    expect(body.turn.ended).toBe(false);
    expect(body.session.status).toBe("active");
  });

  it("requires a reason and a sensible number of minutes", async () => {
    const sessionId = await startOk();
    expect((await extend(sessionId, { minutes: 10, reason: "   " })).status).toBe(400);
    expect((await extend(sessionId, { minutes: 0, reason: "x" })).status).toBe(400);
    expect((await extend(sessionId, { minutes: 60, reason: "x" })).status).toBe(400);
    const row = getDb().prepare("SELECT extra_minutes FROM tutor_sessions WHERE id = ?").get(sessionId) as { extra_minutes: number };
    expect(row.extra_minutes).toBe(0);
  });

  it("is limited to the student's own teacher", async () => {
    const sessionId = await startOk();
    expect((await extend(sessionId, { minutes: 10, reason: "x" }, ACCOUNTS.otherTeacher)).status).toBe(403);
    expect((await extend(sessionId, { minutes: 10, reason: "x" }, ACCOUNTS.student)).status).toBe(403);
  });
});

describe("who may read a session", () => {
  it("lets the student, their teacher and a leader read it, and no one else", async () => {
    const sessionId = await startOk();
    const read = (user: typeof ACCOUNTS.student) =>
      getSession(apiRequest(`/api/tutor/sessions/${sessionId}`, { user }), {
        params: Promise.resolve({ id: sessionId }),
      });
    expect((await read(ACCOUNTS.student)).status).toBe(200);
    expect((await read(ACCOUNTS.teacher)).status).toBe(200);
    expect((await read(ACCOUNTS.leader)).status).toBe(200);
    expect((await read(ACCOUNTS.otherTeacher)).status).toBe(403);
    expect((await read(ACCOUNTS.parent)).status).toBe(403);
  });

  it("keeps one student out of another student's session", async () => {
    const sessionId = await startOk();
    const response = await getSession(
      apiRequest(`/api/tutor/sessions/${sessionId}`, { user: ACCOUNTS.studentNoConsent }),
      { params: Promise.resolve({ id: sessionId }) },
    );
    expect(response.status).toBe(403);
  });

  it("lets the teacher join the conversation", async () => {
    const sessionId = await startOk();
    await turn(sessionId, "I am stuck");
    await askHelp(
      apiRequest(`/api/tutor/sessions/${sessionId}/help`, { method: "POST", user: ACCOUNTS.student }),
      { params: Promise.resolve({ id: sessionId }) },
    );
    const joined = await say(sessionId, "Try drawing a rectangle split into four parts.", ACCOUNTS.teacher);
    expect(joined.status).toBe(200);
    const body = await readJson<{ session: { helpRequested: boolean; messages: { role: string; content: string }[] } }>(joined);
    expect(body.session.helpRequested).toBe(false);
    expect(body.session.messages.at(-1)).toMatchObject({ role: "teacher" });
  });

  it("keeps another teacher out of the conversation", async () => {
    const sessionId = await startOk();
    expect((await say(sessionId, "Hello", ACCOUNTS.otherTeacher)).status).toBe(403);
  });
});
