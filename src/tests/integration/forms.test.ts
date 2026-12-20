import { describe, expect, it } from "vitest";
import { GET as listForms, POST as createForm } from "@/app/api/forms/route";
import { GET as staffForm, PATCH as patchForm } from "@/app/api/forms/[id]/route";
import { POST as remind } from "@/app/api/forms/[id]/remind/route";
import { GET as exportCsv } from "@/app/api/forms/[id]/export/route";
import { GET as parentForms } from "@/app/api/parent/forms/route";
import { GET as parentForm } from "@/app/api/parent/forms/[id]/route";
import { POST as respond } from "@/app/api/parent/forms/[id]/respond/route";
import { GET as parentOverview } from "@/app/api/parent/overview/route";
import { POST as reportAbsence } from "@/app/api/parent/absence/route";
import { getDb } from "@/lib/db/connection";
import { formatDate } from "@/lib/domain/dates";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";

useTestDb();

const params = (id: string) => ({ params: Promise.resolve({ id }) });

const TRIP = "form_seed_trip";
const DRAFT = "form_seed_class";

const NEW_FORM = {
  title: "Photo day",
  description: "Tell us who may photograph your child.",
  audience: "school",
  dueDate: "2026-12-30",
  fields: [{ label: "May we photograph your child?", type: "checkbox", required: true }],
  status: "published",
};

const SIGNED = { f1: "555-0199", f2: true };

describe("creating forms", () => {
  it("needs a signed-in educator", async () => {
    expect((await createForm(apiRequest("/api/forms", { method: "POST", body: NEW_FORM }))).status).toBe(401);
    const parent = await createForm(apiRequest("/api/forms", { method: "POST", user: ACCOUNTS.parent, body: NEW_FORM }));
    expect(parent.status).toBe(403);
    const student = await createForm(apiRequest("/api/forms", { method: "POST", user: ACCOUNTS.student, body: NEW_FORM }));
    expect(student.status).toBe(403);
    expect((await listForms(apiRequest("/api/forms"))).status).toBe(401);
    expect((await listForms(apiRequest("/api/forms", { user: ACCOUNTS.parent }))).status).toBe(403);
  });

  it("lets a leader address the whole school or one grade", async () => {
    const school = await createForm(apiRequest("/api/forms", { method: "POST", user: ACCOUNTS.leader, body: NEW_FORM }));
    expect(school.status).toBe(201);
    const grade = await createForm(
      apiRequest("/api/forms", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { ...NEW_FORM, title: "Grade 5 only", audience: "grade", gradeLevel: 5 },
      }),
    );
    expect(grade.status).toBe(201);

    const list = await readJson<{ forms: { id: string; title: string; expected: number; responded: number; status: string }[] }>(
      await listForms(apiRequest("/api/forms", { user: ACCOUNTS.leader })),
    );
    const schoolRow = list.forms.find((form) => form.title === "Photo day");
    const gradeRow = list.forms.find((form) => form.title === "Grade 5 only");
    expect(schoolRow).toMatchObject({ expected: 24, responded: 0, status: "published" });
    expect(gradeRow).toMatchObject({ expected: 6, responded: 0 });
  });

  it("lets a teacher create a form for a class they teach", async () => {
    const created = await createForm(
      apiRequest("/api/forms", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: {
          title: "Reading list",
          audience: "class",
          classId: "cls_g5math",
          dueDate: "2026-12-30",
          fields: [{ label: "Which book?", type: "text", required: false }],
          status: "draft",
        },
      }),
    );
    expect(created.status).toBe(201);

    // A teacher sees only their own forms.
    const list = await readJson<{ forms: { id: string; title: string; status: string }[] }>(
      await listForms(apiRequest("/api/forms", { user: ACCOUNTS.teacher })),
    );
    expect(list.forms.map((form) => form.title).sort()).toEqual(["Maths games afternoon", "Reading list"]);
    expect(list.forms.every((form) => form.status === "draft")).toBe(true);
  });

  it("refuses a class another teacher teaches, and an audience outside the role", async () => {
    const otherClass = await createForm(
      apiRequest("/api/forms", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { title: "Not mine", audience: "class", classId: "cls_g7math", dueDate: "2026-12-30" },
      }),
    );
    expect(otherClass.status).toBe(404);

    const teacherSchoolWide = await createForm(apiRequest("/api/forms", { method: "POST", user: ACCOUNTS.teacher, body: NEW_FORM }));
    expect(teacherSchoolWide.status).toBe(400);

    const leaderClass = await createForm(
      apiRequest("/api/forms", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { ...NEW_FORM, audience: "class", classId: "cls_g5math" },
      }),
    );
    expect(leaderClass.status).toBe(400);

    const gradeWithoutLevel = await createForm(
      apiRequest("/api/forms", { method: "POST", user: ACCOUNTS.leader, body: { ...NEW_FORM, audience: "grade" } }),
    );
    expect(gradeWithoutLevel.status).toBe(400);
  });

  it("validates the form itself", async () => {
    const noTitle = await createForm(apiRequest("/api/forms", { method: "POST", user: ACCOUNTS.leader, body: { ...NEW_FORM, title: "" } }));
    expect(noTitle.status).toBe(400);

    const badDate = await createForm(
      apiRequest("/api/forms", { method: "POST", user: ACCOUNTS.leader, body: { ...NEW_FORM, dueDate: "2026-13-40" } }),
    );
    expect(badDate.status).toBe(400);

    const tooManyFields = await createForm(
      apiRequest("/api/forms", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { ...NEW_FORM, fields: Array.from({ length: 11 }, (_, index) => ({ label: `Field ${index}`, type: "text" })) },
      }),
    );
    expect(tooManyFields.status).toBe(400);

    const badFieldType = await createForm(
      apiRequest("/api/forms", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { ...NEW_FORM, fields: [{ label: "Colour", type: "colour" }] },
      }),
    );
    expect(badFieldType.status).toBe(400);
  });

  it("numbers the fields in order, whatever the caller sent", async () => {
    const created = await readJson<{ id: string }>(
      await createForm(
        apiRequest("/api/forms", {
          method: "POST",
          user: ACCOUNTS.leader,
          body: {
            ...NEW_FORM,
            fields: [
              { label: "One", type: "text", required: true },
              { label: "Two", type: "checkbox" },
            ],
          },
        }),
      ),
    );
    const detail = await readJson<{ fields: { id: string; label: string; type: string; required: boolean }[] }>(
      await staffForm(apiRequest(`/api/forms/${created.id}`, { user: ACCOUNTS.leader }), params(created.id)),
    );
    expect(detail.fields).toEqual([
      { id: "f1", label: "One", type: "text", required: true },
      { id: "f2", label: "Two", type: "checkbox", required: false },
    ]);
  });
});

describe("what a family can see", () => {
  it("lists only published forms for linked children in the audience", async () => {
    const response = await parentForms(apiRequest("/api/parent/forms", { user: ACCOUNTS.parent }));
    expect(response.status).toBe(200);
    const body = await readJson<{ forms: { formId: string; studentId: string; responded: boolean; signedAt: string | null }[] }>(response);
    // One entry per child for the school-wide slip; the teacher's draft is not visible.
    expect(body.forms).toHaveLength(2);
    expect(body.forms.map((form) => form.studentId).sort()).toEqual(["stu_leo", "stu_maya"]);
    expect(body.forms.every((form) => form.formId === TRIP && !form.responded && form.signedAt === null)).toBe(true);
  });

  it("shows a family the record it already signed", async () => {
    const body = await readJson<{ forms: { formId: string; studentId: string; responded: boolean; signedAt: string | null }[] }>(
      await parentForms(apiRequest("/api/parent/forms", { user: ACCOUNTS.otherParent })),
    );
    expect(body.forms).toHaveLength(1);
    expect(body.forms[0]).toMatchObject({ formId: TRIP, studentId: "stu_sofia", responded: true });
    expect(body.forms[0].signedAt).toBeTruthy();
  });

  it("needs a signed-in parent", async () => {
    expect((await parentForms(apiRequest("/api/parent/forms"))).status).toBe(401);
    expect((await parentForms(apiRequest("/api/parent/forms", { user: ACCOUNTS.teacher }))).status).toBe(403);
  });

  it("shows each guardian only their own response", async () => {
    // A second guardian for Maya, created here so the seed keeps one guardian per child.
    getDb()
      .prepare("INSERT INTO guardian_links (parent_id, student_id, relationship, is_primary) VALUES (?, ?, ?, 0)")
      .run(ACCOUNTS.otherParent.id, "stu_maya", "Parent");

    const signed = await respond(
      apiRequest(`/api/parent/forms/${TRIP}/respond`, {
        method: "POST",
        user: ACCOUNTS.parent,
        body: { studentId: "stu_maya", answers: SIGNED, signedName: "Jordan Lin", attested: true },
      }),
      params(TRIP),
    );
    expect(signed.status).toBe(201);

    // The other guardian may read the form for Maya, but not the answers and the
    // signature Jordan gave.
    const detail = await readJson<{ response: { signedName: string } | null }>(
      await parentForm(apiRequest(`/api/parent/forms/${TRIP}?studentId=stu_maya`, { user: ACCOUNTS.otherParent }), params(TRIP)),
    );
    expect(detail.response).toBeNull();

    const list = await readJson<{ forms: { studentId: string; responded: boolean }[] }>(
      await parentForms(apiRequest("/api/parent/forms", { user: ACCOUNTS.otherParent })),
    );
    expect(list.forms.find((form) => form.studentId === "stu_maya")).toMatchObject({ responded: false });
  });

  it("reads one form for one child", async () => {
    const response = await parentForm(
      apiRequest(`/api/parent/forms/${TRIP}?studentId=stu_maya`, { user: ACCOUNTS.parent }),
      params(TRIP),
    );
    expect(response.status).toBe(200);
    const body = await readJson<{
      form: { title: string; status: string };
      fields: { id: string; label: string; type: string; required: boolean }[];
      student: { id: string; name: string };
      response: null;
    }>(response);
    expect(body.form.title).toBe("Field trip to the science museum");
    expect(body.fields.map((field) => field.id)).toEqual(["f1", "f2"]);
    expect(body.student).toMatchObject({ id: "stu_maya", name: "Maya Lin" });
    expect(body.response).toBeNull();
  });

  it("hides another family's child and a form that is not published", async () => {
    const otherFamily = await parentForm(
      apiRequest(`/api/parent/forms/${TRIP}?studentId=stu_maya`, { user: ACCOUNTS.otherParent }),
      params(TRIP),
    );
    expect(otherFamily.status).toBe(404);

    const draft = await parentForm(
      apiRequest(`/api/parent/forms/${DRAFT}?studentId=stu_maya`, { user: ACCOUNTS.parent }),
      params(DRAFT),
    );
    expect(draft.status).toBe(404);

    const missingChild = await parentForm(
      apiRequest(`/api/parent/forms/${TRIP}`, { user: ACCOUNTS.parent }),
      params(TRIP),
    );
    expect(missingChild.status).toBe(400);

    expect((await parentForm(apiRequest(`/api/parent/forms/${TRIP}?studentId=stu_maya`), params(TRIP))).status).toBe(401);
    expect(
      (await parentForm(apiRequest(`/api/parent/forms/${TRIP}?studentId=stu_maya`, { user: ACCOUNTS.teacher }), params(TRIP))).status,
    ).toBe(403);
  });
});

describe("signing a form", () => {
  const sign = (body: Record<string, unknown>, user = ACCOUNTS.parent, formId = TRIP) =>
    respond(apiRequest(`/api/parent/forms/${formId}/respond`, { method: "POST", user, body }), params(formId));

  it("stores the answers, the signature and the date", async () => {
    const response = await sign({ studentId: "stu_maya", answers: SIGNED, signedName: "Jordan Lin", attested: true });
    expect(response.status).toBe(201);
    const created = await readJson<{ id: string; signedAt: string }>(response);

    const row = getDb()
      .prepare("SELECT student_id, parent_id, answers_json, signed_name, signed_at FROM form_responses WHERE id = ?")
      .get(created.id) as { student_id: string; parent_id: string; answers_json: string; signed_name: string; signed_at: string };
    expect(row).toMatchObject({
      student_id: "stu_maya",
      parent_id: "par_jordan",
      answers_json: JSON.stringify(SIGNED),
      signed_name: "Jordan Lin",
    });
    expect(row.signed_at).toBe(created.signedAt);

    const detail = await readJson<{ response: { answers: Record<string, string | boolean>; signedName: string } | null }>(
      await parentForm(apiRequest(`/api/parent/forms/${TRIP}?studentId=stu_maya`, { user: ACCOUNTS.parent }), params(TRIP)),
    );
    expect(detail.response).toMatchObject({ signedName: "Jordan Lin", answers: SIGNED });
  });

  it("updates the same record when a parent signs again", async () => {
    const first = await readJson<{ id: string }>(
      await sign({ studentId: "stu_maya", answers: SIGNED, signedName: "Jordan Lin", attested: true }),
    );
    const second = await readJson<{ id: string; signedAt: string }>(
      await sign({
        studentId: "stu_maya",
        answers: { f1: "555-0100", f2: true },
        signedName: "Jordan A. Lin",
        attested: true,
      }),
    );
    expect(second.id).toBe(first.id);

    const rows = getDb()
      .prepare("SELECT answers_json, signed_name FROM form_responses WHERE form_id = ? AND student_id = 'stu_maya'")
      .all(TRIP) as unknown as { answers_json: string; signed_name: string }[];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      answers_json: JSON.stringify({ f1: "555-0100", f2: true }),
      signed_name: "Jordan A. Lin",
    });
  });

  it("enforces required fields, the attestation and the signature", async () => {
    const missingText = await sign({ studentId: "stu_maya", answers: { f1: "  ", f2: true }, signedName: "Jordan Lin", attested: true });
    expect(missingText.status).toBe(400);

    const unticked = await sign({ studentId: "stu_maya", answers: { f1: "555-0199", f2: false }, signedName: "Jordan Lin", attested: true });
    expect(unticked.status).toBe(400);

    const notAttested = await sign({ studentId: "stu_maya", answers: SIGNED, signedName: "Jordan Lin", attested: false });
    expect(notAttested.status).toBe(400);

    const shortName = await sign({ studentId: "stu_maya", answers: SIGNED, signedName: "J", attested: true });
    expect(shortName.status).toBe(400);

    const longAnswer = await sign({
      studentId: "stu_maya",
      answers: { f1: "9".repeat(1001), f2: true },
      signedName: "Jordan Lin",
      attested: true,
    });
    expect(longAnswer.status).toBe(400);

    const count = getDb().prepare("SELECT COUNT(*) AS n FROM form_responses WHERE student_id = 'stu_maya'").get() as { n: number };
    expect(count.n).toBe(0);
  });

  it("refuses another family's child and a child outside the audience", async () => {
    const otherFamily = await sign({ studentId: "stu_maya", answers: SIGNED, signedName: "Rosa Martinez", attested: true }, ACCOUNTS.otherParent);
    expect(otherFamily.status).toBe(404);

    const unknownForm = await sign({ studentId: "stu_maya", answers: {}, signedName: "Jordan Lin", attested: true }, ACCOUNTS.parent, "form_missing");
    expect(unknownForm.status).toBe(404);

    const notLinked = await sign({ studentId: "stu_sofia", answers: SIGNED, signedName: "Jordan Lin", attested: true });
    expect(notLinked.status).toBe(404);

    // Leo is this family's child, but he is in grade 7 and the teacher's form is
    // for grade 5 maths, so it is as invisible to him as another family's child.
    const published = await patchForm(
      apiRequest(`/api/forms/${DRAFT}`, { method: "PATCH", user: ACCOUNTS.teacher, body: { status: "published" } }),
      params(DRAFT),
    );
    expect(published.status).toBe(200);

    const notAddressed = await sign(
      { studentId: "stu_leo", answers: { f1: true }, signedName: "Jordan Lin", attested: true },
      ACCOUNTS.parent,
      DRAFT,
    );
    expect(notAddressed.status).toBe(404);

    const notAddressedRead = await parentForm(
      apiRequest(`/api/parent/forms/${DRAFT}?studentId=stu_leo`, { user: ACCOUNTS.parent }),
      params(DRAFT),
    );
    expect(notAddressedRead.status).toBe(404);

    // The list holds the form for Maya, who is in the class, and nothing for Leo.
    const listed = await readJson<{ forms: { formId: string; studentId: string }[] }>(
      await parentForms(apiRequest("/api/parent/forms", { user: ACCOUNTS.parent })),
    );
    expect(listed.forms.some((form) => form.formId === DRAFT && form.studentId === "stu_leo")).toBe(false);
    expect(listed.forms.some((form) => form.formId === DRAFT && form.studentId === "stu_maya")).toBe(true);
  });

  it("reports a draft as missing and refuses a closed form", async () => {
    // A draft is as invisible to a signature as it is to a read.
    const draft = await sign({ studentId: "stu_maya", answers: {}, signedName: "Jordan Lin", attested: true }, ACCOUNTS.parent, DRAFT);
    expect(draft.status).toBe(404);
    expect((await readJson<{ error: { code: string } }>(draft)).error.code).toBe("not_found");

    const closed = await patchForm(
      apiRequest(`/api/forms/${TRIP}`, { method: "PATCH", user: ACCOUNTS.leader, body: { status: "closed" } }),
      params(TRIP),
    );
    expect(closed.status).toBe(200);

    const refused = await sign({ studentId: "stu_maya", answers: SIGNED, signedName: "Jordan Lin", attested: true });
    expect(refused.status).toBe(409);
    expect((await readJson<{ error: { code: string } }>(refused)).error.code).toBe("form_closed");
  });

  it("needs a signed-in parent", async () => {
    expect((await respond(apiRequest(`/api/parent/forms/${TRIP}/respond`, { method: "POST", body: {} }), params(TRIP))).status).toBe(401);
    expect(
      (
        await respond(
          apiRequest(`/api/parent/forms/${TRIP}/respond`, {
            method: "POST",
            user: ACCOUNTS.leader,
            body: { studentId: "stu_maya", answers: SIGNED, signedName: "Jordan Lin", attested: true },
          }),
          params(TRIP),
        )
      ).status,
    ).toBe(403);
    const noChild = await respond(
      apiRequest(`/api/parent/forms/${TRIP}/respond`, {
        method: "POST",
        user: ACCOUNTS.parent,
        body: { answers: SIGNED, signedName: "Jordan Lin", attested: true },
      }),
      params(TRIP),
    );
    expect(noChild.status).toBe(400);
  });
});

describe("staff view of a form", () => {
  it("shows one row per expected student and who has signed", async () => {
    const response = await staffForm(apiRequest(`/api/forms/${TRIP}`, { user: ACCOUNTS.leader }), params(TRIP));
    expect(response.status).toBe(200);
    const body = await readJson<{
      expected: number;
      responded: number;
      students: { id: string; responded: boolean; signedName: string | null; parentName: string | null; grade: number | null }[];
    }>(response);
    expect(body.expected).toBe(24);
    expect(body.responded).toBe(1);
    expect(body.students).toHaveLength(24);
    const sofia = body.students.find((student) => student.id === "stu_sofia");
    expect(sofia).toMatchObject({ responded: true, signedName: "Rosa Martinez", parentName: "Rosa Martinez", grade: 4 });
    const maya = body.students.find((student) => student.id === "stu_maya");
    expect(maya).toMatchObject({ responded: false, signedName: null, signedAt: null, parentName: "Jordan Lin" });
    // A student with no linked parent has no parent name to show.
    expect(body.students.find((student) => student.id === "stu_aiden")?.parentName).toBeNull();
  });

  it("counts a new signature", async () => {
    await respond(
      apiRequest(`/api/parent/forms/${TRIP}/respond`, {
        method: "POST",
        user: ACCOUNTS.parent,
        body: { studentId: "stu_maya", answers: SIGNED, signedName: "Jordan Lin", attested: true },
      }),
      params(TRIP),
    );
    const body = await readJson<{ expected: number; responded: number }>(
      await staffForm(apiRequest(`/api/forms/${TRIP}`, { user: ACCOUNTS.leader }), params(TRIP)),
    );
    expect(body).toMatchObject({ expected: 24, responded: 2 });
  });

  it("counts only the students the form is still addressed to", async () => {
    const created = await readJson<{ id: string }>(
      await createForm(
        apiRequest("/api/forms", {
          method: "POST",
          user: ACCOUNTS.teacher,
          body: { title: "Reading list", audience: "class", classId: "cls_g5math", dueDate: "2026-12-30", status: "published" },
        }),
      ),
    );
    await respond(
      apiRequest(`/api/parent/forms/${created.id}/respond`, {
        method: "POST",
        user: ACCOUNTS.parent,
        body: { studentId: "stu_maya", answers: {}, signedName: "Jordan Lin", attested: true },
      }),
      params(created.id),
    );
    const detail = async () =>
      readJson<{ expected: number; responded: number; students: { id: string }[] }>(
        await staffForm(apiRequest(`/api/forms/${created.id}`, { user: ACCOUNTS.teacher }), params(created.id)),
      );
    expect(await detail()).toMatchObject({ expected: 6, responded: 1 });

    // Maya leaves the class: her signature is no longer a row of the table.
    getDb().prepare("DELETE FROM enrollments WHERE class_id = 'cls_g5math' AND student_id = 'stu_maya'").run();

    const after = await detail();
    expect(after).toMatchObject({ expected: 5, responded: 0 });
    expect(after.students.map((student) => student.id)).not.toContain("stu_maya");

    const list = await readJson<{ forms: { id: string; expected: number; responded: number }[] }>(
      await listForms(apiRequest("/api/forms", { user: ACCOUNTS.teacher })),
    );
    expect(list.forms.find((form) => form.id === created.id)).toMatchObject({ expected: 5, responded: 0 });
  });

  it("is hidden from a teacher who did not create it", async () => {
    expect((await staffForm(apiRequest(`/api/forms/${TRIP}`, { user: ACCOUNTS.teacher }), params(TRIP))).status).toBe(404);
    expect((await staffForm(apiRequest(`/api/forms/${DRAFT}`, { user: ACCOUNTS.otherTeacher }), params(DRAFT))).status).toBe(404);
    expect((await staffForm(apiRequest(`/api/forms/${DRAFT}`, { user: ACCOUNTS.teacher }), params(DRAFT))).status).toBe(200);
  });

  it("lets a leader manage a form a teacher created", async () => {
    // The class form is the teacher's; a leader manages every form in the school.
    expect((await staffForm(apiRequest(`/api/forms/${DRAFT}`, { user: ACCOUNTS.leader }), params(DRAFT))).status).toBe(200);

    const published = await patchForm(
      apiRequest(`/api/forms/${DRAFT}`, { method: "PATCH", user: ACCOUNTS.leader, body: { status: "published" } }),
      params(DRAFT),
    );
    expect(published.status).toBe(200);

    const reminded = await remind(apiRequest(`/api/forms/${DRAFT}/remind`, { method: "POST", user: ACCOUNTS.leader }), params(DRAFT));
    expect(reminded.status).toBe(200);

    const exported = await exportCsv(apiRequest(`/api/forms/${DRAFT}/export`, { user: ACCOUNTS.leader }), params(DRAFT));
    expect(exported.status).toBe(200);
  });

  it("needs a signed-in educator", async () => {
    expect((await staffForm(apiRequest(`/api/forms/${TRIP}`), params(TRIP))).status).toBe(401);
    expect((await staffForm(apiRequest(`/api/forms/${TRIP}`, { user: ACCOUNTS.parent }), params(TRIP))).status).toBe(403);
  });

  it("changes status for the creator or a leader only", async () => {
    const published = await patchForm(
      apiRequest(`/api/forms/${DRAFT}`, { method: "PATCH", user: ACCOUNTS.teacher, body: { status: "published" } }),
      params(DRAFT),
    );
    expect(published.status).toBe(200);
    const row = getDb().prepare("SELECT status, published_at FROM forms WHERE id = ?").get(DRAFT) as {
      status: string;
      published_at: string | null;
    };
    expect(row.status).toBe("published");
    expect(row.published_at).toBeTruthy();

    const otherTeacher = await patchForm(
      apiRequest(`/api/forms/${DRAFT}`, { method: "PATCH", user: ACCOUNTS.otherTeacher, body: { status: "closed" } }),
      params(DRAFT),
    );
    expect(otherTeacher.status).toBe(404);

    const unknown = await patchForm(
      apiRequest("/api/forms/form_missing", { method: "PATCH", user: ACCOUNTS.leader, body: { status: "closed" } }),
      params("form_missing"),
    );
    expect(unknown.status).toBe(404);

    const badStatus = await patchForm(
      apiRequest(`/api/forms/${TRIP}`, { method: "PATCH", user: ACCOUNTS.leader, body: { status: "archived" } }),
      params(TRIP),
    );
    expect(badStatus.status).toBe(400);

    const missingStatus = await patchForm(
      apiRequest(`/api/forms/${TRIP}`, { method: "PATCH", user: ACCOUNTS.leader, body: {} }),
      params(TRIP),
    );
    expect(missingStatus.status).toBe(400);

    const parent = await patchForm(
      apiRequest(`/api/forms/${TRIP}`, { method: "PATCH", user: ACCOUNTS.parent, body: { status: "closed" } }),
      params(TRIP),
    );
    expect(parent.status).toBe(403);

    const anonymous = await patchForm(
      apiRequest(`/api/forms/${TRIP}`, { method: "PATCH", body: { status: "closed" } }),
      params(TRIP),
    );
    expect(anonymous.status).toBe(401);
  });
});

describe("reminders", () => {
  it("go only to the parents of students who have not signed", async () => {
    const response = await remind(apiRequest(`/api/forms/${TRIP}/remind`, { method: "POST", user: ACCOUNTS.leader }), params(TRIP));
    expect(response.status).toBe(200);
    expect(await readJson<{ sent: number }>(response)).toEqual({ sent: 6 });

    const rows = getDb()
      .prepare(
        "SELECT recipient_id, sender_id, subject, body, translated_body, target_locale, student_id FROM messages WHERE subject = ? ORDER BY recipient_id",
      )
      .all("Field trip to the science museum") as unknown as {
      recipient_id: string;
      sender_id: string;
      subject: string;
      body: string;
      translated_body: string | null;
      target_locale: string | null;
      student_id: string;
    }[];
    // Sofia's parent has already signed, so no reminder goes to that family.
    expect(rows.map((row) => row.recipient_id).sort()).toEqual([
      "par_amina",
      "par_fatou",
      "par_jordan",
      "par_jordan",
      "par_kenji",
      "par_wei",
    ]);
    expect(rows.every((row) => row.sender_id === "ldr_chen")).toBe(true);
    expect(rows.every((row) => row.body.includes("Field trip to the science museum"))).toBe(true);
    const due = getDb().prepare("SELECT due_date FROM forms WHERE id = ?").get(TRIP) as { due_date: string };
    expect(rows.every((row) => row.body.includes(formatDate(due.due_date)))).toBe(true);
    // Every reminder says where to go and for which child.
    expect(rows.every((row) => row.body.includes(`/parent/forms/${TRIP}?studentId=${row.student_id}`))).toBe(true);
    // A family that reads Chinese gets the reminder in Chinese.
    const wei = rows.find((row) => row.recipient_id === "par_wei");
    expect(wei?.target_locale).toBe("zh");
    expect(wei?.translated_body).toContain(`/parent/forms/${TRIP}?studentId=${wei?.student_id}`);
    expect(rows.filter((row) => row.recipient_id !== "par_wei").every((row) => row.translated_body === null)).toBe(true);
    // One message per child, so the two messages to Jordan are about different children.
    expect(new Set(rows.map((row) => row.student_id)).size).toBe(6);
  });

  it("are sent by the creator of a class form", async () => {
    await patchForm(
      apiRequest(`/api/forms/${DRAFT}`, { method: "PATCH", user: ACCOUNTS.teacher, body: { status: "published" } }),
      params(DRAFT),
    );
    const response = await remind(apiRequest(`/api/forms/${DRAFT}/remind`, { method: "POST", user: ACCOUNTS.teacher }), params(DRAFT));
    expect(response.status).toBe(200);
    // Of the six students in grade 5 maths, two have a linked parent.
    expect(await readJson<{ sent: number }>(response)).toEqual({ sent: 2 });
  });

  it("are refused for a form a family cannot open", async () => {
    // A draft is not visible to families, so there is nothing to remind them about.
    const draft = await remind(apiRequest(`/api/forms/${DRAFT}/remind`, { method: "POST", user: ACCOUNTS.teacher }), params(DRAFT));
    expect(draft.status).toBe(400);

    await patchForm(
      apiRequest(`/api/forms/${TRIP}`, { method: "PATCH", user: ACCOUNTS.leader, body: { status: "closed" } }),
      params(TRIP),
    );
    const closed = await remind(apiRequest(`/api/forms/${TRIP}/remind`, { method: "POST", user: ACCOUNTS.leader }), params(TRIP));
    expect(closed.status).toBe(400);

    const sent = getDb()
      .prepare("SELECT COUNT(*) AS n FROM messages WHERE subject IN (?, ?)")
      .get("Maths games afternoon", "Field trip to the science museum") as { n: number };
    expect(sent.n).toBe(0);
  });

  it("need a signed-in educator who may manage the form", async () => {
    expect((await remind(apiRequest(`/api/forms/${TRIP}/remind`, { method: "POST" }), params(TRIP))).status).toBe(401);
    expect((await remind(apiRequest(`/api/forms/${TRIP}/remind`, { method: "POST", user: ACCOUNTS.parent }), params(TRIP))).status).toBe(403);
    expect(
      (await remind(apiRequest(`/api/forms/${TRIP}/remind`, { method: "POST", user: ACCOUNTS.otherTeacher }), params(TRIP))).status,
    ).toBe(404);
  });
});

describe("CSV export", () => {
  it("has a header, one row per response and the download headers", async () => {
    const response = await exportCsv(apiRequest(`/api/forms/${TRIP}/export`, { user: ACCOUNTS.leader }), params(TRIP));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(response.headers.get("content-disposition")).toBe(`attachment; filename="form-${TRIP}-responses.csv"`);

    const lines = (await response.text()).trim().split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(
      '"student","grade","parent","signed_name","signed_at","Emergency phone number","I give permission for my child to take part in this trip."',
    );
    expect(lines[1]).toMatch(/^"Sofia Martinez","4","Rosa Martinez","Rosa Martinez","[^"]+","555-0142","yes"$/);
  });

  it("quotes every cell, doubles quotes and neutralises formulas", async () => {
    const created = await readJson<{ id: string }>(
      await createForm(
        apiRequest("/api/forms", {
          method: "POST",
          user: ACCOUNTS.leader,
          body: {
            title: "Contact details",
            audience: "school",
            dueDate: "2026-12-30",
            fields: [
              { label: "Phone", type: "text", required: true },
              { label: "Notes", type: "text", required: false },
            ],
            status: "published",
          },
        }),
      ),
    );
    await respond(
      apiRequest(`/api/parent/forms/${created.id}/respond`, {
        method: "POST",
        user: ACCOUNTS.parent,
        body: {
          studentId: "stu_maya",
          answers: { f1: "=SUM(A1:A2)", f2: 'He said "yes"' },
          signedName: "@Jordan Lin",
          attested: true,
        },
      }),
      params(created.id),
    );

    const csv = await (await exportCsv(apiRequest(`/api/forms/${created.id}/export`, { user: ACCOUNTS.leader }), params(created.id))).text();
    const row = csv.trim().split("\n")[1];
    expect(row).toContain('"\'=SUM(A1:A2)"');
    expect(row).toContain('"He said ""yes"""');
    expect(row).toContain('"\'@Jordan Lin"');
  });

  it("needs a signed-in educator who may manage the form", async () => {
    expect((await exportCsv(apiRequest(`/api/forms/${TRIP}/export`), params(TRIP))).status).toBe(401);
    expect((await exportCsv(apiRequest(`/api/forms/${TRIP}/export`, { user: ACCOUNTS.parent }), params(TRIP))).status).toBe(403);
    expect((await exportCsv(apiRequest(`/api/forms/${TRIP}/export`, { user: ACCOUNTS.otherTeacher }), params(TRIP))).status).toBe(404);
  });
});

describe("pending actions", () => {
  interface Overview {
    unreadMessages: number;
    pendingAbsenceReports: number;
    pendingActions: { id: string; kind: string; href: string; labelKey: string; vars?: Record<string, string | number>; date?: string }[];
  }

  const overview = async (user = ACCOUNTS.parent): Promise<Overview> =>
    readJson<Overview>(await parentOverview(apiRequest("/api/parent/overview", { user })));

  it("lists the forms awaiting a signature and the unread message", async () => {
    const body = await overview();
    expect(body.unreadMessages).toBe(1);
    expect(body.pendingAbsenceReports).toBe(0);
    expect(body.pendingActions.filter((action) => action.kind === "form")).toHaveLength(2);
    expect(body.pendingActions.map((action) => action.kind)).toEqual(["form", "form", "message"]);
    expect(body.pendingActions[0]).toMatchObject({
      kind: "form",
      href: `/parent/forms/${TRIP}?studentId=stu_leo`,
      labelKey: "pending.form",
    });
    expect(body.pendingActions[0].vars).toMatchObject({ child: "Leo Lin", title: "Field trip to the science museum" });
    expect(body.pendingActions[2]).toMatchObject({ kind: "message", href: "/parent/messages", labelKey: "pending.messages" });
    expect(body.pendingActions[2].vars).toMatchObject({ count: 1 });
  });

  it("drops a form once it is signed", async () => {
    await respond(
      apiRequest(`/api/parent/forms/${TRIP}/respond`, {
        method: "POST",
        user: ACCOUNTS.parent,
        body: { studentId: "stu_maya", answers: SIGNED, signedName: "Jordan Lin", attested: true },
      }),
      params(TRIP),
    );
    const body = await overview();
    expect(body.pendingActions.filter((action) => action.kind === "form")).toHaveLength(1);
  });

  it("asks for a consent decision and shows a pending absence report", async () => {
    getDb().prepare("DELETE FROM consents WHERE student_id = 'stu_maya'").run();
    await reportAbsence(
      apiRequest("/api/parent/absence", {
        method: "POST",
        user: ACCOUNTS.parent,
        body: { studentId: "stu_maya", date: "2026-12-21", reason: "Dentist" },
      }),
    );

    const body = await overview();
    expect(body.pendingAbsenceReports).toBe(1);
    const consent = body.pendingActions.find((action) => action.kind === "consent");
    expect(consent).toMatchObject({ href: "/parent/children/stu_maya", labelKey: "pending.consent" });
    expect(consent?.vars).toMatchObject({ child: "Maya Lin" });
    const absence = body.pendingActions.find((action) => action.kind === "absence");
    expect(absence).toMatchObject({ href: "/parent/children/stu_maya", labelKey: "pending.absence" });
    expect(absence?.vars).toMatchObject({ child: "Maya Lin" });
    // The date stays an ISO day here; the page formats it in the language it is rendering.
    expect(absence?.date).toBe("2026-12-21");
  });

  it("has no form left for a family that has signed", async () => {
    // Rosa has signed the only form addressed to her child; her unread message still shows.
    const body = await overview(ACCOUNTS.otherParent);
    expect(body.pendingActions.map((action) => action.kind)).toEqual(["message"]);
  });
});
