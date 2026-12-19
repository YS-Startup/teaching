import { describe, expect, it } from "vitest";
import { GET as listAssignments } from "@/app/api/student/assignments/route";
import { POST as submit } from "@/app/api/student/assignments/[id]/submit/route";
import { GET as studentOverview } from "@/app/api/student/overview/route";
import { getAssignmentForStudent } from "@/lib/services/student";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { Question } from "@/lib/types";

useTestDb();

const submitTo = (id: string, answers: Record<string, string>, user = ACCOUNTS.student) =>
  submit(apiRequest(`/api/student/assignments/${id}/submit`, { method: "POST", body: { answers }, user }), {
    params: Promise.resolve({ id }),
  });

describe("student assignments", () => {
  it("lists the student's published assignments with status", async () => {
    const response = await listAssignments(apiRequest("/api/student/assignments", { user: ACCOUNTS.student }));
    expect(response.status).toBe(200);
    const { assignments } = await readJson<{ assignments: { id: string; status: string; className: string }[] }>(response);
    expect(assignments.length).toBeGreaterThanOrEqual(6);
    const fractions = assignments.find((item) => item.id === "asg_frac_add");
    expect(fractions?.status).toBe("assigned");
    expect(fractions?.className).toBe("Grade 5 Math");
    expect(assignments.every((item) => item.className.startsWith("Grade 5"))).toBe(true);
  });

  it("does not send answers or explanations before a student submits", () => {
    const detail = getAssignmentForStudent(ACCOUNTS.student.id, "asg_frac_add");
    expect(detail).not.toBeNull();
    const questions = detail!.questions as Question[];
    expect(questions).toHaveLength(4);
    for (const question of questions) {
      expect(question).not.toHaveProperty("correctIndex");
      expect(question).not.toHaveProperty("acceptedAnswers");
      expect(question).not.toHaveProperty("explanation");
    }
    expect(detail!.submission.status).toBe("assigned");
    expect(detail!.submission.breakdown).toBeNull();
  });

  it("scores a submission and refuses a second one", async () => {
    const response = await submitTo("asg_frac_add", { q1: "0", q2: "0", q3: "1/2", q4: "4/3" });
    expect(response.status).toBe(200);
    const result = await readJson<{ status: string; score: number; maxScore: number; needsReview: boolean }>(response);
    expect(result.score).toBe(6);
    expect(result.maxScore).toBe(6);
    expect(result.needsReview).toBe(false);
    expect(result.status).toBe("graded");

    const again = await submitTo("asg_frac_add", { q1: "1" });
    expect(again.status).toBe(409);
  });

  it("marks wrong and missing answers as wrong, not as errors", async () => {
    const response = await submitTo("asg_food_chains", { q1: "1", q2: "0" });
    expect(response.status).toBe(200);
    const result = await readJson<{ score: number; maxScore: number }>(response);
    expect(result.score).toBe(1);
    expect(result.maxScore).toBe(4);
  });

  it("ignores answer values that are not valid options", async () => {
    const response = await submitTo("asg_main_idea", { q1: "99", q2: "0", q3: "2" });
    const result = await readJson<{ score: number }>(response);
    expect(result.score).toBe(1);
  });

  it("returns the result and explanations after submission", async () => {
    const response = await submitTo("asg_frac_word", { q1: "0", q2: "1/4", q3: "0" });
    expect(response.status).toBe(200);
    const detail = getAssignmentForStudent(ACCOUNTS.student.id, "asg_frac_word");
    expect(detail!.submission.status).not.toBe("assigned");
    expect(detail!.submission.breakdown).toHaveLength(3);
    expect(detail!.questions[0]).toHaveProperty("explanation");
  });

  it("sends a short answer with no accepted list to the teacher", async () => {
    // The teacher publishes a quiz with an open-ended item.
    const { POST: createAssignment } = await import("@/app/api/teacher/assignments/route");
    const created = await createAssignment(
      apiRequest("/api/teacher/assignments", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: {
          classId: "cls_g5math",
          title: "Open response",
          dueDate: "2027-01-15",
          status: "published",
          questions: [{ type: "short_answer", prompt: "Explain in one sentence.", points: 2, acceptedAnswers: [] }],
        },
      }),
    );
    expect(created.status).toBe(201);
    const { id } = await readJson<{ id: string }>(created);

    const response = await submitTo(id, { q1: "Because it works." });
    const result = await readJson<{ status: string; needsReview: boolean }>(response);
    expect(result.needsReview).toBe(true);
    expect(result.status).toBe("submitted");
  });

  it("will not let a student submit work for a class they are not in", async () => {
    const response = await submitTo("asg_linear", { q1: "0" });
    expect(response.status).toBe(404);
  });

  it("shows approved feedback and hides drafts", () => {
    const approved = getAssignmentForStudent(ACCOUNTS.student.id, "asg_frac_equiv");
    expect(approved!.submission.feedbackStatus).toBe("approved");
    expect(approved!.submission.feedback).toContain("Maya");

    const rows = getDb()
      .prepare("SELECT id, feedback, feedback_status FROM submissions WHERE feedback_status = 'draft' LIMIT 1")
      .all() as unknown as { id: string; feedback: string | null; feedback_status: string }[];
    expect(rows.length).toBe(1);
    const draft = getDb()
      .prepare("SELECT assignment_id, student_id FROM submissions WHERE id = ?")
      .get(rows[0].id) as { assignment_id: string; student_id: string };
    const detail = getAssignmentForStudent(draft.student_id, draft.assignment_id);
    expect(detail!.submission.feedbackStatus).toBe("draft");
    expect(detail!.submission.feedback).toBeNull();
  });

  it("builds the dashboard from the student's own data", async () => {
    const response = await studentOverview(apiRequest("/api/student/overview", { user: ACCOUNTS.student }));
    expect(response.status).toBe(200);
    const body = await readJson<{
      student: { name: string };
      dueSoon: unknown[];
      spaces: { id: string }[];
      tutorAccess: { allowed: boolean };
      literacy: { completed: number; total: number };
    }>(response);
    expect(body.student.name).toBe("Maya Lin");
    expect(body.dueSoon.length).toBeGreaterThan(0);
    expect(body.spaces.map((space) => space.id)).toContain("spc_fractions");
    expect(body.spaces.some((space) => space.id === "spc_mult_draft")).toBe(false);
    expect(body.tutorAccess.allowed).toBe(true);
    expect(body.literacy.total).toBe(5);
    expect(body.literacy.completed).toBe(2);
  });
});
