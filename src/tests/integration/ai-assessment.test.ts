import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as reteach } from "@/app/api/teacher/assignments/[id]/reteach/route";
import { POST as variant } from "@/app/api/teacher/assignments/[id]/variant/route";
import { POST as instructions } from "@/app/api/teacher/assignments/[id]/instructions/route";
import { POST as studentRubric } from "@/app/api/teacher/assignments/[id]/student-rubric/route";
import { POST as aiUse } from "@/app/api/teacher/assignments/[id]/ai-use/route";
import { POST as itemCheck } from "@/app/api/teacher/ai/item-check/route";
import { POST as scoreSuggestion } from "@/app/api/teacher/submissions/[id]/score-suggestion/route";
import { POST as conferencePoints } from "@/app/api/teacher/classes/[id]/conference-points/route";
import { POST as reportComment } from "@/app/api/teacher/classes/[id]/report-comment/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { demoProvider } from "@/lib/ai/providers/demo";
import { findUserById } from "@/lib/auth/user";
import { getDb } from "@/lib/db/connection";
import { addDays, todayISO, todayInZone } from "@/lib/domain/dates";
import type { FeedbackFlag } from "@/lib/domain/feedback-language";
import { getSchool } from "@/lib/services/school";
import { createAssignment } from "@/lib/services/teacher";
import type { ItemCheck } from "@/lib/ai/features/item-check";
import type { PracticeDraft } from "@/lib/ai/features/reteach-practice";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import type { Question, Role, RubricCriterion, User } from "@/lib/types";

useTestDb();
beforeEach(() => resetAiRateLimit());

/** The school's time zone, and its today: the runner's own date can be a day ahead. */
function schoolToday(): string {
  return todayInZone(getSchool(findUserById(ACCOUNTS.teacher.id)!.schoolId).timezone);
}

/** What the attendance record holds for a student over the last 30 days, counted from the school's today. */
function attendanceLast30Days(studentId: string): { present: number; absent: number; late: number; excused: number } {
  const rows = getDb()
    .prepare("SELECT status, COUNT(*) AS n FROM attendance WHERE student_id = ? AND date >= ? AND date <= ? GROUP BY status")
    .all(studentId, addDays(schoolToday(), -30), schoolToday()) as unknown as { status: string; n: number }[];
  const counts: Record<string, number> = Object.fromEntries(rows.map((row) => [row.status, row.n]));
  return { present: counts.present ?? 0, absent: counts.absent ?? 0, late: counts.late ?? 0, excused: counts.excused ?? 0 };
}

interface AiBody<T> {
  data: T;
  provider: string;
  model: string;
  fallback: boolean;
}

type Account = { id: string; role: Role } | null;
type Handler = (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>;

const RUBRIC: RubricCriterion[] = [
  { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
  { id: "working", criterion: "Working shown", lookFor: "Shows each step, not only the result." },
  { id: "accuracy", criterion: "Accuracy", lookFor: "Computes or names correctly." },
];

/** Call a route under /api/teacher/<resource>/[id]/<name>. */
function call(handler: Handler, url: string, id: string, body?: unknown, user: Account = ACCOUNTS.teacher) {
  return handler(apiRequest(url, { method: "POST", body, user: user ?? undefined }), {
    params: Promise.resolve({ id }),
  });
}

function post(url: string, body?: unknown, user: Account = ACCOUNTS.teacher) {
  return itemCheck(apiRequest(url, { method: "POST", body, user: user ?? undefined }));
}

/** The last payload the offline provider was handed. */
async function sentToProvider(run: () => Promise<Response>) {
  const spy = vi.spyOn(demoProvider, "runTool");
  const response = await run();
  const payload = spy.mock.calls.at(-1)?.[1];
  spy.mockRestore();
  return { response, payload: payload as Record<string, unknown> };
}

function audit(feature: string) {
  return getDb()
    .prepare("SELECT actor_id, actor_role, feature, provider, status, summary, flags_json FROM ai_audit_log WHERE feature = ? ORDER BY created_at, id")
    .all(feature) as unknown as {
    actor_id: string;
    actor_role: string;
    feature: string;
    provider: string;
    status: string;
    summary: string;
    flags_json: string;
  }[];
}

function counts() {
  const db = getDb();
  return {
    assignments: (db.prepare("SELECT COUNT(*) AS n FROM assignments").get() as { n: number }).n,
    submissions: (db.prepare("SELECT COUNT(*) AS n FROM submissions").get() as { n: number }).n,
  };
}

/** No student's full name appears anywhere in the value. */
function expectNoFullName(value: unknown) {
  const text = JSON.stringify(value);
  const names = getDb().prepare("SELECT name FROM users WHERE role = 'student'").all() as unknown as { name: string }[];
  for (const { name } of names) expect(text).not.toContain(name);
  expect(text).not.toMatch(/stu_[a-z]+/);
  expect(text).not.toContain("@");
}

/** A published assignment in the teacher's own class, with the given answers turned in. */
function makeAssignment(
  questions: Question[],
  options: { rubric?: RubricCriterion[]; answers?: Record<string, Record<string, string>> } = {},
) {
  const teacher = findUserById(ACCOUNTS.teacher.id) as User;
  const { id } = createAssignment(teacher, {
    classId: "cls_g5math",
    title: "Practice set",
    description: "Show each step.",
    dueDate: addDays(todayISO(), 3),
    questions,
    rubric: options.rubric ?? RUBRIC,
    status: "published",
    aiGenerated: false,
  });
  for (const [studentId, answers] of Object.entries(options.answers ?? {})) {
    getDb()
      .prepare("UPDATE submissions SET answers_json = ?, status = 'submitted', submitted_at = ? WHERE assignment_id = ? AND student_id = ?")
      .run(JSON.stringify(answers), new Date().toISOString(), id, studentId);
  }
  return id;
}

const OPEN_QUESTION: Question = { id: "q1", type: "short_answer", prompt: "Explain why 2/4 equals 1/2.", points: 2, acceptedAnswers: [] };

describe("reteach practice", () => {
  const url = "/api/teacher/assignments/asg_frac_equiv/reteach";

  it("is for the teacher of the assignment only", async () => {
    expect((await call(reteach, url, "asg_frac_equiv", undefined, null)).status).toBe(401);
    expect((await call(reteach, url, "asg_frac_equiv", undefined, ACCOUNTS.student)).status).toBe(403);
    expect((await call(reteach, url, "asg_frac_equiv", undefined, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(reteach, url, "asg_frac_equiv", undefined, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's assignment: reported as missing, so nothing about it leaks.
    expect((await call(reteach, url, "asg_frac_equiv", undefined, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(reteach, "/api/teacher/assignments/asg_linear/reteach", "asg_linear")).status).toBe(404);
    expect((await call(reteach, url, "asg_frac_equiv")).status).toBe(200);
  });

  it("drafts from the questions below 70% correct, sends no student, and saves nothing", async () => {
    const before = counts();
    const { response, payload } = await sentToProvider(() => call(reteach, url, "asg_frac_equiv"));
    const body = await readJson<AiBody<PracticeDraft>>(response);
    expect(body.provider).toBe("demo");
    expect(body.fallback).toBe(false);
    expect(body.data.title).toBe("Reteach practice: Equivalent fractions");
    expect(body.data.questions.length).toBeGreaterThanOrEqual(3);
    expect(body.data.questions.length).toBeLessThanOrEqual(5);
    expect(body.data.questions[0].prompt).toBe("Which fraction is equivalent to 3/5?");

    expect(payload).toEqual({
      assignmentTitle: "Equivalent fractions",
      subject: "Math",
      gradeLevel: 5,
      weakQuestions: [
        {
          prompt: "Which fraction is equivalent to 2/3?",
          correctRate: 0.5,
          commonWrong: "3/6",
          explanation: "2/3 × 2/2 = 4/6.",
        },
      ],
    });
    expectNoFullName(payload);
    expectNoFullName(body.data);
    expect(counts()).toEqual(before);
    expect(audit("reteach_practice")).toEqual([
      {
        actor_id: ACCOUNTS.teacher.id,
        actor_role: "teacher",
        feature: "reteach_practice",
        provider: "demo",
        status: "ok",
        summary: "Equivalent fractions",
        flags_json: "[]",
      },
    ]);
  });

  it("needs work turned in, and a question the class did not get right", async () => {
    const untouched = makeAssignment([{ id: "q1", type: "multiple_choice", prompt: "What is 1/2 + 1/4?", points: 1, options: ["3/4", "2/6"], correctIndex: 0 }]);
    const noWork = await call(reteach, `/api/teacher/assignments/${untouched}/reteach`, untouched);
    expect(noWork.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(noWork)).error.message).toContain("No work has been turned in");

    const allRight = makeAssignment(
      [{ id: "q1", type: "multiple_choice", prompt: "What is 1/2 + 1/4?", points: 1, options: ["3/4", "2/6"], correctIndex: 0 }],
      { answers: { stu_maya: { q1: "0" }, stu_ethan: { q1: "0" } } },
    );
    const noGap = await call(reteach, `/api/teacher/assignments/${allRight}/reteach`, allRight);
    expect(noGap.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(noGap)).error.message).toContain("nothing to reteach");
  });

  it("sends a short answer only when more than one student gave it", async () => {
    const id = makeAssignment(
      [{ id: "q1", type: "short_answer", prompt: "What is 3/4 − 1/4?", points: 2, acceptedAnswers: ["1/2"] }],
      { answers: { stu_maya: { q1: "I asked Maya Lin" }, stu_ethan: { q1: "I asked Maya Lin" }, stu_zara: { q1: "Not sure" } } },
    );
    const { payload } = await sentToProvider(() => call(reteach, `/api/teacher/assignments/${id}/reteach`, id));
    const weak = payload.weakQuestions as { commonWrong: string }[];
    expect(weak).toHaveLength(1);
    // Two students wrote the same wrong answer, so it is the most common one; one student's own words alone are not sent.
    expect(weak[0].commonWrong).toBe("I asked [name]");
    expect(JSON.stringify(payload)).not.toContain("Not sure");
    expectNoFullName(payload);
  });
});

describe("quiz variant", () => {
  const url = "/api/teacher/assignments/asg_frac_add/variant";

  it("is for the teacher of the assignment only", async () => {
    expect((await call(variant, url, "asg_frac_add", undefined, null)).status).toBe(401);
    expect((await call(variant, url, "asg_frac_add", undefined, ACCOUNTS.student)).status).toBe(403);
    expect((await call(variant, url, "asg_frac_add", undefined, ACCOUNTS.leader)).status).toBe(403);
    expect((await call(variant, url, "asg_frac_add", undefined, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(variant, url, "asg_frac_add")).status).toBe(200);
  });

  it("sends the teacher's own questions and rubric, and nothing about a student", async () => {
    const before = counts();
    const { response, payload } = await sentToProvider(() => call(variant, url, "asg_frac_add"));
    const body = await readJson<AiBody<PracticeDraft> & { unchanged: number[] }>(response);
    expect(body.data.title).toBe("Adding fractions with unlike denominators (form B)");
    expect(body.data.questions).toHaveLength(4);
    expect(body.data.questions[0].prompt).toBe("What is 1/4 + 3/8?");
    expect(body.data.questions[0].options[body.data.questions[0].correctIndex]).toBe("5/8");
    expect(body.unchanged).toEqual([]);
    expect(body.data.rubric).toEqual(RUBRIC);

    expect(payload.assignmentTitle).toBe("Adding fractions with unlike denominators");
    expect(payload.gradeLevel).toBe(5);
    const sent = payload.questions as { id: string; prompt: string; options: string[]; correctIndex: number; acceptedAnswers: string[] }[];
    expect(sent.map((question) => question.id)).toEqual(["q1", "q2", "q3", "q4"]);
    expect(sent[0]).toMatchObject({ prompt: "What is 1/2 + 1/4?", correctIndex: 0, acceptedAnswers: [] });
    expect(sent[2]).toMatchObject({ prompt: "What is 3/4 − 1/4? Write your answer as a fraction.", acceptedAnswers: ["1/2", "2/4"] });
    expect(payload.rubric).toEqual(RUBRIC);
    expectNoFullName(payload);
    expectNoFullName(body.data);
    expect(counts()).toEqual(before);
    expect(audit("quiz_variant")).toHaveLength(1);
  });

  it("marks the questions the provider could not vary", async () => {
    const id = makeAssignment([
      { id: "q1", type: "multiple_choice", prompt: "Why do we line up the digits by place value?", points: 1, options: ["To add the right place", "To count them"], correctIndex: 0 },
    ]);
    const body = await readJson<AiBody<PracticeDraft> & { unchanged: number[] }>(await call(variant, `/api/teacher/assignments/${id}/variant`, id));
    expect(body.unchanged).toEqual([1]);
    expect(body.data.questions[0].prompt).toBe("Why do we line up the digits by place value?");
    expect(body.data.teacherNote).toContain("unchanged");
  });

  it("needs questions to vary", async () => {
    const id = makeAssignment([{ id: "q1", type: "multiple_choice", prompt: "What is 1/2 + 1/4?", points: 1, options: ["3/4", "2/6"], correctIndex: 0 }]);
    getDb().prepare("UPDATE assignments SET questions_json = '[]' WHERE id = ?").run(id);
    expect((await call(variant, `/api/teacher/assignments/${id}/variant`, id)).status).toBe(400);
  });
});

describe("item check", () => {
  const url = "/api/teacher/ai/item-check";
  const questions = [
    { id: "q1", type: "multiple_choice", prompt: "Which organism makes its own food?", points: 1, options: ["A plant", "A fish", "A heron", "A snail"], correctIndex: 0, hint: "The answer is a plant.", explanation: "Plants make their own food." },
    { id: "q2", type: "multiple_choice", prompt: "What is 1/2 + 1/4?", points: 1, options: ["3/4", "2/6", "1/6", "2/4"], correctIndex: 1, hint: "Rewrite 1/2 as fourths.", explanation: "1/2 = 2/4." },
  ];
  const body = { classId: "cls_g5math", questions, rubric: RUBRIC };

  it("is for the teacher of the class only", async () => {
    expect((await post(url, body, null)).status).toBe(401);
    expect((await post(url, body, ACCOUNTS.student)).status).toBe(403);
    expect((await post(url, body, ACCOUNTS.parent)).status).toBe(403);
    expect((await post(url, body, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's class: reported as missing, so nothing about it leaks.
    expect((await post(url, { ...body, classId: "cls_g7math" })).status).toBe(404);
    expect((await post(url, body, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await post(url, body)).status).toBe(200);
  });

  it("flags what the fixed checks find, and saves nothing", async () => {
    const before = counts();
    const { response, payload } = await sentToProvider(() => post(url, body));
    const result = await readJson<AiBody<ItemCheck>>(response);
    const [first, second] = result.data.items;
    expect(first.questionId).toBe("q1");
    expect(first.verdict).toBe("revise");
    expect(first.issues.map((issue) => issue.kind)).toContain("giveaway");
    expect(second).toEqual({ questionId: "q2", prompt: "What is 1/2 + 1/4?", issues: [], verdict: "ready" });
    expect(result.data.overall).toContain("1 of 2");
    expect(payload.gradeLevel).toBe(5);
    expect((payload.questions as unknown[]).length).toBe(2);
    expectNoFullName(payload);
    expect(counts()).toEqual(before);
    expect(audit("item_check")[0]).toMatchObject({ actor_id: ACCOUNTS.teacher.id, provider: "demo", status: "ok", flags_json: '["giveaway"]' });
  });

  it("keeps a fixed-check issue a provider did not report", async () => {
    vi.spyOn(demoProvider, "runTool").mockResolvedValueOnce({
      data: {
        items: [
          { questionId: "q1", prompt: "Which organism makes its own food?", issues: [], verdict: "ready" },
          { questionId: "q2", prompt: "What is 1/2 + 1/4?", issues: [], verdict: "ready" },
        ],
        overall: "Both questions look fine.",
        teacherNote: "Read it once more.",
      },
      model: "stand-in",
    });
    const result = await readJson<AiBody<ItemCheck>>(await post(url, body));
    expect(result.provider).toBe("demo");
    expect(result.data.items[0].verdict).toBe("revise");
    expect(result.data.items[0].issues.map((issue) => issue.kind)).toEqual(["giveaway"]);
    expect(result.data.overall).toBe("Both questions look fine. A fixed check also found 1 issue the draft did not list.");
  });

  it("adds an issue only the provider found", async () => {
    vi.spyOn(demoProvider, "runTool").mockResolvedValueOnce({
      data: {
        items: [
          {
            questionId: "q2",
            prompt: "What is 1/2 + 1/4?",
            issues: [{ kind: "ambiguity", note: "A student may read the fraction bar as division.", suggestion: "Write the fractions with words." }],
            verdict: "revise",
          },
        ],
        overall: "One question needs a change.",
        teacherNote: "Read it once more.",
      },
      model: "stand-in",
    });
    const result = await readJson<AiBody<ItemCheck>>(await post(url, body));
    const second = result.data.items[1];
    expect(second.verdict).toBe("revise");
    expect(second.issues).toEqual([
      { kind: "ambiguity", note: "A student may read the fraction bar as division.", suggestion: "Write the fractions with words." },
    ]);
    expect(result.data.items[0].verdict).toBe("revise");
    // The same issue is not listed twice when the fixed check found it as well.
    const repeated = await readJson<AiBody<ItemCheck>>(await post(url, body));
    expect(repeated.data.items[0].issues.filter((issue) => issue.kind === "giveaway")).toHaveLength(1);
  });

  it("needs a class and questions that could be published", async () => {
    expect((await post(url, { questions, rubric: RUBRIC })).status).toBe(400);
    expect((await post(url, { classId: "cls_g5math", questions: [], rubric: RUBRIC })).status).toBe(400);
    expect((await post(url, { classId: "cls_g5math", questions: [{ ...questions[0], prompt: "  " }], rubric: RUBRIC })).status).toBe(400);
    expect((await post(url, { classId: "cls_g5math", questions: [{ ...questions[0], correctIndex: 7 }], rubric: RUBRIC })).status).toBe(400);
    expect((await post(url, { classId: "cls_g5math", questions: Array.from({ length: 21 }, (_, index) => ({ ...questions[1], id: `q${index}` })), rubric: RUBRIC })).status).toBe(400);
  });
});

describe("plain-language instructions", () => {
  const url = "/api/teacher/assignments/asg_frac_add/instructions";

  it("is for the teacher of the assignment only", async () => {
    expect((await call(instructions, url, "asg_frac_add", undefined, null)).status).toBe(401);
    expect((await call(instructions, url, "asg_frac_add", undefined, ACCOUNTS.student)).status).toBe(403);
    expect((await call(instructions, url, "asg_frac_add", undefined, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(instructions, url, "asg_frac_add")).status).toBe(200);
  });

  it("rewrites the description and questions as steps, and returns the due date without sending it", async () => {
    const before = counts();
    const { response, payload } = await sentToProvider(() => call(instructions, url, "asg_frac_add"));
    const body = await readJson<AiBody<{ steps: string[]; familyNote: string; teacherNote: string }> & { dueDate: string }>(response);
    expect(body.data.steps[0]).toBe("Find a common denominator, then add.");
    expect(body.data.steps[1]).toBe("Show each step.");
    expect(body.data.steps[2]).toContain("Answer all 4 questions.");
    expect(body.data.familyNote).toContain("[due date]");
    expect(body.dueDate).toBe(addDays(todayISO(), 2));
    expect(payload).toEqual({
      title: "Adding fractions with unlike denominators",
      description: "Find a common denominator, then add. Show each step.",
      prompts: [
        "What is 1/2 + 1/4?",
        "What is 1/3 + 1/6?",
        "What is 3/4 − 1/4? Write your answer as a fraction.",
        "A recipe needs 2/3 cup of flour. How much is needed for a double batch? Write your answer as a fraction.",
      ],
      questionCount: 4,
      gradeLevel: 5,
    });
    expect(JSON.stringify(payload)).not.toContain(body.dueDate);
    expectNoFullName(payload);
    expect(counts()).toEqual(before);
    expect(audit("instructions_plain")).toHaveLength(1);
  });
});

describe("student rubric", () => {
  const url = "/api/teacher/assignments/asg_frac_add/student-rubric";

  it("is for the teacher of the assignment only", async () => {
    expect((await call(studentRubric, url, "asg_frac_add", undefined, null)).status).toBe(401);
    expect((await call(studentRubric, url, "asg_frac_add", undefined, ACCOUNTS.student)).status).toBe(403);
    expect((await call(studentRubric, url, "asg_frac_add", undefined, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(studentRubric, url, "asg_frac_add")).status).toBe(200);
  });

  it("sends the title and the rubric, and nothing else", async () => {
    const before = counts();
    const { response, payload } = await sentToProvider(() => call(studentRubric, url, "asg_frac_add"));
    const body = await readJson<AiBody<{ title: string; items: { criterion: string; whatToDo: string }[] }>>(response);
    expect(body.data.title).toBe("Adding fractions with unlike denominators: what I need to do");
    expect(body.data.items.map((item) => item.whatToDo)).toEqual([
      "I can explain the idea in my own words.",
      "I can show each step, not only the result.",
      "I can compute or name correctly.",
    ]);
    expect(payload).toEqual({ assignmentTitle: "Adding fractions with unlike denominators", rubric: RUBRIC });
    expectNoFullName(payload);
    expect(counts()).toEqual(before);
    expect(audit("student_rubric")).toHaveLength(1);
  });

  it("needs a rubric to rewrite", async () => {
    const id = makeAssignment([{ id: "q1", type: "multiple_choice", prompt: "What is 1/2 + 1/4?", points: 1, options: ["3/4", "2/6"], correctIndex: 0 }], { rubric: [] });
    const response = await call(studentRubric, `/api/teacher/assignments/${id}/student-rubric`, id);
    expect(response.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(response)).error.message).toContain("no rubric");
  });
});

describe("AI-use summary", () => {
  const url = "/api/teacher/assignments/asg_frac_equiv/ai-use";

  it("is for the teacher of the assignment only", async () => {
    expect((await call(aiUse, url, "asg_frac_equiv", undefined, null)).status).toBe(401);
    expect((await call(aiUse, url, "asg_frac_equiv", undefined, ACCOUNTS.student)).status).toBe(403);
    expect((await call(aiUse, url, "asg_frac_equiv", undefined, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(aiUse, url, "asg_frac_equiv")).status).toBe(200);
  });

  it("sends the statements without names, with the counts worked out by rule", async () => {
    getDb()
      .prepare("UPDATE submissions SET ai_use_note = ? WHERE id = ?")
      .run("I asked Maya Lin what she thought, then checked my spelling with a chatbot.", "sub_asg_frac_equiv_stu_ethan");
    const before = counts();
    const { response, payload } = await sentToProvider(() => call(aiUse, url, "asg_frac_equiv"));
    const body = await readJson<AiBody<{ overview: string; themes: { theme: string; count: number; example: string }[] }> & { statementCount: number; shared: number }>(response);
    expect(body.statementCount).toBe(2);
    expect(body.shared).toBe(2);
    expect(payload.assignmentTitle).toBe("Equivalent fractions");
    const statements = payload.statements as string[];
    expect(statements).toHaveLength(2);
    expect(statements[0]).toBe("I asked [name] what she thought, then checked my spelling with a chatbot.");
    expect(statements[1]).toBe("None. I worked it out on my own.");
    expect(payload.counts).toEqual({ none: 1, checking: 1, ideas: 0, drafting: 0, editing: 0, other: 0 });
    expectNoFullName(payload);
    expectNoFullName(body.data);
    expect(body.data.themes.map((theme) => theme.count)).toEqual([1, 1]);
    expect(counts()).toEqual(before);
    expect(audit("ai_use_summary")).toHaveLength(1);
  });

  it("cuts each statement to 200 characters", async () => {
    const long = `I checked my work with a chatbot. ${"x".repeat(400)}`;
    const rows = getDb().prepare("SELECT id FROM submissions WHERE assignment_id = 'asg_frac_equiv'").all() as unknown as { id: string }[];
    const update = getDb().prepare("UPDATE submissions SET ai_use_note = ? WHERE id = ?");
    rows.forEach((row, index) => update.run(`${long} ${index}`, row.id));
    const { payload } = await sentToProvider(() => call(aiUse, url, "asg_frac_equiv"));
    const statements = payload.statements as string[];
    expect(statements).toHaveLength(6);
    expect(statements.every((statement) => statement.length <= 200)).toBe(true);
    const body = await readJson<{ statementCount: number; shared: number }>(await call(aiUse, url, "asg_frac_equiv"));
    expect(body.statementCount).toBe(6);
    expect(body.shared).toBe(6);
  });

  it("needs statements to summarise", async () => {
    const response = await call(aiUse, "/api/teacher/assignments/asg_frac_add/ai-use", "asg_frac_add");
    expect(response.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(response)).error.message).toContain("No AI-use statements");
  });
});

describe("short-answer marking suggestion", () => {
  /** A submission the marking rule could not mark: a short answer with no accepted answers. */
  function openSubmission(answer: string) {
    const id = makeAssignment([OPEN_QUESTION], { answers: { stu_maya: { q1: answer } } });
    const submission = getDb()
      .prepare("SELECT id FROM submissions WHERE assignment_id = ? AND student_id = 'stu_maya'")
      .get(id) as { id: string };
    return submission.id;
  }

  it("is for the teacher of the submission only", async () => {
    const submissionId = openSubmission("They are the same amount because the pieces are the same size.");
    const url = `/api/teacher/submissions/${submissionId}/score-suggestion`;
    expect((await call(scoreSuggestion, url, submissionId, { questionId: "q1" }, null)).status).toBe(401);
    expect((await call(scoreSuggestion, url, submissionId, { questionId: "q1" }, ACCOUNTS.student)).status).toBe(403);
    expect((await call(scoreSuggestion, url, submissionId, { questionId: "q1" }, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(scoreSuggestion, url, submissionId, { questionId: "q1" }, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's submission: reported as missing, so nothing about it leaks.
    expect((await call(scoreSuggestion, "/api/teacher/submissions/sub_asg_linear_stu_leo/score-suggestion", "sub_asg_linear_stu_leo", { questionId: "q3" })).status).toBe(404);
    expect((await call(scoreSuggestion, url, submissionId, { questionId: "q1" }, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(scoreSuggestion, url, submissionId, { questionId: "q1" })).status).toBe(200);
  });

  it("sends one answer, with the question and the rubric, and no student", async () => {
    const submissionId = openSubmission("They are the same amount because the pieces are the same size.");
    const url = `/api/teacher/submissions/${submissionId}/score-suggestion`;
    const before = getDb().prepare("SELECT * FROM submissions WHERE id = ?").get(submissionId);
    const { response, payload } = await sentToProvider(() => call(scoreSuggestion, url, submissionId, { questionId: "q1" }));
    const body = await readJson<AiBody<{ suggestedPoints: number; maxPoints: number; reason: string; missing: string; confidence: string }>>(response);
    expect(body.data.maxPoints).toBe(2);
    expect(body.data.suggestedPoints).toBeGreaterThanOrEqual(0);
    expect(body.data.suggestedPoints).toBeLessThanOrEqual(2);
    expect(["low", "medium", "high"]).toContain(body.data.confidence);
    expect(payload).toEqual({
      prompt: "Explain why 2/4 equals 1/2.",
      points: 2,
      answer: "They are the same amount because the pieces are the same size.",
      rubric: RUBRIC,
      gradeLevel: 5,
    });
    expectNoFullName(payload);
    // The suggestion is never saved: the product keeps no score for a single item.
    expect(getDb().prepare("SELECT * FROM submissions WHERE id = ?").get(submissionId)).toEqual(before);
    expect(audit("short_answer_score")).toEqual([
      {
        actor_id: ACCOUNTS.teacher.id,
        actor_role: "teacher",
        feature: "short_answer_score",
        provider: "demo",
        status: "ok",
        summary: "Practice set",
        flags_json: "[]",
      },
    ]);
  });

  it("keeps the suggested score inside the question's range", async () => {
    const submissionId = openSubmission("They are the same amount.");
    const url = `/api/teacher/submissions/${submissionId}/score-suggestion`;
    const answer = (suggestedPoints: number) => ({
      data: { suggestedPoints, maxPoints: 2, reason: "Because.", missing: "", confidence: "high" },
      model: "stand-in",
    });
    vi.spyOn(demoProvider, "runTool").mockResolvedValueOnce(answer(99));
    const high = await readJson<AiBody<{ suggestedPoints: number; maxPoints: number }>>(await call(scoreSuggestion, url, submissionId, { questionId: "q1" }));
    expect(high.data).toMatchObject({ suggestedPoints: 2, maxPoints: 2 });
    vi.spyOn(demoProvider, "runTool").mockResolvedValueOnce(answer(-4));
    const low = await readJson<AiBody<{ suggestedPoints: number; maxPoints: number }>>(await call(scoreSuggestion, url, submissionId, { questionId: "q1" }));
    expect(low.data).toMatchObject({ suggestedPoints: 0, maxPoints: 2 });
  });

  it("gives a blank answer zero without calling a model", async () => {
    const submissionId = openSubmission("   ");
    const spy = vi.spyOn(demoProvider, "runTool");
    const body = await readJson<AiBody<{ suggestedPoints: number; reason: string; missing: string; confidence: string }>>(
      await call(scoreSuggestion, `/api/teacher/submissions/${submissionId}/score-suggestion`, submissionId, { questionId: "q1" }),
    );
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
    expect(body.provider).toBe("none");
    expect(body.data).toEqual({
      suggestedPoints: 0,
      maxPoints: 2,
      reason: "The answer is blank, so no points are suggested.",
      missing: "An answer to the question.",
      confidence: "high",
    });
    expect(audit("short_answer_score")[0]).toMatchObject({ provider: "none", status: "ok" });
  });

  it("only suggests a score for an answer no rule could mark", async () => {
    const id = makeAssignment(
      [
        { id: "q1", type: "multiple_choice", prompt: "What is 1/2 + 1/4?", points: 1, options: ["3/4", "2/6"], correctIndex: 0 },
        { id: "q2", type: "short_answer", prompt: "What is 3/4 − 1/4?", points: 2, acceptedAnswers: ["1/2"] },
      ],
      { answers: { stu_maya: { q1: "1", q2: "1/2" } } },
    );
    const submissionId = (getDb().prepare("SELECT id FROM submissions WHERE assignment_id = ? AND student_id = 'stu_maya'").get(id) as { id: string }).id;
    const url = `/api/teacher/submissions/${submissionId}/score-suggestion`;
    expect((await call(scoreSuggestion, url, submissionId, {})).status).toBe(400);
    expect((await call(scoreSuggestion, url, submissionId, { questionId: "q9" })).status).toBe(400);
    expect((await call(scoreSuggestion, url, submissionId, { questionId: "q1" })).status).toBe(400);
    const marked = await call(scoreSuggestion, url, submissionId, { questionId: "q2" });
    expect(marked.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(marked)).error.message).toContain("already marked");
  });
});

describe("conference talking points", () => {
  const url = "/api/teacher/classes/cls_g5math/conference-points";
  const body = { studentId: "stu_maya" };

  it("is for the teacher of the class only", async () => {
    expect((await call(conferencePoints, url, "cls_g5math", body, null)).status).toBe(401);
    expect((await call(conferencePoints, url, "cls_g5math", body, ACCOUNTS.student)).status).toBe(403);
    expect((await call(conferencePoints, url, "cls_g5math", body, ACCOUNTS.parent)).status).toBe(403);
    expect((await call(conferencePoints, url, "cls_g5math", body, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's class, or a student who is not in the class: reported as missing.
    expect((await call(conferencePoints, "/api/teacher/classes/cls_g7math/conference-points", "cls_g7math", { studentId: "stu_leo" })).status).toBe(404);
    expect((await call(conferencePoints, url, "cls_g5math", body, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(conferencePoints, url, "cls_g5math", { studentId: "stu_leo" })).status).toBe(404);
    expect((await call(conferencePoints, url, "cls_g5math", {})).status).toBe(400);
    expect((await call(conferencePoints, url, "cls_g5math", body)).status).toBe(200);
  });

  it("counts the last 30 days from the school's today, not the server's", async () => {
    // A record dated after the school's today is outside the window, even when the server is already on that date.
    const before = attendanceLast30Days("stu_maya");
    getDb()
      .prepare("INSERT OR REPLACE INTO attendance (student_id, date, status, note) VALUES ('stu_maya', ?, 'present', NULL)")
      .run(addDays(schoolToday(), 1));
    const { payload } = await sentToProvider(() => call(conferencePoints, url, "cls_g5math", body));
    expect((payload as { attendance: unknown }).attendance).toEqual(before);
    expect(before.present).toBeGreaterThan(0);
  });

  it("sends a first name and counts, with no risk level, behaviour or score", async () => {
    const before = counts();
    const { response, payload } = await sentToProvider(() => call(conferencePoints, url, "cls_g5math", body));
    const result = await readJson<AiBody<{ goingWell: string[]; toDiscuss: string[]; questionsToAsk: string[]; nextSteps: string[]; caution: string }>>(response);
    expect(payload).toEqual({
      studentFirstName: "Maya",
      gradeLevel: 5,
      attendance: attendanceLast30Days("stu_maya"),
      work: { turnedIn: 2, missing: 0, dueSoon: 3 },
      feedback: [
        "Maya showed a good understanding of equivalent fractions. Next step: draw a quick picture or number line for the next problem.",
        "Maya showed a good understanding of ecosystem vocabulary. Next step: ask for a hint before giving up on a hard item.",
      ],
      studyPartnerMinutes: 14,
    });
    const sent = JSON.stringify(payload);
    expect(sent).not.toMatch(/risk|concern|watch|behaviou?r|incident|score|average/i);
    expectNoFullName(payload);
    expectNoFullName(result.data);
    expect(result.data.goingWell[0]).toBe("Maya has turned in 2 pieces of work set in your classes.");
    expect(result.data.toDiscuss[0]).toBe("3 pieces of work are due in the next week.");
    expect(result.data.caution).toContain("not why");
    expect(counts()).toEqual(before);
    expect(audit("conference_points")).toEqual([
      {
        actor_id: ACCOUNTS.teacher.id,
        actor_role: "teacher",
        feature: "conference_points",
        provider: "demo",
        status: "ok",
        summary: "stu_maya",
        flags_json: "[]",
      },
    ]);
  });
});

describe("report comment", () => {
  const url = "/api/teacher/classes/cls_g5math/report-comment";
  const body = { studentId: "stu_maya" };

  it("is for the teacher of the class only", async () => {
    expect((await call(reportComment, url, "cls_g5math", body, null)).status).toBe(401);
    expect((await call(reportComment, url, "cls_g5math", body, ACCOUNTS.student)).status).toBe(403);
    expect((await call(reportComment, url, "cls_g5math", body, ACCOUNTS.leader)).status).toBe(403);
    expect((await call(reportComment, "/api/teacher/classes/cls_g7math/report-comment", "cls_g7math", { studentId: "stu_leo" })).status).toBe(404);
    expect((await call(reportComment, url, "cls_g5math", body, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await call(reportComment, url, "cls_g5math", { studentId: "stu_leo" })).status).toBe(404);
    expect((await call(reportComment, url, "cls_g5math", body)).status).toBe(200);
  });

  it("sends the same facts as the talking points, and the subject", async () => {
    const before = counts();
    const { response, payload } = await sentToProvider(() => call(reportComment, url, "cls_g5math", body));
    const result = await readJson<AiBody<{ comment: string; strengths: string; nextStep: string; teacherNote: string }> & { flags: FeedbackFlag[] }>(response);
    expect(payload).toMatchObject({ studentFirstName: "Maya", gradeLevel: 5, subject: "Math", studyPartnerMinutes: 14 });
    expectNoFullName(payload);
    expectNoFullName(result.data);
    const attendance = attendanceLast30Days("stu_maya");
    const atSchool = attendance.present + attendance.late;
    const days = atSchool + attendance.absent + attendance.excused;
    expect(result.data.comment).toContain(`In math this term, Maya was at school on ${atSchool} of the last ${days} school days.`);
    expect(result.data.strengths).toBe("Maya showed a good understanding of equivalent fractions.");
    expect(result.data.nextStep).toBe("Draw a quick picture or number line for the next problem.");
    expect(result.flags).toEqual([]);
    expect(counts()).toEqual(before);
    expect(audit("report_comment")).toEqual([
      {
        actor_id: ACCOUNTS.teacher.id,
        actor_role: "teacher",
        feature: "report_comment",
        provider: "demo",
        status: "ok",
        summary: "stu_maya",
        flags_json: "[]",
      },
    ]);
  });

  it("runs the wording rules over the model's comment, and marks what they flag", async () => {
    vi.spyOn(demoProvider, "runTool").mockResolvedValueOnce({
      data: {
        comment: "Maya is lazy and always rushes, compared with other students.",
        strengths: "Maya never asks for help.",
        nextStep: "She should have tried harder.",
        teacherNote: "Read it.",
      },
      model: "stand-in",
    });
    const result = await readJson<AiBody<{ comment: string; strengths: string; nextStep: string }> & { flags: FeedbackFlag[] }>(
      await call(reportComment, url, "cls_g5math", body),
    );
    expect(result.data.comment).toBe("Maya is [lazy] and often rushes, [compared with other students].");
    expect(result.data.strengths).toBe("Maya rarely asks for help.");
    expect(result.data.nextStep).toBe("She [should have] tried harder.");
    expect(result.flags.map((flag) => `${flag.kind}:${flag.phrase}`).sort()).toEqual([
      "absolute:always",
      "absolute:never",
      "comparison:compared with",
      "deficit_language:lazy",
      "tone:should have",
    ]);
    expect(JSON.parse(audit("report_comment")[0].flags_json).sort()).toEqual(["absolute", "comparison", "deficit_language", "tone"]);
  });
});
