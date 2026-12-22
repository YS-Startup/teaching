import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as feedbackTranslation } from "@/app/api/parent/children/[id]/feedback-translation/route";
import { POST as homeActivities } from "@/app/api/parent/children/[id]/home-activities/route";
import { POST as termProgress } from "@/app/api/parent/children/[id]/term-progress/route";
import { POST as formTranslation } from "@/app/api/parent/forms/[id]/translate/route";
import { POST as replyHelp } from "@/app/api/messages/ai/reply-help/route";
import { POST as aiTalkGuide } from "@/app/api/parent/ai-talk-guide/route";
import { POST as threadSummary } from "@/app/api/messages/summary/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { demoProvider } from "@/lib/ai/providers/demo";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { Role } from "@/lib/types";

/**
 * Access, leaks, audit rows and side effects for the parent area's routes.
 * The provider is always the offline one, so every draft here is deterministic.
 */

useTestDb();
beforeEach(() => resetAiRateLimit());

type Account = { id: string; role: Role } | null;

const childRoute =
  (handler: (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>, path: string) =>
  (studentId: string, body: unknown, user: Account = ACCOUNTS.parent) =>
    handler(apiRequest(`${path}/${studentId}`, { method: "POST", body, user: user ?? undefined }), {
      params: Promise.resolve({ id: studentId }),
    });

const feedback = childRoute(feedbackTranslation, "/api/parent/children/feedback-translation");
const activities = childRoute(homeActivities, "/api/parent/children/home-activities");
const progress = childRoute(termProgress, "/api/parent/children/term-progress");
const form = childRoute(formTranslation, "/api/parent/forms/translate");

const reply = (body: unknown, user: Account = ACCOUNTS.parent) =>
  replyHelp(apiRequest("/api/messages/ai/reply-help", { method: "POST", body, user: user ?? undefined }));

const talkGuide = (user: Account = ACCOUNTS.parent) =>
  aiTalkGuide(apiRequest("/api/parent/ai-talk-guide", { method: "POST", user: user ?? undefined }));

const summary = (user: Account = ACCOUNTS.parent) =>
  threadSummary(apiRequest("/api/messages/summary", { method: "POST", user: user ?? undefined }));

function audits(feature: string) {
  return getDb()
    .prepare("SELECT actor_id, actor_role, feature, provider, status FROM ai_audit_log WHERE feature = ?")
    .all(feature) as unknown as { actor_id: string; actor_role: string; feature: string; provider: string; status: string }[];
}

function count(table: string): number {
  return (getDb().prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
}

/** What the service last sent to the provider. */
function lastPayload(spy: { mock: { calls: unknown[][] } }): Record<string, unknown> {
  const calls = spy.mock.calls;
  const call = calls[calls.length - 1];
  return (call?.[1] ?? {}) as Record<string, unknown>;
}

const OFF = [ACCOUNTS.student, ACCOUNTS.teacher, ACCOUNTS.leader];

describe("feedback translation", () => {
  it("is for the child's own parent only", async () => {
    const body = { assignmentId: "asg_frac_equiv" };
    expect((await feedback("stu_maya", body, null)).status).toBe(401);
    for (const account of OFF) expect((await feedback("stu_maya", body, account)).status).toBe(403);
    // Another family's child: reported as missing, so nothing about it leaks.
    expect((await feedback("stu_maya", body, ACCOUNTS.otherParent)).status).toBe(404);
    expect((await feedback("stu_maya", body)).status).toBe(200);
  });

  it("sends the approved feedback alone, and records the action", async () => {
    getDb().prepare("UPDATE users SET locale = 'es' WHERE id = ?").run(ACCOUNTS.parent.id);
    const spy = vi.spyOn(demoProvider, "runTool");
    const response = await feedback("stu_maya", { assignmentId: "asg_frac_equiv" });
    const body = await readJson<{
      data: { text: string; targetLocale: string; machine: boolean; available: boolean };
      provider: string;
      fallback: boolean;
    }>(response);
    expect(body.data.available).toBe(true);
    expect(body.data.machine).toBe(true);
    expect(body.data.targetLocale).toBe("es");
    expect(body.data.text).toContain("fracciones equivalentes");
    expect(body.provider).toBe("demo");
    expect(body.fallback).toBe(false);

    const stored = getDb()
      .prepare("SELECT s.feedback FROM submissions s WHERE s.id = 'sub_asg_frac_equiv_stu_maya'")
      .get() as { feedback: string };
    expect(lastPayload(spy)).toEqual({ text: stored.feedback, targetLocale: "es" });
    expect(audits("feedback_translation")).toEqual([
      {
        actor_id: ACCOUNTS.parent.id,
        actor_role: "parent",
        feature: "feedback_translation",
        provider: "demo",
        status: "ok",
      },
    ]);
    spy.mockRestore();
  });

  it("never translates feedback the teacher has not approved", async () => {
    // Work that has not been started has no approved feedback, and an unknown
    // assignment is missing: both are reported the same way.
    expect((await feedback("stu_maya", { assignmentId: "asg_frac_add" })).status).toBe(404);
    expect((await feedback("stu_maya", { assignmentId: "asg_does_not_exist" })).status).toBe(404);
    expect((await feedback("stu_maya", {})).status).toBe(400);
    expect(audits("feedback_translation")).toEqual([]);
  });

  it("stores nothing", async () => {
    const before = count("submissions");
    const messages = count("messages");
    await feedback("stu_maya", { assignmentId: "asg_frac_equiv" });
    expect(count("submissions")).toBe(before);
    expect(count("messages")).toBe(messages);
  });
});

describe("home activities", () => {
  it("is for the child's own parent only", async () => {
    expect((await activities("stu_maya", undefined, null)).status).toBe(401);
    for (const account of OFF) expect((await activities("stu_maya", undefined, account)).status).toBe(403);
    expect((await activities("stu_maya", undefined, ACCOUNTS.otherParent)).status).toBe(404);
    expect((await activities("stu_maya", undefined)).status).toBe(200);
  });

  it("drafts three activities from the child's own work, with no full name and no score", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const response = await activities("stu_maya", undefined);
    const body = await readJson<{
      data: { activities: { title: string; minutes: number }[]; reminder: string };
      provider: string;
    }>(response);
    expect(body.data.activities).toHaveLength(3);
    expect(body.provider).toBe("demo");

    const payload = lastPayload(spy);
    expect(payload.childFirstName).toBe("Maya");
    expect(JSON.stringify(payload)).not.toContain("Lin");
    expect(JSON.stringify(payload)).not.toContain("score");
    expect(payload.work).toContain("Adding fractions with unlike denominators");
    expect(audits("home_activities")).toEqual([
      { actor_id: ACCOUNTS.parent.id, actor_role: "parent", feature: "home_activities", provider: "demo", status: "ok" },
    ]);
    spy.mockRestore();
  });

  it("saves nothing", async () => {
    const before = count("assignments");
    await activities("stu_maya", undefined);
    expect(count("assignments")).toBe(before);
  });
});

describe("term progress", () => {
  it("is for the child's own parent only", async () => {
    expect((await progress("stu_maya", undefined, null)).status).toBe(401);
    for (const account of OFF) expect((await progress("stu_maya", undefined, account)).status).toBe(403);
    expect((await progress("stu_maya", undefined, ACCOUNTS.otherParent)).status).toBe(404);
    expect((await progress("stu_maya", undefined)).status).toBe(200);
  });

  it("sends term counts and subject averages, never a single score or another child", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const response = await progress("stu_maya", undefined);
    const body = await readJson<{
      data: { headline: string; whatToAsk: string[]; reminder: string };
      provider: string;
    }>(response);
    expect(body.data.headline).toContain("Maya");
    expect(body.data.whatToAsk.length).toBeGreaterThan(0);
    expect(body.data.reminder).toContain("not a teacher's report");

    const payload = lastPayload(spy);
    const sent = JSON.stringify(payload);
    expect(payload.childFirstName).toBe("Maya");
    expect(sent).not.toContain("Lin");
    expect(sent).not.toContain("score");
    expect(sent).not.toContain("Sofia");
    expect(payload.attendance).toMatchObject({ days: 60 });
    expect(payload.subjects).toEqual(
      expect.arrayContaining([expect.objectContaining({ subject: "Math", averageShare: expect.any(Number) })]),
    );
    expect(audits("term_progress")).toEqual([
      { actor_id: ACCOUNTS.parent.id, actor_role: "parent", feature: "term_progress", provider: "demo", status: "ok" },
    ]);
    spy.mockRestore();
  });

  it("saves nothing", async () => {
    const before = count("submissions");
    await progress("stu_maya", undefined);
    expect(count("submissions")).toBe(before);
  });
});

describe("form translation", () => {
  const body = { studentId: "stu_sofia" };

  it("is for a parent, about a form their own child was asked to sign", async () => {
    expect((await form("form_seed_trip", body, null)).status).toBe(401);
    for (const account of OFF) expect((await form("form_seed_trip", body, account)).status).toBe(403);
    // Another family's child, and a form no family can see yet.
    expect((await form("form_seed_trip", { studentId: "stu_maya" }, ACCOUNTS.otherParent)).status).toBe(404);
    expect((await form("form_seed_class", { studentId: "stu_maya" })).status).toBe(404);
    expect((await form("form_seed_trip", body, ACCOUNTS.otherParent)).status).toBe(200);
    expect((await form("form_seed_trip", {})).status).toBe(400);
  });

  it("translates the form into the family's language and records the action", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const response = await form("form_seed_trip", body, ACCOUNTS.otherParent);
    const result = await readJson<{
      data: { title: string; fields: { id: string; label: string }[]; available: boolean };
      provider: string;
    }>(response);
    expect(result.data.available).toBe(true);
    expect(result.data.title).toBe("Excursión al museo de ciencias");
    expect(result.data.fields.map((field) => field.id)).toEqual(["f1", "f2"]);

    // The form's text and nothing else: no answer and no signature.
    expect(Object.keys(lastPayload(spy)).sort()).toEqual(["description", "fields", "locale", "title"]);
    expect(audits("form_translation")).toEqual([
      {
        actor_id: ACCOUNTS.otherParent.id,
        actor_role: "parent",
        feature: "form_translation",
        provider: "demo",
        status: "ok",
      },
    ]);
    spy.mockRestore();
  });

  it("stores nothing", async () => {
    const responses = count("form_responses");
    await form("form_seed_trip", body, ACCOUNTS.otherParent);
    expect(count("form_responses")).toBe(responses);
  });
});

describe("help writing a reply", () => {
  const notes = "maya is feeling better and will be back on monday. could you send the work she missed?";

  it("is for a parent, and only where the parent may message that person", async () => {
    const body = { recipientId: "tch_rivera", studentId: "stu_maya", notes };
    expect((await reply(body, null)).status).toBe(401);
    for (const account of OFF) expect((await reply(body, account)).status).toBe(403);
    // A teacher who does not teach this child.
    expect((await reply({ ...body, recipientId: "tch_nair" })).status).toBe(403);
    // Another family's child.
    expect((await reply({ ...body, studentId: "stu_sofia" })).status).toBe(403);
    expect((await reply({ recipientId: "tch_rivera", studentId: "stu_maya", notes: "" })).status).toBe(400);
    expect((await reply(body)).status).toBe(200);
  });

  it("drafts for the recipient's language and sends nothing", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const before = count("messages");
    const response = await reply({ recipientId: "tch_rivera", studentId: "stu_maya", notes });
    const body = await readJson<{
      data: { subject: string; body: string; changes: string[] };
      recipientId: string;
      studentId: string | null;
      locale: string;
    }>(response);
    expect(body.recipientId).toBe("tch_rivera");
    expect(body.studentId).toBe("stu_maya");
    expect(body.locale).toBe("en");
    expect(body.data.subject).toBe("About Maya");
    expect(body.data.body).toContain("Hello Elena,");

    const payload = lastPayload(spy);
    expect(payload.notes).toBe(notes);
    expect(payload.recipientFirstName).toBe("Elena");
    expect(payload.childFirstName).toBe("Maya");
    expect(JSON.stringify(payload)).not.toContain("Lin");
    expect(JSON.stringify(payload)).not.toContain("Rivera");
    expect(count("messages")).toBe(before);
    expect(audits("parent_reply_help")).toEqual([
      {
        actor_id: ACCOUNTS.parent.id,
        actor_role: "parent",
        feature: "parent_reply_help",
        provider: "demo",
        status: "ok",
      },
    ]);
    spy.mockRestore();
  });
});

describe("talking about AI", () => {
  it("is for a parent only", async () => {
    expect((await talkGuide(null)).status).toBe(401);
    for (const account of OFF) expect((await talkGuide(account)).status).toBe(403);
    expect((await talkGuide()).status).toBe(200);
  });

  it("sends the statement, the grades and the approved tools, and no child's name", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const response = await talkGuide();
    const body = await readJson<{ data: { starters: { say: string }[]; dos: string[] } }>(response);
    expect(body.data.starters.length).toBeGreaterThan(0);

    const payload = lastPayload(spy);
    expect(payload.grades).toEqual([7, 5]);
    expect(payload.tools).toEqual([
      {
        name: "Homework Hint Bot",
        purpose: "Gives students hints on practice questions inside a topic a teacher has set.",
      },
    ]);
    expect(JSON.stringify(payload)).not.toContain("Maya");
    expect(JSON.stringify(payload)).not.toContain("Leo");
    expect(audits("ai_talk_guide")).toEqual([
      { actor_id: ACCOUNTS.parent.id, actor_role: "parent", feature: "ai_talk_guide", provider: "demo", status: "ok" },
    ]);
    spy.mockRestore();
  });
});

describe("message thread summary", () => {
  it("is for a parent or a teacher", async () => {
    expect((await summary(null)).status).toBe(401);
    expect((await summary(ACCOUNTS.student)).status).toBe(403);
    expect((await summary(ACCOUNTS.leader)).status).toBe(403);
    expect((await summary()).status).toBe(200);
    expect((await summary(ACCOUNTS.teacher)).status).toBe(200);
  });

  it("sends the messages with the names removed", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const before = count("messages");
    // The same service answers for a teacher's own messages.
    await summary(ACCOUNTS.teacher);
    const response = await summary();
    const body = await readJson<{ data: { summary: string; agreed: string[]; toDo: string[]; openQuestions: string[] } }>(
      response,
    );
    expect(body.data.summary).toContain("messages");

    const sent = JSON.stringify(lastPayload(spy));
    for (const name of ["Maya", "Leo", "Jordan", "Okafor", "Nair"]) expect(sent).not.toContain(name);
    expect(sent).toContain("the student");
    expect(count("messages")).toBe(before);
    expect(audits("thread_summary").map((row) => row.actor_id).sort()).toEqual(
      [ACCOUNTS.parent.id, ACCOUNTS.teacher.id].sort(),
    );
    spy.mockRestore();
  });
});
