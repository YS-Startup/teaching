import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as examBlueprint } from "@/app/api/teacher/ai/exam-blueprint/route";
import { POST as examPaperPlan } from "@/app/api/teacher/ai/exam-paper-plan/route";
import { POST as scoreAnalysis } from "@/app/api/teacher/ai/score-analysis/route";
import { POST as examReview } from "@/app/api/teacher/ai/exam-review/route";
import { POST as holisticComment } from "@/app/api/teacher/ai/holistic-comment/route";
import { POST as examPrepPlan } from "@/app/api/teacher/ai/exam-prep-plan/route";
import { POST as examStress } from "@/app/api/teacher/ai/exam-stress/route";
import { holisticComment as holisticCommentFeature, type HolisticCommentDraft } from "@/lib/ai/features/exam/holistic-comment";
import type { ExamBlueprintDraft } from "@/lib/ai/features/exam/exam-blueprint";
import type { ExamPaperPlanDraft } from "@/lib/ai/features/exam/exam-paper-plan";
import type { ScoreAnalysisDraft } from "@/lib/ai/features/exam/score-analysis";
import type { ExamReviewDraft } from "@/lib/ai/features/exam/exam-review";
import type { ExamPrepPlanDraft } from "@/lib/ai/features/exam/exam-prep-plan";
import type { ExamStressDraft } from "@/lib/ai/features/exam/exam-stress";
import { demoProvider } from "@/lib/ai/providers/demo";
import { resetAiRateLimit } from "@/lib/ai-route";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../tools-helpers";
import type { Role } from "@/lib/types";

useTestDb();
beforeEach(() => resetAiRateLimit());
// A name written the way a Chinese school writes it: no space, the family name first. The service
// must send the given name only, so this student shows whether the family name is dropped.
beforeEach(() => {
  getDb().prepare("UPDATE users SET name = ? WHERE id = ?").run("张小明", "stu_ethan");
});
afterEach(() => vi.restoreAllMocks());

type Call = (body: unknown, user?: { id: string; role: Role } | null) => Promise<Response>;

const call = (handler: (request: Request) => Promise<Response>, url: string): Call =>
  (body, user = ACCOUNTS.teacher) => handler(apiRequest(url, { method: "POST", body, user: user ?? undefined }));

const CLASS_BODY = { classId: "cls_g5math", topic: "异分母分数加减法", notes: "" };
const ASSIGNMENT_BODY = { assignmentId: "asg_frac_equiv", notes: "" };
const STUDENT_BODY = { classId: "cls_g5math", studentId: "stu_maya", notes: "" };
const STRESS_BODY = { topic: "考前焦虑", notes: "" };

const blueprint = call(examBlueprint, "/api/teacher/ai/exam-blueprint");
const paperPlan = call(examPaperPlan, "/api/teacher/ai/exam-paper-plan");
const analysis = call(scoreAnalysis, "/api/teacher/ai/score-analysis");
const review = call(examReview, "/api/teacher/ai/exam-review");
const holistic = call(holisticComment, "/api/teacher/ai/holistic-comment");
const prepPlan = call(examPrepPlan, "/api/teacher/ai/exam-prep-plan");
const stress = call(examStress, "/api/teacher/ai/exam-stress");

/** The seven tools, with what each is given and what must be turned away as another teacher's. */
const TOOLS: { feature: string; call: Call; body: unknown; other?: unknown }[] = [
  { feature: "exam_blueprint", call: blueprint, body: CLASS_BODY, other: { ...CLASS_BODY, classId: "cls_g7math" } },
  { feature: "exam_paper_plan", call: paperPlan, body: CLASS_BODY, other: { ...CLASS_BODY, classId: "cls_g7math" } },
  { feature: "score_analysis", call: analysis, body: ASSIGNMENT_BODY, other: { assignmentId: "asg_main_idea", notes: "" } },
  { feature: "exam_review", call: review, body: ASSIGNMENT_BODY, other: { assignmentId: "asg_main_idea", notes: "" } },
  { feature: "holistic_comment", call: holistic, body: STUDENT_BODY, other: { classId: "cls_g5math", studentId: "stu_sofia", notes: "" } },
  { feature: "exam_prep_plan", call: prepPlan, body: { classId: "cls_g5math", topic: "数学中考", notes: "" }, other: { classId: "cls_g7math", topic: "数学中考", notes: "" } },
  { feature: "exam_stress", call: stress, body: STRESS_BODY },
];

/** An assignment of the teacher's own class that nobody has turned in. */
function assignmentWithoutWork(): string {
  const id = "asg_no_work";
  getDb()
    .prepare(
      `INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, ai_generated, questions_json, rubric_json, created_at)
       VALUES (?, 'cls_g5math', 'Unit check', '', 'Math', '2026-12-30', 'published', 'tch_rivera', 0, ?, '[]', ?)`,
    )
    .run(
      id,
      JSON.stringify([{ id: "q1", type: "multiple_choice", prompt: "1 + 1 = ?", points: 1, options: ["1", "2"], correctIndex: 1 }]),
      new Date().toISOString(),
    );
  return id;
}

/**
 * An assignment of the teacher's own class with `count` questions, turned in by one student who
 * answered the questions from `weakFrom` on wrongly, so those are the weak ones.
 */
function assignmentWithQuestions(count: number, weakFrom: number): string {
  const db = getDb();
  const id = "asg_many";
  const now = new Date().toISOString();
  const questions = Array.from({ length: count }, (_, at) => ({
    id: `q${at + 1}`,
    type: "multiple_choice",
    prompt: `Question ${at + 1}`,
    points: 1,
    options: ["right", "wrong"],
    correctIndex: 0,
  }));
  db.prepare(
    `INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, ai_generated, questions_json, rubric_json, created_at)
     VALUES (?, 'cls_g5math', 'Long unit check', '', 'Math', '2026-12-30', 'published', 'tch_rivera', 0, ?, '[]', ?)`,
  ).run(id, JSON.stringify(questions), now);
  const answers = Object.fromEntries(questions.map((question, at) => [question.id, at + 1 >= weakFrom ? "1" : "0"]));
  db.prepare(
    `INSERT INTO submissions (id, assignment_id, student_id, answers_json, status, submitted_at) VALUES (?, ?, 'stu_maya', ?, 'submitted', ?)`,
  ).run("sub_many", id, JSON.stringify(answers), now);
  return id;
}

/**
 * A student of the class with no attendance record and no work due in the last 30 days or the
 * next 30, whose only approved feedback is on work that was due 60 days ago.
 */
function studentWithOldFeedbackOnly(): string {
  const db = getDb();
  const now = new Date().toISOString();
  const due = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10);
  db.prepare(
    "INSERT INTO users (id, school_id, sourced_id, email, password_hash, name, role, grade_level, locale, created_at) VALUES (?, 'sch_maple', ?, ?, 'x', ?, 'student', 5, 'en', ?)",
  ).run("stu_old_feedback", "sis-stu_old_feedback", "old.feedback@maplegrove.edu", "Nora Bell", now);
  db.prepare("INSERT INTO enrollments (class_id, student_id) VALUES ('cls_g5math', 'stu_old_feedback')").run();
  db.prepare(
    `INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, ai_generated, questions_json, rubric_json, created_at)
     VALUES ('asg_old', 'cls_g5math', 'Old unit check', '', 'Math', ?, 'published', 'tch_rivera', 0, '[]', '[]', ?)`,
  ).run(due, now);
  db.prepare(
    `INSERT INTO submissions (id, assignment_id, student_id, answers_json, status, submitted_at, feedback, feedback_status, graded_by, graded_at)
     VALUES ('sub_old', 'asg_old', 'stu_old_feedback', '{}', 'graded', ?, ?, 'approved', 'tch_rivera', ?)`,
  ).run(now, "Shows each step of the working.", now);
  return "stu_old_feedback";
}

const sum = (values: number[]): number => values.reduce((carry, value) => carry + value, 0);

describe("every exam tool", () => {
  it.each(TOOLS)("$feature is for a teacher only, and for the teacher's own class, assignment or student", async ({ call: draft, body, other }) => {
    expect((await draft(body, null)).status).toBe(401);
    expect((await draft(body, ACCOUNTS.student)).status).toBe(403);
    expect((await draft(body, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft(body, ACCOUNTS.leader)).status).toBe(403);
    // Another teacher's class, assignment or student: reported as missing, so nothing about it leaks.
    if (other) expect((await draft(other)).status).toBe(404);
    expect((await draft(body)).status).toBe(200);
  });

  it.each(TOOLS)("$feature records the action and saves nothing", async ({ feature, call: draft, body }) => {
    const before = { assignments: rowCount("assignments"), submissions: rowCount("submissions"), users: rowCount("users") };
    await draft(body);
    expect(auditRows(feature)).toEqual([{ actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" }]);
    expect({ assignments: rowCount("assignments"), submissions: rowCount("submissions"), users: rowCount("users") }).toEqual(before);
  });

  it.each(TOOLS)("$feature is given no student's full name", async ({ call: draft, body }) => {
    const { payload } = await sentToProvider(() => draft(body));
    const sent = JSON.stringify(payload);
    // Every student in the school, however the name is written: "Maya Lin", and "张小明" with no space.
    const names = getDb().prepare("SELECT name FROM users WHERE role = 'student'").all() as unknown as { name: string }[];
    expect(names.map((row) => row.name)).toContain("张小明");
    for (const { name } of names) expect(sent).not.toContain(name);
    expect(sent).not.toContain("Rivera");
    expect(sent).not.toContain("@");
  });
});

describe("a student whose name has no space", () => {
  it("is given to the provider by the given name only", async () => {
    const { response, payload } = await sentToProvider(() => holistic({ classId: "cls_g5math", studentId: "stu_ethan", notes: "" }));
    expect(response.status).toBe(200);
    expect(payload.studentFirstName).toBe("小明");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("张小明");
    expect(sent).not.toContain("张");
  });
});

describe("exam blueprint", () => {
  it("returns the table for the scope the teacher named", async () => {
    const { response, payload } = await sentToProvider(() => blueprint(CLASS_BODY));
    const body = await readJson<{ data: ExamBlueprintDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.title).toBe("五年级数学“异分母分数加减法”双向细目表");
    expect(sum(body.data.rows.map((row) => row.points))).toBe(100);
    expect(body.data.checkNote).toContain("AI 草稿");

    expect(payload.subjectZh).toBe("数学");
    expect(payload.stage).toBe("小学");
    expect(payload.gradeLevel).toBe(5);
    expect(payload.topic).toBe("异分母分数加减法");
  });

  it("needs a class and a scope", async () => {
    expect((await blueprint({})).status).toBe(400);
    expect((await blueprint({ topic: "分数" })).status).toBe(400);
    expect((await blueprint({ classId: "cls_g5math" })).status).toBe(400);
    expect((await blueprint({ ...CLASS_BODY, topic: "分" })).status).toBe(400);
  });
});

describe("exam paper structure", () => {
  it("returns the exam length worked out from the stage, and parts that share it out", async () => {
    const { response, payload } = await sentToProvider(() => paperPlan(CLASS_BODY));
    const body = await readJson<{ data: ExamPaperPlanDraft; figures: { examMinutes: number } }>(response);
    // Grade 5 is primary: 60 minutes.
    expect(body.figures.examMinutes).toBe(60);
    expect(payload.examMinutes).toBe(60);
    expect(sum(body.data.sections.map((entry) => entry.minutes))).toBe(60);
    expect(sum(body.data.sections.map((entry) => entry.count * entry.pointsEach))).toBe(100);
    expect(body.data.timing).toHaveLength(body.data.sections.length);
  });

  it("needs a class and a scope", async () => {
    expect((await paperPlan({})).status).toBe(400);
    expect((await paperPlan({ classId: "cls_g5math" })).status).toBe(400);
  });
});

describe("score analysis", () => {
  it("returns the class's figures beside a draft that states none of its own", async () => {
    const { response, payload } = await sentToProvider(() => analysis(ASSIGNMENT_BODY));
    const body = await readJson<{ data: ScoreAnalysisDraft; figures: Record<string, number | null> }>(response);
    expect(body.figures.questionCount).toBe(3);
    expect(body.figures.assigned).toBeGreaterThanOrEqual(body.figures.submitted as number);
    expect(body.figures.submitted).toBeGreaterThan(0);
    expect(body.figures.averagePct).toBeGreaterThanOrEqual(0);
    expect(body.figures.averagePct).toBeLessThanOrEqual(1);
    expect(body.figures.weakQuestionCount).toBeGreaterThanOrEqual(0);

    const questions = payload.questions as { prompt: string; correctRate: number | null }[];
    expect(questions).toHaveLength(3);
    expect(questions.filter((question) => question.correctRate !== null && question.correctRate < 0.7)).toHaveLength(body.figures.weakQuestionCount as number);
    expect(payload.submitted).toBe(body.figures.submitted);

    expect(body.data.items).toHaveLength(3);
    expect(body.data.items.every((item) => ["掌握较好", "基本掌握", "需要重点讲评", "待教师判阅"].includes(item.judgement))).toBe(true);
    const said = { overview: body.data.overview, teaching: body.data.teaching, items: body.data.items.map((item) => ({ judgement: item.judgement, advice: item.advice })) };
    expect(JSON.stringify(said)).not.toMatch(/[0-9０-９%％]/);
    expect(body.data.checkNote).toContain("平台默认值");
  });

  it("needs an assignment with work turned in", async () => {
    expect((await analysis({})).status).toBe(400);
    expect((await analysis({ assignmentId: "asg_missing" })).status).toBe(404);
    const response = await analysis({ assignmentId: assignmentWithoutWork(), notes: "" });
    expect(response.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(response)).error.message).toBe("还没有学生提交这份作业。");
  });

  it("says how many of a long assignment's questions it did not go through", async () => {
    const { response } = await sentToProvider(() => analysis({ assignmentId: assignmentWithQuestions(45, 45), notes: "" }));
    const body = await readJson<{ data: ScoreAnalysisDraft; figures: Record<string, number | null> }>(response);
    expect(response.status).toBe(200);
    expect(body.figures.questionCount).toBe(45);
    expect(body.data.items).toHaveLength(40);
    expect(body.data.checkNote).toContain("共有 45 道题");
    expect(body.data.checkNote).toContain("其余 5 道");
  });
});

describe("exam review lesson", () => {
  it("focuses on the weak questions by rule, and leaves the cause to the teacher", async () => {
    const { response, payload } = await sentToProvider(() => review(ASSIGNMENT_BODY));
    const body = await readJson<{ data: ExamReviewDraft; figures: { submitted: number; weakQuestionCount: number; averagePct: number | null } }>(response);
    expect(Object.keys(body.figures).sort()).toEqual(["averagePct", "submitted", "weakQuestionCount"]);
    expect(body.figures.submitted).toBeGreaterThan(0);
    expect(body.data.focus).toHaveLength(body.figures.weakQuestionCount);
    expect(body.data.focus.every((entry) => entry.cause.includes("确认"))).toBe(true);
    expect(sum(body.data.timing.map((entry) => entry.minutes))).toBe(40);

    const questions = payload.questions as { prompt: string; correctRate: number | null; commonWrong: unknown[]; discrimination: number | null }[];
    expect(questions).toHaveLength(3);
    expect(questions.every((question) => Array.isArray(question.commonWrong) && "discrimination" in question)).toBe(true);
    // A student's own answers never leave the service.
    expect(JSON.stringify(payload)).not.toContain("answers");
  });

  it("needs an assignment with work turned in", async () => {
    expect((await review({})).status).toBe(400);
    const response = await review({ assignmentId: assignmentWithoutWork(), notes: "" });
    expect(response.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(response)).error.message).toBe("还没有学生提交这份作业。");
  });

  it("finds the weak questions at the end of a long paper", async () => {
    const { response } = await sentToProvider(() => review({ assignmentId: assignmentWithQuestions(50, 41), notes: "" }));
    const body = await readJson<{ data: ExamReviewDraft; figures: { weakQuestionCount: number } }>(response);
    expect(response.status).toBe(200);
    expect(body.figures.weakQuestionCount).toBe(10);
    expect(body.data.focus).toHaveLength(10);
    expect(body.data.focus.map((entry) => entry.prompt)).toEqual(Array.from({ length: 10 }, (_, at) => `Question ${at + 41}`));
    expect(body.data.checkNote).not.toContain("这次没有正确率低于 70% 的题目");
  });
});

describe("comprehensive quality comment", () => {
  it("writes evidence only for the dimensions the record covers, and sends a first name only", async () => {
    const { response, payload } = await sentToProvider(() => holistic(STUDENT_BODY));
    const body = await readJson<{ data: HolisticCommentDraft; flags: unknown[]; figures: Record<string, number> }>(response);
    expect(payload.studentFirstName).toBe("Maya");
    expect(payload.covered).toEqual(["学业水平", "身心健康"]);
    const work = payload.work as { turnedIn: number; missing: number };
    expect(body.figures.turnedIn).toBe(work.turnedIn);
    expect(body.figures.missing).toBe(work.missing);
    expect(body.figures.attendanceDays).toBeGreaterThan(0);

    expect(body.data.dimensions.map((entry) => entry.dimension)).toEqual(["思想品德", "学业水平", "身心健康", "艺术素养", "劳动与社会实践"]);
    const evidence = Object.fromEntries(body.data.dimensions.map((entry) => [entry.dimension, entry.evidence]));
    expect(evidence.思想品德).toBe("暂无记录");
    expect(evidence.艺术素养).toBe("暂无记录");
    expect(evidence.劳动与社会实践).toBe("暂无记录");
    expect(evidence.学业水平).not.toBe("暂无记录");
    expect(evidence.身心健康).toContain("出勤");
    // The offline answer breaks none of the wording rules.
    expect(body.flags).toEqual([]);
    // No mark, no risk level, no behaviour incident.
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("score");
    expect(sent).not.toContain("risk");
    expect(sent).not.toContain("incident");
  });

  it("marks wording that labels or compares a student, and returns the flags", async () => {
    const sample = holisticCommentFeature.demo(holisticCommentFeature.sample);
    vi.spyOn(demoProvider, "runTool").mockResolvedValueOnce({
      data: { ...sample, comment: "这个学生很差，不如其他同学。", suggestion: "你总是粗心。" },
      model: "test-model",
    });
    const response = await holistic(STUDENT_BODY);
    expect(response.status).toBe(200);
    const body = await readJson<{ data: { comment: string; suggestion: string }; flags: { kind: string; phrase: string }[] }>(response);
    expect(body.data.comment).toBe("【这个学生很差】，【不如】其他同学。");
    expect(body.data.suggestion).toBe("你【总是】【粗心】。");
    expect(body.flags.map((flag) => flag.kind).sort()).toEqual(["absolute", "comparison", "deficit_language", "label"]);
    expect(body.flags.map((flag) => flag.phrase)).toContain("这个学生很差");
  });

  it("needs a class and a student of that class", async () => {
    expect((await holistic({})).status).toBe(400);
    expect((await holistic({ classId: "cls_g5math" })).status).toBe(400);
    expect((await holistic({ studentId: "stu_maya" })).status).toBe(400);
    // A student of another teacher's class, and the teacher's own student asked for through another teacher's class.
    expect((await holistic({ classId: "cls_g5math", studentId: "stu_sofia", notes: "" })).status).toBe(404);
    expect((await holistic({ classId: "cls_g5ela", studentId: "stu_maya", notes: "" })).status).toBe(404);
  });

  it("mentions the approved feedback only when the record shows it", async () => {
    // The only approved feedback is on work due 60 days ago, which is outside the 30-day counts.
    const { response, payload } = await sentToProvider(() => holistic({ classId: "cls_g5math", studentId: studentWithOldFeedbackOnly(), notes: "" }));
    const body = await readJson<{ data: HolisticCommentDraft; figures: Record<string, number> }>(response);
    expect(response.status).toBe(200);
    expect(payload.feedback).toEqual(["Shows each step of the working."]);
    expect(payload.work).toEqual({ turnedIn: 0, missing: 0 });
    expect(payload.covered).toEqual(["学业水平"]);

    const evidence = Object.fromEntries(body.data.dimensions.map((entry) => [entry.dimension, entry.evidence]));
    expect(evidence.学业水平).toBe("暂无记录");
    expect(body.data.comment).not.toContain("老师已批准的反馈见下方");
    expect(body.data.checkNote).not.toContain("引用的是老师已批准的反馈原文");
  });
});

describe("exam preparation plan", () => {
  it("returns a plan that always looks after wellbeing", async () => {
    const { response, payload } = await sentToProvider(() => prepPlan({ classId: "cls_g5math", topic: "数学中考", notes: "" }));
    const body = await readJson<{ data: ExamPrepPlanDraft }>(response);
    expect(body.data.title).toBe("数学中考备考计划");
    expect(body.data.stages).toHaveLength(4);
    expect(body.data.wellbeing.length).toBeGreaterThan(0);
    // The class is in grade 5, so the draft says the exam named does not match the stage.
    expect(payload.stage).toBe("小学");
    expect(body.data.checkNote).toContain("请确认");
  });

  it("needs a class, a subject and an exam", async () => {
    expect((await prepPlan({})).status).toBe(400);
    expect((await prepPlan({ classId: "cls_g5math" })).status).toBe(400);
    expect((await prepPlan({ classId: "cls_g5math", topic: "数" })).status).toBe(400);
  });
});

describe("exam stress session", () => {
  it("reads no class and no student, and always says where to turn", async () => {
    const { response, payload } = await sentToProvider(() => stress(STRESS_BODY));
    const body = await readJson<{ data: ExamStressDraft }>(response);
    expect(Object.keys(payload).sort()).toEqual(["notes", "topic"]);
    expect(body.data.title).toBe("考前焦虑心理辅导活动设计");
    expect(sum(body.data.activities.map((entry) => entry.minutes))).toBe(45);
    expect(body.data.referral).toContain("心理辅导室");
    expect(body.data.checkNote).toContain("不是诊断");
  });

  it("needs a topic", async () => {
    expect((await stress({})).status).toBe(400);
    expect((await stress({ topic: "考" })).status).toBe(400);
  });
});
