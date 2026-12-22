import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as replyDraft } from "@/app/api/messages/[id]/reply-draft/route";
import { POST as goodNews } from "@/app/api/teacher/ai/good-news/route";
import { POST as formDraft } from "@/app/api/forms/ai/draft/route";
import { POST as formSummary } from "@/app/api/forms/[id]/summary/route";
import { demoProvider } from "@/lib/ai/providers/demo";
import { resetAiRateLimit } from "@/lib/ai-route";
import { getDb } from "@/lib/db/connection";
import { addDays, todayInZone } from "@/lib/domain/dates";
import { getSchool } from "@/lib/services/school";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { Role } from "@/lib/types";

/**
 * The four family features, through their routes: who is turned away, what
 * reaches the provider, what comes back, the audit row, and that nothing is
 * saved, sent or created.
 */

useTestDb();

type Account = { id: string; role: Role } | null;

const params = (id: string) => ({ params: Promise.resolve({ id }) });

const draftReply = (messageId: string, body: Record<string, unknown>, user: Account = ACCOUNTS.teacher) =>
  replyDraft(
    apiRequest(`/api/messages/${messageId}/reply-draft`, { method: "POST", body, user: user ?? undefined }),
    params(messageId),
  );

const draftGoodNews = (body: Record<string, unknown>, user: Account = ACCOUNTS.teacher) =>
  goodNews(apiRequest("/api/teacher/ai/good-news", { method: "POST", body, user: user ?? undefined }));

const draftForm = (body: Record<string, unknown>, user: Account = ACCOUNTS.teacher) =>
  formDraft(apiRequest("/api/forms/ai/draft", { method: "POST", body, user: user ?? undefined }));

const summarise = (formId: string, user: Account = ACCOUNTS.leader) =>
  formSummary(
    apiRequest(`/api/forms/${formId}/summary`, { method: "POST", user: user ?? undefined }),
    params(formId),
  );

const count = (table: "messages" | "forms" | "form_responses"): number =>
  (getDb().prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

function auditRows(feature: string): { actor_id: string; actor_role: string; provider: string; status: string }[] {
  return getDb()
    .prepare("SELECT actor_id, actor_role, provider, status FROM ai_audit_log WHERE feature = ? ORDER BY created_at")
    .all(feature) as unknown as { actor_id: string; actor_role: string; provider: string; status: string }[];
}

/** The payload the offline provider was last asked to work on. */
function lastPayload(spy: ReturnType<typeof vi.spyOn>): Record<string, unknown> {
  const call = spy.mock.calls.at(-1);
  expect(call, "the provider was not called").toBeDefined();
  return call![1] as Record<string, unknown>;
}

let spy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  resetAiRateLimit();
  spy = vi.spyOn(demoProvider, "runTool");
});

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * A Spanish-speaking parent of a child the demo teacher teaches, and a
 * message from her with a phone number and both names in it.
 */
function insertMessage(): void {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO users (id, school_id, sourced_id, email, password_hash, name, role, grade_level, locale, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    "par_test",
    "sch_maple",
    "sis-par_test",
    "rosa.test@example.com",
    "x",
    "Rosa Martinez",
    "parent",
    null,
    "es",
    now,
  );
  db.prepare("INSERT INTO guardian_links (parent_id, student_id, relationship, is_primary) VALUES (?, ?, ?, 1)").run(
    "par_test",
    "stu_maya",
    "Parent",
  );
  db.prepare(
    `INSERT INTO messages (id, school_id, sender_id, recipient_id, student_id, subject, body, translated_body, source_locale, target_locale, ai_assisted, read_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    "fam_test",
    "sch_maple",
    "par_test",
    "tch_rivera",
    "stu_maya",
    "Re: Maya's attendance",
    "Hola, llámeme al 555-0142. Maya Lin ya está mejor. Mi nombre es Rosa Martinez.",
    null,
    "es",
    null,
    0,
    null,
    now,
  );
}

describe("reply from rough notes", () => {
  it("is for the teacher who received the message", async () => {
    insertMessage();
    const notes = { notes: "she is better and will be back on Monday" };
    // Rosa Martinez is the parent of a child in the demo teacher's class.
    expect((await draftReply("fam_test", notes, null)).status).toBe(401);
    expect((await draftReply("fam_test", notes, ACCOUNTS.student)).status).toBe(403);
    expect((await draftReply("fam_test", notes, ACCOUNTS.parent)).status).toBe(403);
    expect((await draftReply("fam_test", notes, ACCOUNTS.leader)).status).toBe(403);
    // The teacher sent this one, so there is nothing to reply to.
    expect((await draftReply("fam_3", notes)).status).toBe(403);
    // A message between two other people is reported as missing.
    expect((await draftReply("fam_2", notes)).status).toBe(404);
    expect((await draftReply("fam_test", notes)).status).toBe(200);
  });

  it("needs notes to work from", async () => {
    insertMessage();
    expect((await draftReply("fam_test", { notes: "ok" })).status).toBe(400);
    expect((await draftReply("fam_test", {})).status).toBe(400);
  });

  it("drafts a reply in the family's language, addressed to the sender", async () => {
    insertMessage();
    const response = await draftReply("fam_test", {
      notes: "Maya Lin will be back on Monday. I will send the work she missed.",
    });
    const body = await readJson<{
      data: { subject: string; body: string; changes: string[] };
      recipientId: string;
      studentId: string | null;
      locale: string;
      provider: string;
      fallback: boolean;
    }>(response);
    expect(body.provider).toBe("demo");
    expect(body.fallback).toBe(false);
    expect(body.recipientId).toBe("par_test");
    expect(body.studentId).toBe("stu_maya");
    expect(body.locale).toBe("es");
    expect(body.data.subject).toBe("Re: Maya's attendance");
    expect(body.data.body).toContain("Hola:");
    expect(body.data.body).toContain("Maya will be back on Monday.");
    expect(body.data.changes.length).toBeGreaterThan(0);
    // Neither a name of the parent, a surname of the child, nor a phone number is in the draft.
    const draft = JSON.stringify(body.data);
    expect(draft).not.toContain("Martinez");
    expect(draft).not.toContain("Rosa");
    expect(draft).not.toContain("Lin");
    expect(draft).not.toContain("555-0142");

    expect(auditRows("reply_draft")).toEqual([
      { actor_id: "tch_rivera", actor_role: "teacher", provider: "demo", status: "ok" },
    ]);
  });

  it("sends the message and the notes with personal details and names removed", async () => {
    insertMessage();
    await draftReply("fam_test", { notes: "Maya Lin will be back on Monday. I will send the work she missed." });
    const payload = lastPayload(spy);
    expect(Object.keys(payload).sort()).toEqual([
      "childFirstName",
      "language",
      "notes",
      "receivedMessage",
      "receivedSubject",
      "teacherName",
    ]);
    expect(payload.language).toBe("es");
    expect(payload.childFirstName).toBe("Maya");
    expect(payload.teacherName).toBe("Elena Rivera");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("555-0142");
    expect(sent).not.toContain("Rosa");
    expect(sent).not.toContain("Martinez");
    expect(sent).not.toContain("Lin");
    expect(payload.receivedMessage).toContain("[phone number]");
    expect(payload.notes).toContain("Maya will be back on Monday.");
  });

  it("sends nothing", async () => {
    insertMessage();
    const before = count("messages");
    await draftReply("fam_test", { notes: "she is better and will be back on Monday" });
    expect(count("messages")).toBe(before);
  });
});

describe("good news message", () => {
  it("is for the teacher of the student, writing to the student's parent or guardian", async () => {
    const body = { studentId: "stu_maya", recipientId: "par_jordan" };
    expect((await draftGoodNews(body, null)).status).toBe(401);
    expect((await draftGoodNews(body, ACCOUNTS.student)).status).toBe(403);
    expect((await draftGoodNews(body, ACCOUNTS.parent)).status).toBe(403);
    expect((await draftGoodNews(body, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's student is reported as missing, so nothing about them leaks.
    expect((await draftGoodNews({ studentId: "stu_leo", recipientId: "par_jordan" })).status).toBe(404);
    // A parent who is not this child's guardian.
    expect((await draftGoodNews({ studentId: "stu_maya", recipientId: "par_rosa" })).status).toBe(403);
    expect((await draftGoodNews(body)).status).toBe(200);
  });

  it("drafts from the positive facts in the record and returns them beside the draft", async () => {
    const response = await draftGoodNews({ studentId: "stu_maya", recipientId: "par_jordan" });
    const body = await readJson<{
      data: { subject: string; body: string };
      facts: { kind: string; comments?: string[]; count?: number; minutes?: number; days?: number }[];
      locale: string;
      provider: string;
      fallback: boolean;
    }>(response);
    expect(body.provider).toBe("demo");
    expect(body.locale).toBe("en");
    expect(body.data.subject).toBe("Good news about Maya");
    expect(body.data.body).toContain("Hello Jordan,");
    expect(body.data.body).toContain("Maya");

    const db = getDb();
    const onTime = (
      db
        .prepare(
          `SELECT COUNT(*) AS n FROM submissions s JOIN assignments a ON a.id = s.assignment_id
           JOIN classes c ON c.id = a.class_id
           WHERE s.student_id = 'stu_maya' AND c.teacher_id = 'tch_rivera' AND s.submitted_at IS NOT NULL
             AND substr(s.submitted_at, 1, 10) <= a.due_date`,
        )
        .get() as { n: number }
    ).n;
    const today = todayInZone(getSchool("sch_maple").timezone);
    const present = (
      db
        .prepare(
          "SELECT COUNT(*) AS n FROM attendance WHERE student_id = 'stu_maya' AND status = 'present' AND date >= ? AND date <= ?",
        )
        .get(addDays(today, -30), today) as { n: number }
    ).n;
    const feedback = body.facts.find((fact) => fact.kind === "feedback");
    expect(feedback?.comments).toHaveLength(2);
    expect(body.facts.find((fact) => fact.kind === "on_time_work")?.count).toBe(onTime);
    expect(body.facts.find((fact) => fact.kind === "study_partner_minutes")?.minutes).toBe(9);
    expect(body.facts.find((fact) => fact.kind === "days_present")?.days).toBe(present);
    expect(present).toBeGreaterThan(0);
    // Every sentence of the draft is a fact: no label, no comparison, no score.
    expect(body.data.body).not.toContain("Lin");
    expect(body.data.body).not.toMatch(/score|grade|risk|behaviou?r|best|always|never/i);

    expect(auditRows("good_news")).toEqual([
      { actor_id: "tch_rivera", actor_role: "teacher", provider: "demo", status: "ok" },
    ]);
  });

  it("sends first names, the language and the facts, and nothing else", async () => {
    await draftGoodNews({ studentId: "stu_maya", recipientId: "par_jordan" });
    const payload = lastPayload(spy);
    expect(Object.keys(payload).sort()).toEqual(["childFirstName", "facts", "locale", "parentName", "teacherName"]);
    expect(payload.parentName).toBe("Jordan");
    expect(payload.childFirstName).toBe("Maya");
    expect(payload.locale).toBe("en");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Lin");
    expect(sent).not.toMatch(/score|risk|behaviou?r|incident/i);
  });

  it("has nothing to draft when the record holds no positive fact", async () => {
    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(
      "INSERT INTO users (id, school_id, sourced_id, email, password_hash, name, role, grade_level, locale, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).run("stu_new", "sch_maple", "sis-stu_new", "nora.bell@maplegrove.edu", "x", "Nora Bell", "student", 5, "en", now);
    db.prepare("INSERT INTO enrollments (class_id, student_id) VALUES (?, ?)").run("cls_g5math", "stu_new");
    db.prepare("INSERT INTO guardian_links (parent_id, student_id, relationship, is_primary) VALUES (?, ?, ?, 1)").run(
      "par_jordan",
      "stu_new",
      "Parent",
    );

    const calls = spy.mock.calls.length;
    const response = await draftGoodNews({ studentId: "stu_new", recipientId: "par_jordan" });
    expect(response.status).toBe(400);
    const body = await readJson<{ error: { code: string; message: string } }>(response);
    expect(body.error.message).toMatch(/nothing positive/i);
    // No praise was invented, so the provider was never asked.
    expect(spy.mock.calls.length).toBe(calls);
  });

  it("sends nothing", async () => {
    const before = count("messages");
    await draftGoodNews({ studentId: "stu_maya", recipientId: "par_jordan" });
    expect(count("messages")).toBe(before);
  });
});

describe("form draft", () => {
  it("is for a teacher or a leader", async () => {
    const body = { prompt: "a field trip to the science museum, with consent and an emergency number" };
    expect((await draftForm(body, null)).status).toBe(401);
    expect((await draftForm(body, ACCOUNTS.student)).status).toBe(403);
    expect((await draftForm(body, ACCOUNTS.parent)).status).toBe(403);
    expect((await draftForm(body, ACCOUNTS.teacher)).status).toBe(200);
    expect((await draftForm(body, ACCOUNTS.leader)).status).toBe(200);
  });

  it("needs a description to work from", async () => {
    expect((await draftForm({ prompt: "trip" })).status).toBe(400);
    expect((await draftForm({})).status).toBe(400);
  });

  it("drafts a title, a description and fields, and creates nothing", async () => {
    const before = count("forms");
    const response = await draftForm({
      prompt: "a field trip to the science museum, with consent, an emergency number and a lunch choice",
    });
    const body = await readJson<{
      data: { title: string; description: string; teacherNote: string };
      fields: { label: string; type: string; required: boolean }[];
      provider: string;
      fallback: boolean;
    }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.title).toBe("Field trip to the science museum");
    expect(body.data.description).toContain("the families of one class");
    expect(body.fields).toEqual([
      { label: "I give permission for my child to take part.", type: "checkbox", required: true },
      { label: "Emergency phone number", type: "text", required: true },
      { label: "Lunch choice", type: "text", required: false },
      { label: "Food allergies or dietary needs", type: "text", required: false },
    ]);
    expect(count("forms")).toBe(before);

    const payload = lastPayload(spy);
    expect(Object.keys(payload).sort()).toEqual(["audience", "prompt"]);
    expect(payload.audience).toBe("the families of one class");
    expect(auditRows("form_draft")).toEqual([
      { actor_id: "tch_rivera", actor_role: "teacher", provider: "demo", status: "ok" },
    ]);
  });

  it("holds the fields to what a form may hold", async () => {
    const response = await draftForm({
      prompt: [
        "the summer fair",
        "consent",
        "an emergency number",
        "a lunch choice",
        "medical needs",
        "who will collect your child",
        "photos",
        "the fee",
        "what to bring",
        "anything else",
        "the family's favourite song",
        "a second phone number",
      ].join(", with "),
    });
    const body = await readJson<{ fields: { label: string }[] }>(response);
    expect(body.fields.length).toBeLessThanOrEqual(10);
    for (const field of body.fields) expect(field.label.length).toBeLessThanOrEqual(200);
  });
});

describe("form responses summary", () => {
  function insertResponse(
    id: string,
    studentId: string,
    parentId: string,
    answers: Record<string, string | boolean>,
  ): void {
    getDb()
      .prepare(
        "INSERT INTO form_responses (id, form_id, student_id, parent_id, answers_json, signed_name, signed_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .run(id, "form_seed_trip", studentId, parentId, JSON.stringify(answers), "A Parent", new Date().toISOString());
  }

  it("is for the staff who may see the form", async () => {
    expect((await summarise("form_seed_trip", null)).status).toBe(401);
    expect((await summarise("form_seed_trip", ACCOUNTS.student)).status).toBe(403);
    expect((await summarise("form_seed_trip", ACCOUNTS.parent)).status).toBe(403);
    // The trip slip belongs to the leader: a teacher is told it does not exist.
    expect((await summarise("form_seed_trip", ACCOUNTS.teacher)).status).toBe(404);
    expect((await summarise("form_seed_trip", ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await summarise("form_missing", ACCOUNTS.leader)).status).toBe(404);
    expect((await summarise("form_seed_trip", ACCOUNTS.leader)).status).toBe(200);
  });

  it("says there is nothing to summarise when no family has written an answer", async () => {
    // The teacher's own class form has a tick box and a text field, and no response yet.
    const response = await summarise("form_seed_class", ACCOUNTS.teacher);
    expect(response.status).toBe(400);
    const body = await readJson<{ error: { message: string } }>(response);
    expect(body.error.message).toMatch(/no written answers/i);
  });

  it("groups the written answers into themes, with no name in what is sent", async () => {
    insertResponse("fres_test_1", "stu_noah", "par_kenji", {
      f1: "Noah Kim is allergic to peanuts. Call Sofia Martinez on 555-0199.",
      f2: true,
    });
    insertResponse("fres_test_2", "stu_ibrahim", "par_fatou", { f1: "Thank you for organising this.", f2: true });
    insertResponse("fres_test_3", "stu_zara", "par_amina", { f1: "What should my child wear?", f2: false });

    const before = count("form_responses");
    const response = await summarise("form_seed_trip", ACCOUNTS.leader);
    const body = await readJson<{
      data: { overview: string; themes: { theme: string; count: number; examples: string[] }[]; followUp: string[] };
      responses: number;
      answers: number;
      provider: string;
      fallback: boolean;
    }>(response);
    expect(body.provider).toBe("demo");
    expect(body.responses).toBe(4);
    expect(body.answers).toBe(4);
    const themes = body.data.themes.map((theme) => theme.theme);
    expect(themes).toContain("Contact and emergency details");
    expect(themes).toContain("Health, allergies and diet");
    expect(themes).toContain("Thanks and positive comments");
    expect(themes).toContain("Questions about the form");
    expect(body.data.followUp.length).toBeGreaterThan(0);

    const payload = lastPayload(spy);
    expect(Object.keys(payload).sort()).toEqual([
      "answers",
      "checkboxCounts",
      "description",
      "fields",
      "title",
    ]);
    expect(payload.checkboxCounts).toEqual([
      { label: "I give permission for my child to take part in this trip.", ticked: 3, answered: 4 },
    ]);
    const sent = JSON.stringify(payload);
    for (const name of ["Noah", "Kim", "Sofia", "Martinez", "Rosa", "Fatou", "Ibrahim", "Zara", "Amina"]) {
      expect(sent).not.toContain(name);
    }
    expect(sent).not.toContain("555-0142");
    expect(sent).not.toContain("555-0199");
    expect(sent).not.toContain("A Parent");
    expect(JSON.stringify(body.data)).not.toContain("Noah");

    expect(count("form_responses")).toBe(before);
    expect(auditRows("form_summary")).toEqual([
      { actor_id: "ldr_chen", actor_role: "leader", provider: "demo", status: "ok" },
    ]);
  });

  it("lets a teacher summarise their own form", async () => {
    getDb()
      .prepare(
        "INSERT INTO form_responses (id, form_id, student_id, parent_id, answers_json, signed_name, signed_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .run(
        "fres_test_class",
        "form_seed_class",
        "stu_maya",
        "par_jordan",
        JSON.stringify({ f1: true, f2: "Maya needs a break from screens." }),
        "Jordan Lin",
        new Date().toISOString(),
      );
    const response = await summarise("form_seed_class", ACCOUNTS.teacher);
    expect(response.status).toBe(200);
    const payload = lastPayload(spy);
    expect(payload.answers).toEqual(["[name] needs a break from screens."]);
    expect(payload.checkboxCounts).toEqual([{ label: "May your child use a classroom tablet?", ticked: 1, answered: 1 }]);
  });
});
