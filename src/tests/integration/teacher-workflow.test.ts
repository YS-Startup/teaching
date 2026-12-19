import { describe, expect, it } from "vitest";
import { POST as lessonPlan } from "@/app/api/teacher/ai/lesson-plan/route";
import { POST as quiz } from "@/app/api/teacher/ai/quiz/route";
import { POST as createAssignment } from "@/app/api/teacher/assignments/route";
import { GET as classDetail } from "@/app/api/teacher/classes/[id]/route";
import { POST as generateFeedback, PATCH as saveFeedback } from "@/app/api/teacher/submissions/[id]/feedback/route";
import { GET as monitor } from "@/app/api/teacher/tutor/monitor/route";
import { POST as createSpace } from "@/app/api/teacher/spaces/route";
import { PATCH as updateSpace } from "@/app/api/teacher/spaces/[id]/route";
import { GET as studentAssignments } from "@/app/api/student/assignments/route";
import { getAssignmentForStudent } from "@/lib/services/student";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { Question, SpaceGuardrails } from "@/lib/types";

useTestDb();

const params = (id: string) => ({ params: Promise.resolve({ id }) });

function awaitingSubmission(): { id: string; student_id: string; assignment_id: string } {
  const row = getDb()
    .prepare(
      `SELECT s.id, s.student_id, s.assignment_id FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id JOIN classes c ON c.id = a.class_id
       WHERE c.teacher_id = 'tch_rivera' AND s.status = 'submitted' AND s.feedback_status = 'none' LIMIT 1`,
    )
    .get() as { id: string; student_id: string; assignment_id: string } | undefined;
  if (!row) throw new Error("seed has no submission awaiting feedback");
  return row;
}

describe("planning with AI drafts", () => {
  it("drafts a lesson plan from the teacher's input", async () => {
    const response = await lessonPlan(
      apiRequest("/api/teacher/ai/lesson-plan", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { classId: "cls_g5math", topic: "Adding fractions", durationMinutes: 45, notes: "Use a visual model" },
      }),
    );
    expect(response.status).toBe(200);
    const body = await readJson<{
      data: { title: string; objective: string; activities: { minutes: number }[]; differentiation: { support: string } };
      provider: string;
      aiGenerated: true;
    }>(response);
    expect(body.aiGenerated).toBe(true);
    expect(body.data.title).toContain("Adding fractions");
    expect(body.data.objective.length).toBeGreaterThan(20);
    expect(body.data.activities.length).toBeGreaterThan(0);
    const minutes = body.data.activities.reduce((sum, activity) => sum + activity.minutes, 0);
    expect(minutes).toBeLessThan(45);
    expect(body.data.differentiation.support.length).toBeGreaterThan(10);

    const audit = getDb()
      .prepare("SELECT feature, status, actor_id FROM ai_audit_log ORDER BY created_at DESC LIMIT 1")
      .get() as { feature: string; status: string; actor_id: string };
    expect(audit).toMatchObject({ feature: "lesson_plan", status: "drafted", actor_id: "tch_rivera" });
  });

  it("requires a topic", async () => {
    const response = await lessonPlan(
      apiRequest("/api/teacher/ai/lesson-plan", { method: "POST", user: ACCOUNTS.teacher, body: { topic: "  " } }),
    );
    expect(response.status).toBe(400);
  });

  it("drafts a quiz with an answer key and a rubric", async () => {
    const response = await quiz(
      apiRequest("/api/teacher/ai/quiz", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { classId: "cls_g5math", topic: "Adding fractions", questionCount: 4, notes: "" },
      }),
    );
    expect(response.status).toBe(200);
    const body = await readJson<{ data: { questions: Question[]; rubric: { criterion: string }[] } }>(response);
    expect(body.data.questions).toHaveLength(4);
    for (const question of body.data.questions) {
      expect(question.prompt.length).toBeGreaterThan(5);
      if (question.type === "multiple_choice") {
        expect(question.options!.length).toBeGreaterThanOrEqual(2);
        expect(question.correctIndex).toBeGreaterThanOrEqual(0);
      }
    }
    expect(body.data.rubric.length).toBeGreaterThan(0);
  });

  it("refuses planning tools to other roles", async () => {
    const response = await quiz(
      apiRequest("/api/teacher/ai/quiz", { method: "POST", user: ACCOUNTS.leader, body: { topic: "Fractions" } }),
    );
    expect(response.status).toBe(403);
  });
});

describe("publishing an assignment", () => {
  const questions = [
    { type: "multiple_choice", prompt: "What is 1/4 + 1/4?", options: ["1/2", "2/8", "1/8"], correctIndex: 0, points: 1 },
    { type: "short_answer", prompt: "What is 5/8 − 2/8?", acceptedAnswers: ["3/8"], points: 2 },
  ];

  it("creates a draft that students cannot see", async () => {
    const created = await createAssignment(
      apiRequest("/api/teacher/assignments", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { classId: "cls_g5math", title: "Draft quiz", dueDate: "2027-02-01", status: "draft", questions },
      }),
    );
    expect(created.status).toBe(201);
    const { id } = await readJson<{ id: string }>(created);
    const row = getDb().prepare("SELECT a.status, s.max_score FROM assignments a LEFT JOIN submissions s ON s.assignment_id = a.id WHERE a.id = ?").get(id) as {
      status: string;
      max_score: number | null;
    };
    expect(row.status).toBe("draft");
    expect(row.max_score).toBeNull();
  });

  it("publishes to the class, hides the key, and gives every student a submission", async () => {
    const created = await createAssignment(
      apiRequest("/api/teacher/assignments", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: {
          classId: "cls_g5math",
          title: "AI quiz on fractions",
          dueDate: "2027-02-01",
          status: "published",
          aiGenerated: true,
          questions,
        },
      }),
    );
    expect(created.status).toBe(201);
    const { id } = await readJson<{ id: string }>(created);

    const count = getDb().prepare("SELECT COUNT(*) AS n FROM submissions WHERE assignment_id = ?").get(id) as { n: number };
    expect(count.n).toBe(6);

    const detail = getAssignmentForStudent(ACCOUNTS.student.id, id)!;
    expect(detail.questions).toHaveLength(2);
    expect(detail.questions[0]).not.toHaveProperty("correctIndex");
    expect(detail.questions[1]).not.toHaveProperty("acceptedAnswers");
    expect(detail.submission.maxScore).toBe(3);

    const listed = await studentAssignments(apiRequest("/api/student/assignments", { user: ACCOUNTS.student }));
    const { assignments } = await readJson<{ assignments: { id: string }[] }>(listed);
    expect(assignments.some((item) => item.id === id)).toBe(true);

    const audit = getDb()
      .prepare("SELECT status FROM ai_audit_log WHERE feature = 'quiz' ORDER BY created_at DESC LIMIT 1")
      .get() as { status: string };
    expect(audit.status).toBe("published_by_teacher");
  });

  it("rejects an invalid question set", async () => {
    const response = await createAssignment(
      apiRequest("/api/teacher/assignments", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: {
          classId: "cls_g5math",
          title: "Broken",
          dueDate: "2027-02-01",
          questions: [{ type: "multiple_choice", prompt: "Pick one", options: ["only one"], correctIndex: 0 }],
        },
      }),
    );
    expect(response.status).toBe(400);
  });

  it("rejects a missing due date and another teacher's class", async () => {
    const noDate = await createAssignment(
      apiRequest("/api/teacher/assignments", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { classId: "cls_g5math", title: "No date", dueDate: "soon", questions },
      }),
    );
    expect(noDate.status).toBe(400);
    const otherClass = await createAssignment(
      apiRequest("/api/teacher/assignments", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { classId: "cls_g7math", title: "Not mine", dueDate: "2027-02-01", questions },
      }),
    );
    expect(otherClass.status).toBe(403);
  });
});

describe("feedback: draft, edit, approve", () => {
  it("generates a draft that the student cannot see", async () => {
    const submission = awaitingSubmission();
    const response = await generateFeedback(
      apiRequest(`/api/teacher/submissions/${submission.id}/feedback`, { method: "POST", user: ACCOUNTS.teacher }),
      params(submission.id),
    );
    expect(response.status).toBe(200);
    const body = await readJson<{ draft: string; strengths: string; nextSteps: string }>(response);
    expect(body.draft.length).toBeGreaterThan(20);
    expect(body.strengths.length).toBeGreaterThan(10);

    const row = getDb().prepare("SELECT ai_draft, feedback_status, feedback FROM submissions WHERE id = ?").get(submission.id) as {
      ai_draft: string;
      feedback_status: string;
      feedback: string | null;
    };
    expect(row.feedback_status).toBe("draft");
    expect(row.ai_draft).toBe(body.draft);
    expect(row.feedback).toBeNull();

    const studentView = getAssignmentForStudent(submission.student_id, submission.assignment_id)!;
    expect(studentView.submission.feedback).toBeNull();
  });

  it("releases the teacher's edited text on approval", async () => {
    const submission = awaitingSubmission();
    await generateFeedback(
      apiRequest(`/api/teacher/submissions/${submission.id}/feedback`, { method: "POST", user: ACCOUNTS.teacher }),
      params(submission.id),
    );
    const edited = "Maya, your method for finding a common denominator was clear. Next step: write the denominator change on every line.";
    const approved = await saveFeedback(
      apiRequest(`/api/teacher/submissions/${submission.id}/feedback`, {
        method: "PATCH",
        user: ACCOUNTS.teacher,
        body: { action: "approve", feedback: edited },
      }),
      params(submission.id),
    );
    expect(approved.status).toBe(200);
    expect(await readJson<{ feedbackStatus: string; status: string }>(approved)).toMatchObject({
      feedbackStatus: "approved",
      status: "graded",
    });

    const row = getDb()
      .prepare("SELECT feedback, ai_draft, graded_by FROM submissions WHERE id = ?")
      .get(submission.id) as { feedback: string; ai_draft: string; graded_by: string };
    // What is stored, and what the student sees, is the teacher's text.
    expect(row.feedback).toBe(edited);
    expect(row.ai_draft).not.toBe(edited);
    expect(row.graded_by).toBe("tch_rivera");

    const studentView = getAssignmentForStudent(submission.student_id, submission.assignment_id)!;
    expect(studentView.submission.feedback).toBe(edited);
  });

  it("will not approve empty feedback", async () => {
    const submission = awaitingSubmission();
    const response = await saveFeedback(
      apiRequest(`/api/teacher/submissions/${submission.id}/feedback`, {
        method: "PATCH",
        user: ACCOUNTS.teacher,
        body: { action: "approve", feedback: "   " },
      }),
      params(submission.id),
    );
    expect(response.status).toBe(400);
  });

  it("returns a draft to the queue", async () => {
    const submission = awaitingSubmission();
    await generateFeedback(
      apiRequest(`/api/teacher/submissions/${submission.id}/feedback`, { method: "POST", user: ACCOUNTS.teacher }),
      params(submission.id),
    );
    const returned = await saveFeedback(
      apiRequest(`/api/teacher/submissions/${submission.id}/feedback`, {
        method: "PATCH",
        user: ACCOUNTS.teacher,
        body: { action: "return" },
      }),
      params(submission.id),
    );
    expect(returned.status).toBe(200);
    const row = getDb().prepare("SELECT feedback_status, ai_draft, status FROM submissions WHERE id = ?").get(submission.id) as {
      feedback_status: string;
      ai_draft: string | null;
      status: string;
    };
    expect(row).toMatchObject({ feedback_status: "none", ai_draft: null, status: "submitted" });
  });

  it("keeps another teacher out of a submission", async () => {
    const submission = awaitingSubmission();
    const response = await generateFeedback(
      apiRequest(`/api/teacher/submissions/${submission.id}/feedback`, { method: "POST", user: ACCOUNTS.otherTeacher }),
      params(submission.id),
    );
    expect(response.status).toBe(403);
  });

  it("records each step in the audit log", async () => {
    const first = awaitingSubmission();
    await generateFeedback(
      apiRequest(`/api/teacher/submissions/${first.id}/feedback`, { method: "POST", user: ACCOUNTS.teacher }),
      params(first.id),
    );
    await saveFeedback(
      apiRequest(`/api/teacher/submissions/${first.id}/feedback`, {
        method: "PATCH",
        user: ACCOUNTS.teacher,
        body: { action: "approve", feedback: "Well reasoned. Keep showing each step." },
      }),
      params(first.id),
    );
    const second = awaitingSubmission();
    await generateFeedback(
      apiRequest(`/api/teacher/submissions/${second.id}/feedback`, { method: "POST", user: ACCOUNTS.teacher }),
      params(second.id),
    );
    await saveFeedback(
      apiRequest(`/api/teacher/submissions/${second.id}/feedback`, {
        method: "PATCH",
        user: ACCOUNTS.teacher,
        body: { action: "return" },
      }),
      params(second.id),
    );
    const rows = getDb()
      .prepare("SELECT status FROM ai_audit_log WHERE feature = 'feedback' ORDER BY created_at")
      .all() as unknown as { status: string }[];
    expect(rows.map((row) => row.status)).toEqual(
      expect.arrayContaining(["drafted", "approved_by_teacher", "return"]),
    );
  });
});

describe("class page and tutor spaces", () => {
  it("shows the roster with early-warning status and factors", async () => {
    const response = await classDetail(apiRequest("/api/teacher/classes/cls_g5math", { user: ACCOUNTS.teacher }), params("cls_g5math"));
    expect(response.status).toBe(200);
    const body = await readJson<{
      students: { id: string; level: string; factors: { id: string }[]; attendanceRate: number }[];
      assignments: { id: string; assigned: number }[];
      spaces: { id: string }[];
    }>(response);
    expect(body.students).toHaveLength(6);
    expect(body.students.every((student) => ["on_track", "watch", "concern"].includes(student.level))).toBe(true);
    const withFactors = body.students.filter((student) => student.factors.length > 0);
    for (const student of withFactors) {
      expect(student.level).not.toBe("on_track");
    }
    expect(body.assignments.find((item) => item.id === "asg_frac_add")?.assigned).toBe(6);
    expect(body.spaces.map((space) => space.id)).toContain("spc_fractions");
  });

  it("creates a space with guardrails that students can then see", async () => {
    const created = await createSpace(
      apiRequest("/api/teacher/spaces", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: {
          classId: "cls_g5math",
          title: "Word problems",
          topic: "fraction word problems",
          instructions: "Ask what the question is asking first.",
          guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 2 },
          timeLimitMinutes: 15,
          active: true,
        },
      }),
    );
    expect(created.status).toBe(201);
    const { space } = await readJson<{ space: { id: string; guardrails: SpaceGuardrails; active: boolean } }>(created);
    expect(space.guardrails).toEqual({ noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 2 });

    const { GET: studentSpaces } = await import("@/app/api/student/spaces/route");
    const listed = await studentSpaces(apiRequest("/api/student/spaces", { user: ACCOUNTS.student }));
    const body = await readJson<{ spaces: { id: string }[] }>(listed);
    expect(body.spaces.some((item) => item.id === space.id)).toBe(true);
  });

  it("pauses a space so that students can no longer see it", async () => {
    const patched = await updateSpace(
      apiRequest("/api/teacher/spaces/spc_fractions", {
        method: "PATCH",
        user: ACCOUNTS.teacher,
        body: { active: false },
      }),
      params("spc_fractions"),
    );
    expect(patched.status).toBe(200);
    const { GET: studentSpaces } = await import("@/app/api/student/spaces/route");
    const listed = await studentSpaces(apiRequest("/api/student/spaces", { user: ACCOUNTS.student }));
    const body = await readJson<{ spaces: { id: string }[] }>(listed);
    expect(body.spaces.some((item) => item.id === "spc_fractions")).toBe(false);
  });

  it("keeps another teacher out of a space", async () => {
    const response = await updateSpace(
      apiRequest("/api/teacher/spaces/spc_fractions", { method: "PATCH", user: ACCOUNTS.otherTeacher, body: { active: false } }),
      params("spc_fractions"),
    );
    expect(response.status).toBe(403);
  });

  it("rejects an out-of-range time limit", async () => {
    const response = await createSpace(
      apiRequest("/api/teacher/spaces", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { classId: "cls_g5math", title: "Too long", topic: "x", timeLimitMinutes: 120 },
      }),
    );
    expect(response.status).toBe(400);
  });

  it("lists live sessions for the teacher's classes, with help requests first", async () => {
    const response = await monitor(apiRequest("/api/teacher/tutor/monitor", { user: ACCOUNTS.teacher }));
    expect(response.status).toBe(200);
    const { sessions } = await readJson<{ sessions: { sessionId: string; status: string; helpRequested: boolean }[] }>(response);
    expect(sessions[0]).toMatchObject({ sessionId: "ses_ethan_live", status: "active", helpRequested: true });
    expect(sessions.every((session) => session.sessionId !== "ses_leo_1")).toBe(true);
  });
});
