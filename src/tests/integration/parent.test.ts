import { describe, expect, it } from "vitest";
import { GET as overview } from "@/app/api/parent/overview/route";
import { GET as childDetail } from "@/app/api/parent/children/[id]/route";
import { POST as reportAbsence } from "@/app/api/parent/absence/route";
import { POST as setConsent } from "@/app/api/parent/consent/route";
import { POST as explain } from "@/app/api/parent/explain/route";
import { GET as listMessages, POST as sendMessage } from "@/app/api/messages/route";
import { POST as messageAi } from "@/app/api/messages/ai/route";
import { POST as markRead } from "@/app/api/messages/[id]/read/route";
import { POST as startSession } from "@/app/api/tutor/sessions/route";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";

useTestDb();

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const SOFIA = { id: "stu_sofia", role: "student" as const };

describe("family overview", () => {
  it("lists only the parent's own children", async () => {
    const response = await overview(apiRequest("/api/parent/overview", { user: ACCOUNTS.parent }));
    expect(response.status).toBe(200);
    const body = await readJson<{
      children: { id: string; name: string; attendanceRate: number; consent: string }[];
      announcements: { id: string; translations: Record<string, unknown> }[];
      events: { id: string }[];
    }>(response);
    expect(body.children.map((child) => child.id)).toEqual(["stu_leo", "stu_maya"]);
    expect(body.children[0].attendanceRate).toBeGreaterThan(0.9);
    expect(body.children.every((child) => child.consent === "granted")).toBe(true);
    expect(body.announcements.length).toBeGreaterThanOrEqual(3);
    expect(body.announcements[0].translations).toHaveProperty("es");
    expect(body.events.length).toBeGreaterThan(0);
  });

  it("shows unread messages and pending absence reports", async () => {
    const response = await overview(apiRequest("/api/parent/overview", { user: ACCOUNTS.parent }));
    const body = await readJson<{ unreadMessages: number; pendingAbsenceReports: number }>(response);
    expect(body.unreadMessages).toBe(1);
    expect(body.pendingAbsenceReports).toBe(0);
  });

  it("refuses other roles", async () => {
    expect((await overview(apiRequest("/api/parent/overview", { user: ACCOUNTS.teacher }))).status).toBe(403);
  });
});

describe("child detail", () => {
  it("shows attendance, work, feedback and tutor activity for a linked child", async () => {
    const response = await childDetail(apiRequest("/api/parent/children/stu_maya", { user: ACCOUNTS.parent }), params("stu_maya"));
    expect(response.status).toBe(200);
    const body = await readJson<{
      child: { name: string };
      attendance: { summary: { total: number; rate: number }; recent: { status: string }[] };
      assignments: { id: string; feedback: string | null; feedbackStatus: string }[];
      tutor: { sessions: { id: string }[]; minutes7d: number };
      consent: string;
    }>(response);
    expect(body.child.name).toBe("Maya Lin");
    expect(body.attendance.summary.total).toBe(60);
    expect(body.attendance.recent).toHaveLength(20);
    expect(body.assignments.length).toBeGreaterThanOrEqual(6);
    // Approved feedback is visible; work that is not turned in has none.
    const approved = body.assignments.find((item) => item.id === "asg_frac_equiv");
    expect(approved?.feedback).toContain("Maya");
    expect(body.assignments.find((item) => item.id === "asg_frac_add")?.feedback).toBeNull();
    expect(body.tutor.sessions.map((session) => session.id)).toContain("ses_maya_1");
    expect(body.consent).toBe("granted");
  });

  it("returns 404 for a child of another family", async () => {
    const response = await childDetail(apiRequest("/api/parent/children/stu_maya", { user: ACCOUNTS.otherParent }), params("stu_maya"));
    expect(response.status).toBe(404);
  });
});

describe("absence reports", () => {
  it("records a report for a linked child", async () => {
    const response = await reportAbsence(
      apiRequest("/api/parent/absence", {
        method: "POST",
        user: ACCOUNTS.parent,
        body: { studentId: "stu_maya", date: "2026-12-21", reason: "Dentist appointment" },
      }),
    );
    expect(response.status).toBe(201);

    const detail = await childDetail(apiRequest("/api/parent/children/stu_maya", { user: ACCOUNTS.parent }), params("stu_maya"));
    const body = await readJson<{ absenceReports: { date: string; status: string }[] }>(detail);
    expect(body.absenceReports[0]).toMatchObject({ date: "2026-12-21", status: "pending" });
  });

  it("validates the date and the reason", async () => {
    const badDate = await reportAbsence(
      apiRequest("/api/parent/absence", { method: "POST", user: ACCOUNTS.parent, body: { studentId: "stu_maya", date: "2026-13-40", reason: "x" } }),
    );
    expect(badDate.status).toBe(400);
    const noReason = await reportAbsence(
      apiRequest("/api/parent/absence", { method: "POST", user: ACCOUNTS.parent, body: { studentId: "stu_maya", date: "2026-12-21", reason: "" } }),
    );
    expect(noReason.status).toBe(400);
  });

  it("refuses a child of another family", async () => {
    const response = await reportAbsence(
      apiRequest("/api/parent/absence", { method: "POST", user: ACCOUNTS.otherParent, body: { studentId: "stu_maya", date: "2026-12-21", reason: "x" } }),
    );
    expect(response.status).toBe(403);
  });
});

describe("consent for the AI tutor", () => {
  async function canStart(): Promise<Response> {
    return startSession(apiRequest("/api/tutor/sessions", { method: "POST", body: { spaceId: "spc_g4math" }, user: SOFIA }));
  }

  it("revoking consent blocks the study partner, and granting it restores access", async () => {
    expect((await canStart()).status).toBe(201);

    const revoked = await setConsent(
      apiRequest("/api/parent/consent", { method: "POST", user: ACCOUNTS.otherParent, body: { studentId: "stu_sofia", granted: false } }),
    );
    expect(revoked.status).toBe(200);
    const blocked = await canStart();
    expect(blocked.status).toBe(403);
    expect((await readJson<{ error: { code: string } }>(blocked)).error.code).toBe("consent_required");

    await setConsent(
      apiRequest("/api/parent/consent", { method: "POST", user: ACCOUNTS.otherParent, body: { studentId: "stu_sofia", granted: true } }),
    );
    expect((await canStart()).status).toBe(201);

    const row = getDb().prepare("SELECT status, updated_by FROM consents WHERE student_id = 'stu_sofia'").get() as {
      status: string;
      updated_by: string;
    };
    expect(row).toMatchObject({ status: "granted", updated_by: "par_rosa" });
  });

  it("cannot be changed by a parent of another family", async () => {
    const response = await setConsent(
      apiRequest("/api/parent/consent", { method: "POST", user: ACCOUNTS.parent, body: { studentId: "stu_sofia", granted: false } }),
    );
    expect(response.status).toBe(403);
  });
});

describe("plain-language explanation", () => {
  it("explains a school term in the family's language", async () => {
    const response = await explain(
      apiRequest("/api/parent/explain", {
        method: "POST",
        user: ACCOUNTS.otherParent,
        body: { text: "Your child has a formative assessment on Friday." },
      }),
    );
    expect(response.status).toBe(200);
    const body = await readJson<{ data: { explanation: string; examples: string[]; questionsToAsk: string[] } }>(response);
    expect(body.data.explanation).toMatch(/no es una calificación/i);
    expect(body.data.examples.length).toBeGreaterThan(0);
    expect(body.data.questionsToAsk.length).toBeGreaterThan(0);
  });

  it("says so when it cannot explain the text", async () => {
    const response = await explain(
      apiRequest("/api/parent/explain", { method: "POST", user: ACCOUNTS.parent, body: { text: "The bus leaves at four." } }),
    );
    expect(response.status).toBe(200);
    const body = await readJson<{ data: { explanation: string } }>(response);
    expect(body.data.explanation).toContain("cannot explain");
  });

  it("requires text", async () => {
    const response = await explain(apiRequest("/api/parent/explain", { method: "POST", user: ACCOUNTS.parent, body: { text: "" } }));
    expect(response.status).toBe(400);
  });
});

describe("family messages", () => {
  it("lists the parent's messages with the other person's name", async () => {
    const response = await listMessages(apiRequest("/api/messages", { user: ACCOUNTS.parent }));
    expect(response.status).toBe(200);
    const body = await readJson<{
      messages: { id: string; senderName: string; isOwn: boolean; studentName: string | null }[];
      contacts: { id: string; studentId: string | null }[];
    }>(response);
    expect(body.messages.length).toBe(3);
    expect(body.messages.every((message) => message.senderName.length > 0)).toBe(true);
    expect(body.messages.some((message) => message.isOwn)).toBe(true);
    expect(body.contacts.map((contact) => contact.id)).toContain("tch_okafor");
    expect(body.contacts.every((contact) => contact.studentId !== null)).toBe(true);
  });

  it("lets a parent message a teacher of their own child", async () => {
    const response = await sendMessage(
      apiRequest("/api/messages", {
        method: "POST",
        user: ACCOUNTS.parent,
        body: { recipientId: "tch_okafor", studentId: "stu_maya", subject: "Question", body: "Could we meet next week?" },
      }),
    );
    expect(response.status).toBe(201);
  });

  it("refuses a teacher who does not teach that child", async () => {
    const response = await sendMessage(
      apiRequest("/api/messages", {
        method: "POST",
        user: ACCOUNTS.parent,
        body: { recipientId: "tch_becker", studentId: "stu_maya", subject: "Question", body: "Hello" },
      }),
    );
    expect(response.status).toBe(403);
  });

  it("refuses another family's child", async () => {
    const response = await sendMessage(
      apiRequest("/api/messages", {
        method: "POST",
        user: ACCOUNTS.otherParent,
        body: { recipientId: "tch_okafor", studentId: "stu_maya", subject: "Question", body: "Hello" },
      }),
    );
    expect(response.status).toBe(403);
  });

  it("lets a teacher message the parent of one of their students", async () => {
    const ok = await sendMessage(
      apiRequest("/api/messages", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { recipientId: "par_jordan", studentId: "stu_maya", subject: "Maths", body: "Maya is doing well." },
      }),
    );
    expect(ok.status).toBe(201);
    const wrong = await sendMessage(
      apiRequest("/api/messages", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { recipientId: "par_jordan", studentId: "stu_leo", subject: "Maths", body: "Hello" },
      }),
    );
    expect(wrong.status).toBe(403);
  });

  it("stores a translation next to the original", async () => {
    const response = await sendMessage(
      apiRequest("/api/messages", {
        method: "POST",
        user: { id: "tch_okafor", role: "teacher" },
        body: {
          recipientId: "par_rosa",
          studentId: "stu_sofia",
          subject: "Science",
          body: "Sofia did well in science today.",
          translatedBody: "A Sofia le fue bien en ciencias hoy.",
          targetLocale: "es",
          aiAssisted: true,
        },
      }),
    );
    expect(response.status).toBe(201);
    const row = getDb()
      .prepare("SELECT body, translated_body, target_locale, ai_assisted FROM messages ORDER BY created_at DESC LIMIT 1")
      .get() as { body: string; translated_body: string; target_locale: string; ai_assisted: number };
    expect(row).toMatchObject({
      body: "Sofia did well in science today.",
      translated_body: "A Sofia le fue bien en ciencias hoy.",
      target_locale: "es",
      ai_assisted: 1,
    });
  });

  it("marks a message as read once", async () => {
    // fam_5 is the one unread message in Jordan's inbox.
    const first = await markRead(apiRequest("/api/messages/fam_5/read", { method: "POST", user: ACCOUNTS.parent }), params("fam_5"));
    expect(first.status).toBe(200);
    const second = await markRead(apiRequest("/api/messages/fam_5/read", { method: "POST", user: ACCOUNTS.parent }), params("fam_5"));
    expect(second.status).toBe(404);
  });
});

describe("AI help for messages", () => {
  it("improves a draft and lists what changed", async () => {
    const response = await messageAi(
      apiRequest("/api/messages/ai", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { action: "improve", text: "Please be advised that we will utilize the time prior to the break in order to review fractions." },
      }),
    );
    expect(response.status).toBe(200);
    const body = await readJson<{ data: { text: string; changes: string[] } }>(response);
    expect(body.data.text).toMatch(/^Hello,/);
    expect(body.data.text).toContain("use the time before the break to review fractions");
    expect(body.data.text).toContain("Please reply");
    expect(body.data.changes.length).toBeGreaterThan(0);
  });

  it("translates a known message and says when it cannot", async () => {
    const known = await messageAi(
      apiRequest("/api/messages/ai", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: {
          action: "translate",
          targetLocale: "es",
          text: "Good morning. Sofia has been absent three days this month. Please let us know if she is unwell, and we will send the work home.",
        },
      }),
    );
    const knownBody = await readJson<{ data: { text: string; available: boolean; machine: true } }>(known);
    expect(knownBody.data.available).toBe(true);
    expect(knownBody.data.machine).toBe(true);
    expect(knownBody.data.text).toContain("Buenos días");

    const unknown = await messageAi(
      apiRequest("/api/messages/ai", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { action: "translate", targetLocale: "zh", text: "An arbitrary sentence the phrasebook does not hold." },
      }),
    );
    const unknownBody = await readJson<{ data: { text: string; available: boolean } }>(unknown);
    expect(unknownBody.data.available).toBe(false);
    expect(unknownBody.data.text).toBe("");
  });

  it("validates the request", async () => {
    const noText = await messageAi(apiRequest("/api/messages/ai", { method: "POST", user: ACCOUNTS.teacher, body: { action: "improve", text: "" } }));
    expect(noText.status).toBe(400);
    const noLocale = await messageAi(
      apiRequest("/api/messages/ai", { method: "POST", user: ACCOUNTS.teacher, body: { action: "translate", text: "Hello" } }),
    );
    expect(noLocale.status).toBe(400);
    const badAction = await messageAi(
      apiRequest("/api/messages/ai", { method: "POST", user: ACCOUNTS.teacher, body: { action: "rewrite", text: "Hello" } }),
    );
    expect(badAction.status).toBe(400);
  });
});
