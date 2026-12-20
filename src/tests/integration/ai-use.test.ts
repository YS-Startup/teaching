import { describe, expect, it } from "vitest";
import { POST as submit } from "@/app/api/student/assignments/[id]/submit/route";
import { GET as childDetail } from "@/app/api/parent/children/[id]/route";
import { findUserById } from "@/lib/auth/user";
import { getDb } from "@/lib/db/connection";
import { getAssignmentForStudent, submitAssignment } from "@/lib/services/student";
import { getSubmissionForTeacher } from "@/lib/services/teacher";
import { AI_USE_NOTE_MAX, type Role } from "@/lib/types";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";

useTestDb();

const submitTo = (
  id: string,
  body: Record<string, unknown>,
  user: { id: string; role: Role } | null = ACCOUNTS.student,
) =>
  submit(apiRequest(`/api/student/assignments/${id}/submit`, { method: "POST", body, user: user ?? undefined }), {
    params: Promise.resolve({ id }),
  });

const childOf = (parent: { id: string; role: Role }, studentId: string) =>
  childDetail(apiRequest(`/api/parent/children/${studentId}`, { user: parent }), {
    params: Promise.resolve({ id: studentId }),
  });

function storedNote(submissionId: string): string | null {
  const row = getDb()
    .prepare("SELECT ai_use_note FROM submissions WHERE id = ?")
    .get(submissionId) as { ai_use_note: string | null } | undefined;
  return row?.ai_use_note ?? null;
}

describe("AI-use statement", () => {
  it("requires a signed-in student", async () => {
    expect((await submitTo("asg_frac_add", { answers: { q1: "0" } }, null)).status).toBe(401);
    expect((await submitTo("asg_frac_add", { answers: { q1: "0" } }, ACCOUNTS.parent)).status).toBe(403);
  });

  it("stores the statement and shows it to the teacher and to the student", async () => {
    const response = await submitTo("asg_frac_add", {
      answers: { q1: "0", q2: "0", q3: "1/2", q4: "4/3" },
      aiUseNote: "  I asked the study partner for a hint on question 3.  ",
    });
    expect(response.status).toBe(200);
    const submissionId = `sub_asg_frac_add_${ACCOUNTS.student.id}`;
    expect(storedNote(submissionId)).toBe("I asked the study partner for a hint on question 3.");

    const forTeacher = getSubmissionForTeacher(ACCOUNTS.teacher.id, submissionId);
    expect(forTeacher?.aiUseNote).toBe("I asked the study partner for a hint on question 3.");
    // A teacher who does not teach the class never sees the submission.
    expect(getSubmissionForTeacher(ACCOUNTS.otherTeacher.id, submissionId)).toBeNull();

    const forStudent = getAssignmentForStudent(ACCOUNTS.student.id, "asg_frac_add");
    expect(forStudent?.submission.aiUseNote).toBe("I asked the study partner for a hint on question 3.");
  });

  it("shows the statement to the parent of the child who wrote it", async () => {
    await submitTo("asg_food_chains", { answers: { q1: "1", q2: "0" }, aiUseNote: "No AI was used." });
    const response = await childOf(ACCOUNTS.parent, ACCOUNTS.student.id);
    expect(response.status).toBe(200);
    const body = await readJson<{ assignments: { id: string; aiUseNote: string | null }[] }>(response);
    const assignment = body.assignments.find((item) => item.id === "asg_food_chains");
    expect(assignment?.aiUseNote).toBe("No AI was used.");

    // Another family cannot read this child's work at all.
    expect((await childOf(ACCOUNTS.otherParent, ACCOUNTS.student.id)).status).toBe(404);
  });

  it("refuses a statement longer than 500 characters after trimming", async () => {
    const response = await submitTo("asg_frac_add", {
      answers: { q1: "0" },
      aiUseNote: "x".repeat(AI_USE_NOTE_MAX + 1),
    });
    expect(response.status).toBe(400);
    const body = await readJson<{ error: { code: string } }>(response);
    expect(body.error.code).toBe("invalid");

    const submissionId = `sub_asg_frac_add_${ACCOUNTS.student.id}`;
    expect(storedNote(submissionId)).toBeNull();
    const detail = getAssignmentForStudent(ACCOUNTS.student.id, "asg_frac_add");
    expect(detail?.submission.status).toBe("assigned");

    // Spaces around the statement do not count towards the limit.
    const allowed = await submitTo("asg_frac_add", {
      answers: { q1: "0" },
      aiUseNote: `  ${"x".repeat(AI_USE_NOTE_MAX)}  `,
    });
    expect(allowed.status).toBe(200);
    expect(storedNote(submissionId)).toHaveLength(AI_USE_NOTE_MAX);
  });

  it("counts an emoji as one character, not two", async () => {
    const tooLong = await submitTo("asg_frac_add", {
      answers: { q1: "0" },
      aiUseNote: "🙂".repeat(AI_USE_NOTE_MAX + 1),
    });
    expect(tooLong.status).toBe(400);

    const allowed = await submitTo("asg_frac_add", {
      answers: { q1: "0" },
      aiUseNote: "🙂".repeat(AI_USE_NOTE_MAX),
    });
    expect(allowed.status).toBe(200);
    const stored = storedNote(`sub_asg_frac_add_${ACCOUNTS.student.id}`);
    expect([...stored!]).toHaveLength(AI_USE_NOTE_MAX);
  });

  it("refuses a statement that is not text", async () => {
    const response = await submitTo("asg_frac_add", { answers: { q1: "0" }, aiUseNote: 42 });
    expect(response.status).toBe(400);
    expect(getAssignmentForStudent(ACCOUNTS.student.id, "asg_frac_add")?.submission.status).toBe("assigned");
  });

  it("is not returned before the work is turned in", async () => {
    const detail = getAssignmentForStudent(ACCOUNTS.student.id, "asg_frac_add");
    expect(detail?.submission.status).toBe("assigned");
    expect(detail?.submission.aiUseNote).toBeNull();

    const early = getDb()
      .prepare("SELECT COUNT(*) AS n FROM submissions WHERE status = 'assigned' AND ai_use_note IS NOT NULL")
      .get() as { n: number };
    expect(early.n).toBe(0);
  });

  it("leaves the statement null when none is given", async () => {
    const response = await submitTo("asg_frac_add", { answers: { q1: "0", q2: "0", q3: "1/2", q4: "4/3" } });
    expect(response.status).toBe(200);
    const submissionId = `sub_asg_frac_add_${ACCOUNTS.student.id}`;
    expect(storedNote(submissionId)).toBeNull();
    expect(getSubmissionForTeacher(ACCOUNTS.teacher.id, submissionId)?.aiUseNote).toBeNull();
    const body = await readJson<{ assignments: { id: string; aiUseNote: string | null }[] }>(
      await childOf(ACCOUNTS.parent, ACCOUNTS.student.id),
    );
    expect(body.assignments.find((item) => item.id === "asg_frac_add")?.aiUseNote).toBeNull();
  });

  it("treats a blank statement as none, and never stores more than 500 characters", () => {
    const student = findUserById(ACCOUNTS.student.id)!;
    submitAssignment(student, "asg_frac_add", { q1: "0" }, "   ");
    expect(storedNote(`sub_asg_frac_add_${ACCOUNTS.student.id}`)).toBeNull();

    const other = getDb()
      .prepare(
        "SELECT student_id FROM submissions WHERE assignment_id = 'asg_frac_add' AND status = 'assigned' AND student_id != ? LIMIT 1",
      )
      .get(ACCOUNTS.student.id) as { student_id: string } | undefined;
    expect(other).toBeDefined();
    submitAssignment(findUserById(other!.student_id)!, "asg_frac_add", { q1: "0" }, "y".repeat(AI_USE_NOTE_MAX + 50));
    expect(storedNote(`sub_asg_frac_add_${other!.student_id}`)).toHaveLength(AI_USE_NOTE_MAX);
  });

  it("seeds statements on existing submissions, including one that says none was used", async () => {
    expect(storedNote("sub_asg_frac_equiv_stu_maya")).toBe("None. I worked it out on my own.");
    expect(storedNote("sub_asg_eco_vocab_stu_maya")).toContain("study partner");

    const forTeacher = getSubmissionForTeacher(ACCOUNTS.teacher.id, "sub_asg_frac_equiv_stu_maya");
    expect(forTeacher?.aiUseNote).toBe("None. I worked it out on my own.");

    const body = await readJson<{ assignments: { id: string; aiUseNote: string | null }[] }>(
      await childOf(ACCOUNTS.parent, ACCOUNTS.student.id),
    );
    expect(body.assignments.find((item) => item.id === "asg_eco_vocab")?.aiUseNote).toContain("study partner");
  });
});
