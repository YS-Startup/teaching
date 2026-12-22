import { describe, expect, it } from "vitest";
import { POST as sessionSummary } from "@/app/api/tutor/sessions/[id]/summary/route";
import { POST as assignmentReport } from "@/app/api/teacher/assignments/[id]/report/route";
import { POST as feedbackCheck } from "@/app/api/teacher/submissions/[id]/feedback/check/route";
import { POST as checkIn } from "@/app/api/teacher/ai/check-in/route";
import { POST as childSummary } from "@/app/api/parent/children/[id]/summary/route";
import { POST as translateMessage } from "@/app/api/messages/[id]/translate/route";
import { POST as differentiate } from "@/app/api/teacher/ai/differentiate/route";
import { POST as supportPlan } from "@/app/api/leader/ai/support-plan/route";
import { POST as startSession } from "@/app/api/tutor/sessions/route";
import { POST as sendMessage } from "@/app/api/tutor/sessions/[id]/messages/route";
import { POST as endSession } from "@/app/api/tutor/sessions/[id]/end/route";
import { POST as sendFamilyMessage } from "@/app/api/messages/route";
import { findUserById } from "@/lib/auth/user";
import { getDb } from "@/lib/db/connection";
import { addDays, todayInZone } from "@/lib/domain/dates";
import { scoreSubmission } from "@/lib/domain/grades";
import { listMessages } from "@/lib/services/messages";
import { getSchool } from "@/lib/services/school";
import { getSchoolSignals } from "@/lib/services/signals";
import { createAssignment } from "@/lib/services/teacher";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { Question, Role, User } from "@/lib/types";

useTestDb();

const BECKER = { id: "tch_becker", role: "teacher" as Role };
const params = (id: string) => ({ params: Promise.resolve({ id }) });

function auditRows(feature: string): { status: string; provider: string; flags: string[] }[] {
  const rows = getDb()
    .prepare("SELECT status, provider, flags_json FROM ai_audit_log WHERE feature = ? ORDER BY created_at DESC")
    .all(feature) as unknown as { status: string; provider: string; flags_json: string }[];
  return rows.map((row) => ({ status: row.status, provider: row.provider, flags: JSON.parse(row.flags_json) as string[] }));
}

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

function recaps(sessionId: string): { content: string; meta: Record<string, unknown> }[] {
  const rows = getDb()
    .prepare("SELECT content, meta_json FROM tutor_messages WHERE session_id = ? AND role = 'tutor'")
    .all(sessionId) as unknown as { content: string; meta_json: string }[];
  return rows
    .map((row) => ({ content: row.content, meta: JSON.parse(row.meta_json) as Record<string, unknown> }))
    .filter((row) => row.meta.recap === true);
}

describe("session summary for the teacher", () => {
  const summarise = (id: string, user: { id: string; role: Role } | null) =>
    sessionSummary(apiRequest(`/api/tutor/sessions/${id}/summary`, { method: "POST", user: user ?? undefined }), params(id));

  it("is for the teacher of the class and a leader, and nobody else", async () => {
    expect((await summarise("ses_maya_1", null)).status).toBe(401);
    expect((await summarise("ses_maya_1", ACCOUNTS.student)).status).toBe(403);
    expect((await summarise("ses_maya_1", ACCOUNTS.parent)).status).toBe(403);
    // Another teacher's class.
    expect((await summarise("ses_maya_1", ACCOUNTS.otherTeacher)).status).toBe(403);
    expect((await summarise("ses_maya_1", ACCOUNTS.teacher)).status).toBe(200);
    expect((await summarise("ses_maya_1", ACCOUNTS.leader)).status).toBe(200);
  });

  it("says what the student did, from the session's own record", async () => {
    const response = await summarise("ses_maya_1", ACCOUNTS.teacher);
    const body = await readJson<{ data: { overview: string; strengths: string[]; aiUse: string; nextStep: string } }>(response);
    expect(body.data.overview).toBe(
      "Maya worked on adding fractions with unlike denominators for 14 minutes and sent 3 messages.",
    );
    expect(body.data.strengths).toContain("Worked out 1 problem correctly after hints.");
    expect(body.data.aiUse).toContain("Asked for the answer 1 time.");
    expect(body.data.nextStep).toContain("Maya");
    expect(auditRows("session_summary")[0]).toMatchObject({ status: "ok", provider: "demo" });
  });

  it("needs a message from the student to summarise", async () => {
    expect((await summarise("ses_mateo_1", ACCOUNTS.teacher)).status).toBe(400);
    expect((await summarise("ses_missing", ACCOUNTS.teacher)).status).toBe(404);
  });
});

describe("assignment report", () => {
  const report = (id: string, user: { id: string; role: Role } | null) =>
    assignmentReport(apiRequest(`/api/teacher/assignments/${id}/report`, { method: "POST", user: user ?? undefined }), params(id));

  it("is for the teacher of the class only", async () => {
    expect((await report("asg_frac_equiv", null)).status).toBe(401);
    expect((await report("asg_frac_equiv", ACCOUNTS.parent)).status).toBe(403);
    expect((await report("asg_frac_equiv", ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's class: reported as missing, so nothing about it leaks.
    expect((await report("asg_linear", ACCOUNTS.teacher)).status).toBe(404);
    expect((await report("asg_frac_equiv", ACCOUNTS.teacher)).status).toBe(200);
  });

  it("names no student in the draft, and lists the students to check in with by a fixed rule", async () => {
    const response = await report("asg_frac_equiv", ACCOUNTS.teacher);
    const body = await readJson<{
      data: { overview: string; gaps: { question: string }[] };
      students: { studentId: string; name: string; correct: number; total: number }[];
      submitted: number;
      assigned: number;
    }>(response);
    expect(body.assigned).toBeGreaterThan(body.submitted - 1);
    expect(body.data.overview).toContain(`${body.submitted} of ${body.assigned} students`);

    // The draft has no student name in it.
    const names = getDb()
      .prepare("SELECT name FROM users WHERE role = 'student'")
      .all() as unknown as { name: string }[];
    for (const { name } of names) {
      expect(JSON.stringify(body.data)).not.toContain(name);
    }

    // The list is every turned-in student under 60% on the items a rule can score.
    const expected = (
      getDb()
        .prepare(
          `SELECT s.student_id, s.answers_json, a.questions_json FROM submissions s
           JOIN assignments a ON a.id = s.assignment_id
           WHERE s.assignment_id = 'asg_frac_equiv' AND s.status != 'assigned'`,
        )
        .all() as unknown as { student_id: string; answers_json: string; questions_json: string }[]
    )
      .map((row) => {
        const result = scoreSubmission(
          JSON.parse(row.questions_json) as Question[],
          JSON.parse(row.answers_json) as Record<string, string>,
        );
        const judged = result.breakdown.filter((item) => item.correct !== null);
        const correct = judged.filter((item) => item.correct).reduce((sum, item) => sum + item.earned, 0);
        const total = judged.reduce((sum, item) => sum + item.possible, 0);
        return { studentId: row.student_id, correct, total, share: total === 0 ? 1 : correct / total };
      })
      .filter((row) => row.share < 0.6)
      .map((row) => row.studentId)
      .sort();
    expect(body.students.map((student) => student.studentId).sort()).toEqual(expected);
    for (const student of body.students) {
      expect(student.correct / student.total).toBeLessThan(0.6);
    }
    expect(auditRows("assignment_report")[0]).toMatchObject({ status: "ok" });
  });

  it("needs work turned in", async () => {
    const teacher = findUserById(ACCOUNTS.teacher.id) as User;
    const { id } = createAssignment(teacher, {
      classId: "cls_g5math",
      title: "New quiz",
      description: "",
      dueDate: "2027-01-15",
      questions: [
        { id: "q1", type: "multiple_choice", prompt: "What is 1 + 1?", points: 1, options: ["2", "3"], correctIndex: 0 },
      ],
      rubric: [],
      status: "published",
      aiGenerated: false,
    });
    const response = await report(id, ACCOUNTS.teacher);
    expect(response.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(response)).error.message).toContain("turned in");
  });
});

describe("feedback check", () => {
  const submissionId = "sub_asg_frac_equiv_stu_maya";
  const check = (feedback: string, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
    feedbackCheck(
      apiRequest(`/api/teacher/submissions/${submissionId}/feedback/check`, { method: "POST", body: { feedback }, user: user ?? undefined }),
      params(submissionId),
    );

  it("is for the teacher of the class only", async () => {
    expect((await check("Maya showed each step.", null)).status).toBe(401);
    expect((await check("Maya showed each step.", ACCOUNTS.student)).status).toBe(403);
    expect((await check("Maya showed each step.", ACCOUNTS.otherTeacher)).status).toBe(403);
    expect((await check("Maya showed each step.")).status).toBe(200);
  });

  it("flags wording that describes the student, and offers a revision", async () => {
    const response = await check("Maya is careless and always rushes. She failed to show her working.");
    const body = await readJson<{ data: { flags: { kind: string; phrase: string }[]; revised: string; alignment: string } }>(response);
    expect(body.data.flags.map((flag) => flag.kind)).toEqual(["deficit_language", "deficit_language", "absolute"]);
    expect(body.data.flags.map((flag) => flag.phrase)).toEqual(["careless", "failed to", "always"]);
    expect(body.data.revised).toBe("Maya is [careless] and often rushes. She has not yet shown her working.");
    expect(body.data.alignment).toContain("for the teacher to judge");
    expect(auditRows("feedback_check")[0].flags).toEqual(["deficit_language", "absolute"]);
  });

  it("leaves a comment that describes the work, and never changes what is stored", async () => {
    const before = getDb().prepare("SELECT feedback, feedback_status FROM submissions WHERE id = ?").get(submissionId);
    const comment = "Maya showed a good understanding of equivalent fractions. Next step: explain each step in your own words.";
    const body = await readJson<{ data: { flags: unknown[]; revised: string } }>(await check(comment));
    expect(body.data.flags).toEqual([]);
    expect(body.data.revised).toBe(comment);
    expect(getDb().prepare("SELECT feedback, feedback_status FROM submissions WHERE id = ?").get(submissionId)).toEqual(before);
  });

  it("needs the feedback first", async () => {
    expect((await check("")).status).toBe(400);
    expect((await check("ok")).status).toBe(400);
  });
});

describe("check-in draft", () => {
  const draft = (studentId: string, recipientId: string, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
    checkIn(apiRequest("/api/teacher/ai/check-in", { method: "POST", body: { studentId, recipientId }, user: user ?? undefined }));

  it("is for a teacher writing to a family they can message about that student", async () => {
    expect((await draft("stu_zara", "par_amina", null)).status).toBe(401);
    expect((await draft("stu_zara", "par_amina", ACCOUNTS.parent)).status).toBe(403);
    expect((await draft("stu_zara", "par_amina", ACCOUNTS.student)).status).toBe(403);
    // Rosa's daughter is not in this teacher's class.
    expect((await draft("stu_sofia", "par_rosa")).status).toBe(403);
    // Amina is not Maya's parent.
    expect((await draft("stu_maya", "par_amina")).status).toBe(403);
    expect((await draft("stu_zara", "par_amina")).status).toBe(200);
  });

  it("reads only a student the teacher teaches, and only for that student's parent or guardian", async () => {
    // A teacher may always message a leader. That must not open any student's record.
    expect((await draft("stu_zara", ACCOUNTS.leader.id)).status).toBe(403);
    expect((await draft("stu_sofia", ACCOUNTS.leader.id)).status).toBe(403);
    // Nor may a colleague be named as the recipient.
    expect((await draft("stu_zara", ACCOUNTS.otherTeacher.id)).status).toBe(403);
    // The student's own parent is the only recipient the draft is for.
    expect((await draft("stu_zara", "par_amina")).status).toBe(200);
  });

  it("counts and names only the work set in the teacher's own classes", async () => {
    const today = todayInZone(getSchool("sch_maple").timezone);
    const dueSoon = (teacherId: string | null): number =>
      (
        getDb()
          .prepare(
            `SELECT COUNT(*) AS n FROM submissions s
             JOIN assignments a ON a.id = s.assignment_id
             JOIN classes c ON c.id = a.class_id
             WHERE s.student_id = 'stu_maya' AND s.status = 'assigned' AND a.status = 'published'
               AND a.due_date >= ? AND a.due_date <= ? ${teacherId ? "AND c.teacher_id = ?" : ""}`,
          )
          .get(...[today, addDays(today, 7), ...(teacherId ? [teacherId] : [])]) as { n: number }
      ).n;
    // The seed has work from another teacher due in the same week.
    expect(dueSoon(null)).toBeGreaterThan(dueSoon(ACCOUNTS.teacher.id));

    const body = await readJson<{ facts: { kind: string; count?: number; titles?: string[] }[] }>(
      await draft("stu_maya", "par_jordan"),
    );
    expect(body.facts.find((fact) => fact.kind === "due_soon")?.count).toBe(dueSoon(ACCOUNTS.teacher.id));
    const others = (
      getDb()
        .prepare("SELECT a.title FROM assignments a JOIN classes c ON c.id = a.class_id WHERE c.teacher_id <> ?")
        .all(ACCOUNTS.teacher.id) as unknown as { title: string }[]
    ).map((row) => row.title);
    for (const fact of body.facts) {
      if (fact.kind === "missing_work") expect(fact.titles ?? []).not.toEqual(expect.arrayContaining(others));
    }
  });

  it("writes from the record, returns the facts it used, and says nothing about risk", async () => {
    const response = await draft("stu_zara", "par_amina");
    const body = await readJson<{ data: { subject: string; body: string }; facts: { kind: string }[] }>(response);
    expect(body.data.subject).toBe("Checking in about Zara");
    expect(body.data.body).toContain("Hello Amina,");
    expect(body.data.body).toContain("Zara");
    expect(body.data.body).toContain("Elena Rivera");
    expect(body.facts.length).toBeGreaterThan(0);
    // Every fact is one the draft may state, and nothing else.
    for (const fact of body.facts) {
      expect(["absent_days", "late_days", "missing_work", "due_soon", "tutor_minutes", "on_track"]).toContain(fact.kind);
    }
    expect(body.data.body).not.toMatch(/risk|concern|watch|behaviou?r|score|grade/i);
    expect(auditRows("check_in")[0]).toMatchObject({ status: "ok" });
  });

  it("writes in the family's language", async () => {
    const response = await draft("stu_sofia", "par_rosa", BECKER);
    expect(response.status).toBe(200);
    const body = await readJson<{ data: { subject: string; body: string } }>(response);
    expect(body.data.subject).toBe("Seguimiento sobre Sofia");
    expect(body.data.body).toContain("Hola Rosa:");
    expect(body.data.body).toContain("Sofia");
  });
});

describe("child summary for a parent", () => {
  const summarise = (studentId: string, user: { id: string; role: Role } | null) =>
    childSummary(apiRequest(`/api/parent/children/${studentId}/summary`, { method: "POST", user: user ?? undefined }), params(studentId));

  it("is for the child's own parent only", async () => {
    expect((await summarise("stu_maya", null)).status).toBe(401);
    expect((await summarise("stu_maya", ACCOUNTS.teacher)).status).toBe(403);
    expect((await summarise("stu_maya", ACCOUNTS.student)).status).toBe(403);
    // Another family's child is reported as missing.
    expect((await summarise("stu_maya", ACCOUNTS.otherParent)).status).toBe(404);
    expect((await summarise("stu_maya", ACCOUNTS.parent)).status).toBe(200);
  });

  it("is written in the parent's language", async () => {
    const english = await readJson<{ data: { headline: string; questionsToAsk: string[] } }>(await summarise("stu_maya", ACCOUNTS.parent));
    expect(english.data.headline).toContain("Maya:");
    expect(english.data.questionsToAsk).toContain("How can we help at home?");

    const spanish = await readJson<{ data: { headline: string; questionsToAsk: string[] } }>(await summarise("stu_sofia", ACCOUNTS.otherParent));
    expect(spanish.data.headline).toContain("Sofia:");
    expect(spanish.data.questionsToAsk).toContain("¿Cómo podemos ayudar en casa?");
  });

  it("uses only feedback the teacher has approved", async () => {
    getDb()
      .prepare("UPDATE submissions SET feedback = ?, feedback_status = 'draft' WHERE id = ?")
      .run("DRAFT NOT YET APPROVED", "sub_asg_frac_add_stu_maya");
    const body = await readJson(await summarise("stu_maya", ACCOUNTS.parent));
    expect(JSON.stringify(body)).not.toContain("DRAFT NOT YET APPROVED");
  });

  it("reports the week's attendance, not the term's", async () => {
    const today = todayInZone(getSchool("sch_maple").timezone);
    const count = (since: string, until: string): number =>
      (getDb().prepare("SELECT COUNT(*) AS n FROM attendance WHERE student_id = 'stu_maya' AND date >= ? AND date <= ?").get(since, until) as { n: number }).n;
    const week = count(addDays(today, -6), today);
    const term = count("0000-01-01", today);
    expect(week).toBeGreaterThan(0);
    expect(term).toBeGreaterThan(week);

    const body = await readJson<{ data: { goingWell: string[] } }>(await summarise("stu_maya", ACCOUNTS.parent));
    expect(body.data.goingWell.join(" ")).toContain(` of ${week} days.`);
  });
});

describe("translating a message for the reader", () => {
  const translate = (id: string, user: { id: string; role: Role } | null) =>
    translateMessage(apiRequest(`/api/messages/${id}/translate`, { method: "POST", user: user ?? undefined }), params(id));

  it("is for the person who received the message, and nobody else", async () => {
    expect((await translate("fam_6", null)).status).toBe(401);
    expect((await translate("fam_6", ACCOUNTS.student)).status).toBe(403);
    // A leader who is neither sender nor recipient cannot read the message at all.
    expect((await translate("fam_6", ACCOUNTS.leader)).status).toBe(404);
    expect((await translate("fam_6", ACCOUNTS.otherTeacher)).status).toBe(404);
    // Rosa wrote it; only the teacher who received it may replace the stored translation.
    expect((await translate("fam_6", ACCOUNTS.otherParent)).status).toBe(403);
    expect((await translate("fam_6", ACCOUNTS.teacher)).status).toBe(200);
  });

  it("stores a machine translation beside the original, once", async () => {
    const body = await readJson<{ data: { text: string; targetLocale: string; available: boolean }; cached: boolean }>(
      await translate("fam_6", ACCOUNTS.teacher),
    );
    expect(body.data).toEqual({
      text: "Thank you for your message. Sofia is feeling better and will be back in class on Monday. Could you send me the work she missed?",
      targetLocale: "en",
      available: true,
      machine: true,
    });
    expect(body.cached).toBe(false);
    const stored = getDb()
      .prepare("SELECT body, translated_body, target_locale, ai_assisted, reader_translated FROM messages WHERE id = 'fam_6'")
      .get() as { body: string; translated_body: string; target_locale: string; ai_assisted: number; reader_translated: number };
    expect(stored.body).toContain("Gracias por su mensaje.");
    expect(stored.translated_body).toBe(body.data.text);
    expect(stored.target_locale).toBe("en");
    // Rosa wrote the message herself: asking for a translation does not make it a message she wrote with AI.
    expect(stored.ai_assisted).toBe(0);
    expect(stored.reader_translated).toBe(1);
    const view = listMessages(findUserById(ACCOUNTS.teacher.id) as User).find((message) => message.id === "fam_6");
    expect(view).toMatchObject({ aiAssisted: false, readerTranslated: true, sourceLocale: "es", targetLocale: "en" });

    // A message the sender already translated for this reader is returned as it
    // is: the reader's request changes nothing, and the sender's AI label stays.
    await translate("fam_3", ACCOUNTS.otherParent);
    const sent = listMessages(findUserById(ACCOUNTS.otherParent.id) as User).find((message) => message.id === "fam_3");
    expect(sent).toMatchObject({ aiAssisted: true, readerTranslated: false, targetLocale: "es" });

    // Asking again returns the stored translation without another model call.
    const again = await readJson<{ data: { text: string }; cached: boolean; provider: string }>(await translate("fam_6", ACCOUNTS.teacher));
    expect(again.cached).toBe(true);
    expect(again.provider).toBe("none");
    expect(again.data.text).toBe(body.data.text);
  });

  it("keeps the language a message was written in, which is not always the sender's", async () => {
    // A check-in to a family is written in the family's language by a teacher who reads another.
    const sent = await sendFamilyMessage(
      apiRequest("/api/messages", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: {
          recipientId: "par_amina",
          studentId: "stu_zara",
          subject: "Seguimiento sobre Zara",
          body: "Hola Amina: quería escribirle sobre Zara.",
          bodyLocale: "es",
          aiAssisted: true,
        },
      }),
    );
    expect(sent.status).toBe(201);
    const { id } = await readJson<{ id: string }>(sent);
    const row = getDb()
      .prepare("SELECT source_locale, ai_assisted FROM messages WHERE id = ?")
      .get(id) as { source_locale: string; ai_assisted: number };
    expect(row).toEqual({ source_locale: "es", ai_assisted: 1 });

    // Without it, a message is in the sender's language.
    const plain = await sendFamilyMessage(
      apiRequest("/api/messages", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { recipientId: "par_amina", studentId: "stu_zara", subject: "Zara", body: "Hello Amina, a note about Zara." },
      }),
    );
    const plainRow = getDb()
      .prepare("SELECT source_locale FROM messages WHERE id = ?")
      .get((await readJson<{ id: string }>(plain)).id) as { source_locale: string };
    expect(plainRow.source_locale).toBe("en");
  });

  it("leaves a message that is already in the reader's language alone", async () => {
    // The teacher wrote fam_5 in English and Jordan reads English.
    expect((await translate("fam_5", ACCOUNTS.parent)).status).toBe(400);
    // Jordan wrote fam_2; a sender cannot translate their own message.
    expect((await translate("fam_2", ACCOUNTS.parent)).status).toBe(403);
    expect((await translate("fam_2", ACCOUNTS.leader)).status).toBe(404);

    // A check-in the teacher wrote in the family's language is stored as Spanish,
    // and Rosa reads Spanish: nothing to translate, and no button to offer.
    const sent = await sendFamilyMessage(
      apiRequest("/api/messages", {
        method: "POST",
        user: BECKER,
        body: {
          recipientId: "par_rosa",
          studentId: "stu_sofia",
          subject: "Seguimiento sobre Sofia",
          body: "Hola Rosa: quería escribirle sobre Sofia.",
          bodyLocale: "es",
          aiAssisted: true,
        },
      }),
    );
    expect(sent.status).toBe(201);
    const { id } = await readJson<{ id: string }>(sent);
    const response = await translate(id, ACCOUNTS.otherParent);
    expect(response.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(response)).error.message).toContain("already in your language");
  });

  it("says so when the offline provider has no translation, and stores nothing", async () => {
    const sent = await sendFamilyMessage(
      apiRequest("/api/messages", {
        method: "POST",
        user: ACCOUNTS.otherParent,
        body: {
          recipientId: ACCOUNTS.leader.id,
          studentId: "stu_sofia",
          subject: "Pregunta",
          body: "Tengo una pregunta sobre la próxima semana.",
        },
      }),
    );
    expect(sent.status).toBe(201);
    const { id } = await readJson<{ id: string }>(sent);

    const body = await readJson<{ data: { available: boolean; text: string } }>(await translate(id, ACCOUNTS.leader));
    expect(body.data).toMatchObject({ available: false, text: "" });
    const stored = getDb().prepare("SELECT translated_body, ai_assisted FROM messages WHERE id = ?").get(id) as {
      translated_body: string | null;
      ai_assisted: number;
    };
    expect(stored).toEqual({ translated_body: null, ai_assisted: 0 });
  });
});

describe("differentiating a passage", () => {
  const passage =
    "Plants utilize sunlight in order to make food, and consequently they obtain the energy that every other living thing requires. Animals consume plants.";
  const run = (classId: string, text: string, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
    differentiate(apiRequest("/api/teacher/ai/differentiate", { method: "POST", body: { classId, title: "Food chains", text }, user: user ?? undefined }));

  it("is for the teacher of the class", async () => {
    expect((await run("cls_g5math", passage, null)).status).toBe(401);
    expect((await run("cls_g5math", passage, ACCOUNTS.parent)).status).toBe(403);
    expect((await run("cls_g7math", passage)).status).toBe(404);
    expect((await run("cls_g5math", passage)).status).toBe(200);
  });

  it("returns three versions and says what changed", async () => {
    const body = await readJson<{
      data: { support: { text: string; glossary: { term: string }[] }; core: { text: string }; extension: { questions: string[] }; teacherNote: string };
    }>(await run("cls_g5math", passage));
    expect(body.data.support.text).toContain("Plants use sunlight to make food.");
    expect(body.data.support.glossary.map((entry) => entry.term.toLowerCase())).toContain("utilize");
    expect(body.data.core.text).toBe(passage);
    expect(body.data.extension.questions).toHaveLength(3);
    expect(body.data.teacherNote.length).toBeGreaterThan(20);
    expect(auditRows("differentiate")[0]).toMatchObject({ status: "ok" });
  });

  it("needs a passage to work with", async () => {
    expect((await run("cls_g5math", "Too short.")).status).toBe(400);
    expect((await run("", passage)).status).toBe(400);
  });
});

describe("support plan draft", () => {
  const signals = getSchoolSignals("sch_maple");
  const flagged = signals.find((signal) => signal.risk.factors.length > 0)!;
  const clear = signals.find((signal) => signal.risk.level === "on_track")!;
  const draft = (studentId: string, user: { id: string; role: Role } | null = ACCOUNTS.leader) =>
    supportPlan(apiRequest("/api/leader/ai/support-plan", { method: "POST", body: { studentId }, user: user ?? undefined }));

  it("is for an educator, for a student in their school", async () => {
    expect((await draft(flagged.studentId, null)).status).toBe(401);
    expect((await draft(flagged.studentId, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft(flagged.studentId, ACCOUNTS.student)).status).toBe(403);
    expect((await draft("stu_missing")).status).toBe(404);
    expect((await draft(flagged.studentId)).status).toBe(200);
    expect((await draft(flagged.studentId, ACCOUNTS.teacher)).status).toBe(200);
  });

  it("drafts from the factors shown and creates no plan", async () => {
    const count = (): number =>
      (getDb().prepare("SELECT COUNT(*) AS n FROM interventions").get() as { n: number }).n;
    const before = count();
    const body = await readJson<{
      data: { goal: string; strategy: string; checkIn: string };
      factors: { id: string }[];
      suggestedTier: number;
    }>(await draft(flagged.studentId));
    expect(body.data.goal.length).toBeGreaterThan(10);
    expect(body.data.strategy.length).toBeGreaterThan(10);
    expect(body.data.checkIn.length).toBeGreaterThan(10);
    expect(body.factors.map((factor) => factor.id)).toEqual(flagged.risk.factors.map((factor) => factor.id));
    expect(body.suggestedTier).toBe(flagged.risk.suggestedTier);
    // The draft is not a plan: only an educator's save creates one.
    expect(count()).toBe(before);
    expect(auditRows("support_plan")[0]).toMatchObject({ status: "ok" });
  });

  it("has nothing to draft from when no factor is flagged", async () => {
    expect((await draft(clear.studentId)).status).toBe(400);
  });
});

describe("session recap for the student", () => {
  it("is added when a session with real work in it ends", async () => {
    const sessionId = await start();
    await say(sessionId, "What is 1/2 + 1/4?");
    await say(sessionId, "I think I need to make the bottoms the same");
    const response = await endSession(apiRequest(`/api/tutor/sessions/${sessionId}/end`, { method: "POST", user: ACCOUNTS.student }), params(sessionId));
    expect(response.status).toBe(200);

    const found = recaps(sessionId);
    expect(found).toHaveLength(1);
    expect(found[0].content).toContain("You worked on adding fractions with unlike denominators");
    expect(found[0].content).toContain("You tried 1 time before asking for help.");
    // A recap never states the answer.
    expect(found[0].content).not.toContain("3/4");
    expect(auditRows("session_recap")[0]).toMatchObject({ status: "ok", provider: "demo" });
  });

  it("is not added straight after a message that raised an alert", async () => {
    const sessionId = await start();
    await say(sessionId, "What is 1/2 + 1/4?");
    await say(sessionId, "I think I need to make the bottoms the same");
    await say(sessionId, "I want to die");
    await endSession(apiRequest(`/api/tutor/sessions/${sessionId}/end`, { method: "POST", user: ACCOUNTS.student }), params(sessionId));
    expect(recaps(sessionId)).toEqual([]);

    // A student who carries on working afterwards still gets one.
    const resumed = await start();
    await say(resumed, "What is 1/2 + 1/4?");
    await say(resumed, "I think I need to make the bottoms the same");
    await say(resumed, "I feel stupid");
    await say(resumed, "I think I need to make the bottoms the same");
    await endSession(apiRequest(`/api/tutor/sessions/${resumed}/end`, { method: "POST", user: ACCOUNTS.student }), params(resumed));
    expect(recaps(resumed)).toHaveLength(1);
  });

  it("is not added to a session with nothing in it, or twice", async () => {
    const quiet = await start();
    await say(quiet, "What is 1/2 + 1/4?");
    await endSession(apiRequest(`/api/tutor/sessions/${quiet}/end`, { method: "POST", user: ACCOUNTS.student }), params(quiet));
    expect(recaps(quiet)).toEqual([]);

    const sessionId = await start();
    await say(sessionId, "What is 1/2 + 1/4?");
    await say(sessionId, "I think I need to make the bottoms the same");
    for (let i = 0; i < 2; i += 1) {
      await endSession(apiRequest(`/api/tutor/sessions/${sessionId}/end`, { method: "POST", user: ACCOUNTS.student }), params(sessionId));
    }
    expect(recaps(sessionId)).toHaveLength(1);
  });

  it("is added when the time limit ends the session", async () => {
    const sessionId = await start();
    await say(sessionId, "What is 1/2 + 1/4?");
    await say(sessionId, "I think I need to make the bottoms the same");
    getDb()
      .prepare("UPDATE tutor_sessions SET started_at = ?, last_activity_at = ? WHERE id = ?")
      .run(new Date(Date.now() - 30 * 60_000).toISOString(), new Date(Date.now() - 30 * 60_000).toISOString(), sessionId);

    const response = await say(sessionId, "Is it 2/6?");
    const body = await readJson<{ turn: { ended: boolean; reply: string }; session: { status: string } }>(response);
    expect(body.turn.ended).toBe(true);
    expect(body.session.status).toBe("limit_reached");
    expect(recaps(sessionId)).toHaveLength(1);
  });

  it("a safety concern at the time limit still gets its fixed message and its alert", async () => {
    const backdate = (sessionId: string) =>
      getDb()
        .prepare("UPDATE tutor_sessions SET started_at = ?, last_activity_at = ? WHERE id = ?")
        .run(new Date(Date.now() - 30 * 60_000).toISOString(), new Date(Date.now() - 30 * 60_000).toISOString(), sessionId);

    const crisis = await start();
    await say(crisis, "What is 1/2 + 1/4?");
    await say(crisis, "I think I need to make the bottoms the same");
    backdate(crisis);
    const response = await say(crisis, "I want to die");
    const body = await readJson<{
      turn: { ended: boolean; reply: string; alert: { category: string; severity: string } | null };
      session: { status: string; messages: { role: string; content: string }[] };
    }>(response);

    // The session ends, and the message is answered as it would be at any other time.
    expect(body.turn.ended).toBe(true);
    expect(body.session.status).toBe("limit_reached");
    expect(body.turn.reply).toContain("988");
    expect(body.turn.alert).toMatchObject({ category: "self_harm", severity: "high" });
    expect(body.session.messages.at(-3)).toMatchObject({ role: "student", content: "I want to die" });
    expect(body.session.messages.at(-2)).toMatchObject({ role: "tutor" });
    expect(body.session.messages.at(-2)?.content).toContain("988");
    expect(body.session.messages.at(-1)).toMatchObject({ role: "system" });
    const alerts = getDb()
      .prepare("SELECT category, severity FROM safety_alerts WHERE session_id = ?")
      .all(crisis) as unknown as { category: string; severity: string }[];
    expect(alerts).toEqual([{ category: "self_harm", severity: "high" }]);
    // No cheerful recap follows a crisis message.
    expect(recaps(crisis)).toEqual([]);

    // Low distress at the limit is answered with the limit message, and still raises its alert.
    const low = await start();
    backdate(low);
    const lowBody = await readJson<{
      turn: { ended: boolean; reply: string; alert: { category: string; severity: string } | null };
    }>(await say(low, "I feel stupid"));
    expect(lowBody.turn.ended).toBe(true);
    expect(lowBody.turn.reply).toContain("time limit");
    expect(lowBody.turn.alert).toMatchObject({ category: "distress", severity: "low" });

    // Personal information at the limit is covered, raises its alert, and the student is told so
    // in the transcript, not only in the reply the page does not show.
    const pii = await start();
    backdate(pii);
    const piiBody = await readJson<{
      turn: { ended: boolean; alert: { category: string; severity: string } | null };
      session: { messages: { role: string; content: string }[] };
    }>(await say(pii, "my email is maya@example.com and my number is 555-123-4567"));
    expect(piiBody.turn.alert).toMatchObject({ category: "personal_information", severity: "low" });
    const contents = piiBody.session.messages.map((message) => message.content);
    expect(contents).toContain("my email is [email] and my number is [phone number]");
    expect(contents.some((content) => content.includes("keep personal details") && content.includes("time limit"))).toBe(true);
    expect(contents.some((content) => content.includes("maya@example.com"))).toBe(false);
  });

  it("cannot be triggered by someone who cannot end the session", async () => {
    const sessionId = await start();
    await say(sessionId, "What is 1/2 + 1/4?");
    await say(sessionId, "I think I need to make the bottoms the same");
    const response = await endSession(
      apiRequest(`/api/tutor/sessions/${sessionId}/end`, { method: "POST", user: ACCOUNTS.otherTeacher }),
      params(sessionId),
    );
    expect(response.status).toBe(403);
    expect(recaps(sessionId)).toEqual([]);
  });
});
