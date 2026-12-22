import { beforeEach, describe, expect, it } from "vitest";
import { POST as holidayHomework } from "@/app/api/teacher/ai/holiday-homework/route";
import { POST as homeworkQuality } from "@/app/api/teacher/ai/homework-quality/route";
import { POST as homeworkReview } from "@/app/api/teacher/ai/homework-review/route";
import { POST as homeworkTiered } from "@/app/api/teacher/ai/homework-tiered/route";
import { POST as homeworkTime } from "@/app/api/teacher/ai/homework-time/route";
import { POST as homeworkWeekly } from "@/app/api/teacher/ai/homework-weekly/route";
import { POST as variantPractice } from "@/app/api/teacher/ai/variant-practice/route";
import { POST as wrongAnswerAnalysis } from "@/app/api/teacher/ai/wrong-answer-analysis/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { homeworkCapRule } from "@/lib/domain/systems/cn-k12";
import { getDb } from "@/lib/db/connection";
import type { HolidayHomeworkDraft } from "@/lib/ai/features/homework/holiday-homework";
import type { HomeworkQualityDraft } from "@/lib/ai/features/homework/homework-quality";
import type { HomeworkReviewDraft } from "@/lib/ai/features/homework/homework-review";
import type { HomeworkTieredDraft } from "@/lib/ai/features/homework/homework-tiered";
import type { HomeworkWeeklyDraft } from "@/lib/ai/features/homework/homework-weekly";
import type { VariantPracticeDraft } from "@/lib/ai/features/homework/variant-practice";
import type { WrongAnswerDraft } from "@/lib/ai/features/homework/wrong-answer-analysis";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount, sentToProvider } from "../tools-helpers";
import type { Role } from "@/lib/types";

useTestDb();
beforeEach(() => resetAiRateLimit());

const URL = "/api/teacher/ai/homework-time";
const BODY = { assignmentId: "asg_frac_add", notes: "" };

const draft = (body: unknown, user: { id: string; role: Role } | null = ACCOUNTS.teacher) =>
  homeworkTime(apiRequest(URL, { method: "POST", body, user: user ?? undefined }));

describe("homework time estimate", () => {
  it("is for the teacher of the class only", async () => {
    expect((await draft(BODY, null)).status).toBe(401);
    expect((await draft(BODY, ACCOUNTS.student)).status).toBe(403);
    expect((await draft(BODY, ACCOUNTS.parent)).status).toBe(403);
    expect((await draft(BODY, ACCOUNTS.leader)).status).toBe(403);
    // An assignment of another teacher's class: reported as missing.
    expect((await draft({ assignmentId: "asg_main_idea" }, ACCOUNTS.teacher)).status).toBe(404);
    expect((await draft(BODY)).status).toBe(200);
  });

  it("returns the minutes worked out by rule beside the draft", async () => {
    const { response, payload } = await sentToProvider(() => draft(BODY));
    const body = await readJson<{
      data: { summary: string; items: { prompt: string }[] };
      figures: { totalMinutes: number; capMinutes: number; withinCap: boolean; questionMinutes: number[] };
    }>(response);
    expect(body.figures.capMinutes).toBe(60);
    expect(body.figures.questionMinutes).toHaveLength(4);
    expect(body.figures.totalMinutes).toBe(
      Math.round(body.figures.questionMinutes.reduce((sum, minutes) => sum + minutes, 0) * 2) / 2,
    );
    expect(body.figures.withinCap).toBe(body.figures.totalMinutes <= 60);
    expect(body.data.items).toHaveLength(4);
    expect(body.data.summary).toContain(String(body.figures.totalMinutes));

    // The draft is told the same figures; it is given no student's name.
    expect(payload.totalMinutes).toBe(body.figures.totalMinutes);
    expect(payload.capMinutes).toBe(60);
    expect(JSON.stringify(payload)).not.toContain("Maya Lin");
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("assignments");
    await draft(BODY);
    expect(auditRows("homework_time")).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(rowCount("assignments")).toBe(before);
  });

  it("needs an assignment", async () => {
    expect((await draft({})).status).toBe(400);
    expect((await draft({ assignmentId: "asg_missing" })).status).toBe(404);
  });
});

/* ---------------------------------------------------------------- shared */

type Account = { id: string; role: Role } | null;

/** A caller for one route: the body, and who is signed in (nobody by default is `null`). */
const caller = (handler: (request: Request) => Promise<Response>, url: string) =>
  (body: unknown, account: Account = ACCOUNTS.teacher) =>
    handler(apiRequest(url, { method: "POST", body, user: account ?? undefined }));

const CLASS_BODY = { classId: "cls_g5math", topic: "异分母分数加减法", notes: "" };
const QUESTION_BODY = { classId: "cls_g5math", question: "计算 1/2 + 1/4，写出过程。", wrongAnswers: "2/6", notes: "" };
const ASSIGNMENT_BODY = { assignmentId: "asg_frac_add", notes: "" };
const OTHER_CLASS = { ...CLASS_BODY, classId: "cls_g7math" };

const auditRow = [{ actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" }];

/** Every role that is not a teacher is turned away, and so is another teacher asking for this class. */
async function expectTeacherOnly(call: (body: unknown, account?: Account) => Promise<Response>, body: unknown): Promise<void> {
  expect((await call(body, null)).status).toBe(401);
  expect((await call(body, ACCOUNTS.student)).status).toBe(403);
  expect((await call(body, ACCOUNTS.parent)).status).toBe(403);
  expect((await call(body, ACCOUNTS.leader)).status).toBe(403);
  expect((await call(body, ACCOUNTS.otherTeacher)).status).toBe(404);
  expect((await call(body)).status).toBe(200);
}

/* -------------------------------------------------------------- tiered */

const tiered = caller(homeworkTiered, "/api/teacher/ai/homework-tiered");

describe("tiered homework", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(tiered, CLASS_BODY);
    expect((await tiered(OTHER_CLASS)).status).toBe(404);
  });

  it("sends the topic, the class's subject and stage, and no student's name", async () => {
    const { response, payload } = await sentToProvider(() => tiered(CLASS_BODY));
    const body = await readJson<{ data: HomeworkTieredDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.title).toContain("异分母分数加减法");
    expect(body.data.basic.length).toBeGreaterThan(0);
    expect(body.data.intermediate.length).toBeGreaterThan(0);
    expect(body.data.extension.length).toBeGreaterThan(0);
    expect(body.data.checkNote).toContain("AI 草稿");

    expect(payload.subjectZh).toBe("数学");
    expect(payload.stage).toBe("小学");
    expect(payload.gradeLevel).toBe(5);
    expect(payload.topic).toBe(CLASS_BODY.topic);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya Lin");
    expect(sent).not.toContain("Rivera");
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("assignments");
    await tiered(CLASS_BODY);
    expect(auditRows("homework_tiered")).toEqual(auditRow);
    expect(rowCount("assignments")).toBe(before);
  });

  it("needs a class and a topic", async () => {
    expect((await tiered({ topic: "分数" })).status).toBe(400);
    expect((await tiered({ classId: "cls_g5math" })).status).toBe(400);
    expect((await tiered({ ...CLASS_BODY, topic: "分" })).status).toBe(400);
  });
});

/* -------------------------------------------------------------- weekly */

const weekly = caller(homeworkWeekly, "/api/teacher/ai/homework-weekly");

interface WeeklyFigures {
  capMinutes: number | null;
  otherMinutes: number;
  availableMinutes: number | null;
  overCapDays: number | null;
}

describe("weekly homework plan", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(weekly, { ...CLASS_BODY, otherMinutes: 30 });
    expect((await weekly(OTHER_CLASS)).status).toBe(404);
  });

  it("returns the limit, what other subjects set and what is left, worked out by rule", async () => {
    const { response, payload } = await sentToProvider(() => weekly({ ...CLASS_BODY, otherMinutes: 30 }));
    const body = await readJson<{ data: HomeworkWeeklyDraft; figures: WeeklyFigures }>(response);
    expect(body.figures).toEqual({ capMinutes: 60, otherMinutes: 30, availableMinutes: 30, overCapDays: 0 });
    expect(body.data.days).toHaveLength(5);
    for (const day of body.data.days) {
      expect(day.totalMinutes).toBe(day.minutes + 30);
      expect(day.withinCap).toBe(true);
    }

    // The draft is told the same figures.
    expect(payload.capMinutes).toBe(60);
    expect(payload.otherMinutes).toBe(30);
    expect(payload.availableMinutes).toBe(30);
    expect(JSON.stringify(payload)).not.toContain("Maya Lin");
  });

  it("counts the days that run over the limit", async () => {
    const body = await readJson<{ data: HomeworkWeeklyDraft; figures: WeeklyFigures }>(
      await weekly({ ...CLASS_BODY, otherMinutes: 90 }),
    );
    expect(body.figures.availableMinutes).toBe(0);
    expect(body.figures.overCapDays).toBe(5);
    expect(body.data.days.every((day) => day.minutes === 0 && day.withinCap === false)).toBe(true);
  });

  it("reads no other homework when the minutes are not given", async () => {
    const body = await readJson<{ figures: WeeklyFigures }>(await weekly(CLASS_BODY));
    expect(body.figures.otherMinutes).toBe(0);
    expect(body.figures.availableMinutes).toBe(60);
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("assignments");
    await weekly({ ...CLASS_BODY, otherMinutes: 30 });
    expect(auditRows("homework_weekly")).toEqual(auditRow);
    expect(rowCount("assignments")).toBe(before);
  });

  it("needs a class and a topic", async () => {
    expect((await weekly({ classId: "cls_g5math" })).status).toBe(400);
    expect((await weekly({ topic: "分数" })).status).toBe(400);
  });
});

/* -------------------------------------------------------------- quality */

const quality = caller(homeworkQuality, "/api/teacher/ai/homework-quality");

interface QualityFigures {
  questionCount: number;
  totalMinutes: number;
  capMinutes: number | null;
  ruleIssueCount: number;
  ruleIssues: { prompt: string; kind: string; note: string; suggestion: string }[];
}

/** A draft assignment of the teacher's own class that breaks every rule the check can run. */
function seedRoughAssignment(): void {
  const questions = [
    { id: "q1", type: "multiple_choice", prompt: "What is 1/2 + 1/4?", points: 1, options: ["3/4", "2/6"], correctIndex: 0, hint: "The answer is 3/4.", explanation: "1/2 = 2/4, so 3/4." },
    { id: "q2", type: "multiple_choice", prompt: "What is 1/2 + 1/4? ", points: 1, options: ["3/4", "2/6"], correctIndex: 0, hint: "Rewrite 1/2 as fourths.", explanation: "1/2 = 2/4, so 3/4." },
    { id: "q3", type: "short_answer", prompt: "3/4 − 1/4 = ?", points: 2, acceptedAnswers: ["1/2"], hint: "Same denominators." },
    { id: "q4", type: "short_answer", prompt: "Why", points: 2, acceptedAnswers: ["because"], hint: "Think.", explanation: "Because." },
    ...Array.from({ length: 40 }, (_, index) => ({
      id: `q${index + 5}`,
      type: "short_answer",
      prompt: `第 ${index + 5} 题：把下列两个异分母分数化成同分母分数，再写出完整的计算过程。`,
      points: 2,
      acceptedAnswers: ["1/2"],
      hint: "先通分。",
      explanation: "通分后相加。",
    })),
  ];
  getDb()
    .prepare(
      `INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, questions_json, rubric_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, '[]', ?)`,
    )
    .run("asg_rough", "cls_g5math", "Rough draft", "", "Math", "2026-12-30", ACCOUNTS.teacher.id, JSON.stringify(questions), new Date().toISOString());
}

describe("homework quality check", () => {
  it("is for the teacher of the assignment only", async () => {
    await expectTeacherOnly(quality, ASSIGNMENT_BODY);
    expect((await quality({ assignmentId: "asg_main_idea" })).status).toBe(404);
  });

  it("finds nothing by rule in an assignment that is sound", async () => {
    const { response, payload } = await sentToProvider(() => quality(ASSIGNMENT_BODY));
    const body = await readJson<{ data: HomeworkQualityDraft; figures: QualityFigures }>(response);
    expect(body.figures.questionCount).toBe(4);
    expect(body.figures.capMinutes).toBe(60);
    expect(body.figures.totalMinutes).toBeGreaterThan(0);
    expect(body.figures.ruleIssueCount).toBe(0);
    expect(body.data.issues).toEqual([]);
    expect(body.data.strengths.length).toBeGreaterThan(0);

    // The questions are sent without their answers.
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("correctIndex");
    expect(sent).not.toContain("acceptedAnswers");
    expect(sent).not.toContain("explanation");
    expect(sent).not.toContain("Maya Lin");
  });

  it("returns what the rule check found and keeps it in the draft", async () => {
    seedRoughAssignment();
    const { response, payload } = await sentToProvider(() => quality({ assignmentId: "asg_rough", notes: "" }));
    const body = await readJson<{ data: HomeworkQualityDraft; figures: QualityFigures }>(response);
    expect(body.figures.questionCount).toBe(44);
    expect(body.figures.totalMinutes).toBeGreaterThan(60);
    expect(body.figures.ruleIssueCount).toBe(body.figures.ruleIssues.length);
    expect(body.figures.ruleIssues.map((issue) => issue.kind).sort()).toEqual(["表述", "表述", "答案泄漏", "超时", "重复"].sort());

    // Every issue the rule found is in the draft, whichever provider answered.
    for (const issue of body.figures.ruleIssues) {
      expect(body.data.issues.some((entry) => entry.prompt === issue.prompt && entry.kind === issue.kind)).toBe(true);
    }
    // The rule check is sent to the provider as a fact.
    expect(payload.ruleIssues).toEqual(body.figures.ruleIssues);
  });

  it("quotes the school's system when a grade may be set no written homework", async () => {
    getDb()
      .prepare("INSERT INTO classes (id, school_id, name, subject, grade_level, teacher_id, room, period) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run("cls_g2math", "sch_maple", "Grade 2 Maths", "Math", 2, ACCOUNTS.teacher.id, "101", "1");
    getDb()
      .prepare(
        `INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, questions_json, rubric_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, '[]', ?)`,
      )
      .run(
        "asg_g2",
        "cls_g2math",
        "Written practice",
        "",
        "Math",
        "2026-12-30",
        ACCOUNTS.teacher.id,
        JSON.stringify([{ id: "q1", type: "short_answer", prompt: "计算 7 + 8，写出过程。", points: 2, acceptedAnswers: ["15"] }]),
        new Date().toISOString(),
      );
    const { response } = await sentToProvider(() => quality({ assignmentId: "asg_g2", notes: "" }));
    const body = await readJson<{ figures: QualityFigures }>(response);
    expect(body.figures.capMinutes).toBe(0);
    const overTime = body.figures.ruleIssues.find((issue) => issue.kind === "超时");
    // The note carries the rule in the system's own words, not a sentence the service wrote.
    expect(overTime?.note).toContain(homeworkCapRule(2));
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("assignments");
    const submissions = rowCount("submissions");
    await quality(ASSIGNMENT_BODY);
    expect(auditRows("homework_quality")).toEqual(auditRow);
    expect(rowCount("assignments")).toBe(before);
    expect(rowCount("submissions")).toBe(submissions);
  });

  it("needs an assignment", async () => {
    expect((await quality({})).status).toBe(400);
    expect((await quality({ assignmentId: "asg_missing" })).status).toBe(404);
  });
});

/* --------------------------------------------------------- wrong answers */

const wrongAnswers = caller(wrongAnswerAnalysis, "/api/teacher/ai/wrong-answer-analysis");

describe("wrong-answer analysis", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(wrongAnswers, QUESTION_BODY);
    expect((await wrongAnswers({ ...QUESTION_BODY, classId: "cls_g7math" })).status).toBe(404);
  });

  it("sends the question and the wrong answers, and no right answer or name", async () => {
    const { response, payload } = await sentToProvider(() => wrongAnswers(QUESTION_BODY));
    const body = await readJson<{ data: WrongAnswerDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.causes.length).toBeGreaterThan(0);
    for (const cause of body.data.causes) {
      expect(cause.share).toMatch(/^[^\d]+$/);
      expect(cause.evidence.length).toBeGreaterThan(0);
    }
    expect(body.data.correction.length).toBeGreaterThan(0);

    expect(payload.question).toBe(QUESTION_BODY.question);
    expect(payload.wrongAnswers).toBe("2/6");
    expect(payload.subjectZh).toBe("数学");
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("3/4");
    expect(sent).not.toContain("Maya Lin");
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("assignments");
    await wrongAnswers(QUESTION_BODY);
    expect(auditRows("wrong_answer_analysis")).toEqual(auditRow);
    expect(rowCount("assignments")).toBe(before);
  });

  it("needs a class and a question", async () => {
    expect((await wrongAnswers({ classId: "cls_g5math" })).status).toBe(400);
    expect((await wrongAnswers({ question: "1/2 + 1/4 = ?" })).status).toBe(400);
    expect((await wrongAnswers({ ...QUESTION_BODY, question: "1+1" })).status).toBe(400);
  });
});

/* -------------------------------------------------------------- variants */

const variants = caller(variantPractice, "/api/teacher/ai/variant-practice");

describe("varied practice", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(variants, QUESTION_BODY);
    expect((await variants({ ...QUESTION_BODY, classId: "cls_g7math" })).status).toBe(404);
  });

  it("sends the question and returns variants with answers and steps", async () => {
    const { response, payload } = await sentToProvider(() => variants(QUESTION_BODY));
    const body = await readJson<{ data: VariantPracticeDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.variants.length).toBeGreaterThanOrEqual(3);
    for (const variant of body.data.variants) {
      expect(variant.answer.length).toBeGreaterThan(0);
      expect(variant.steps.length).toBeGreaterThan(0);
    }
    expect(body.data.checkNote).toContain("先做一遍");

    expect(payload.question).toBe(QUESTION_BODY.question);
    expect(payload.subjectZh).toBe("数学");
    expect(JSON.stringify(payload)).not.toContain("Maya Lin");
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("assignments");
    await variants(QUESTION_BODY);
    expect(auditRows("variant_practice")).toEqual(auditRow);
    expect(rowCount("assignments")).toBe(before);
  });

  it("needs a class and a question", async () => {
    expect((await variants({ classId: "cls_g5math" })).status).toBe(400);
    expect((await variants({ question: "计算 1/2 + 1/4，写出过程。" })).status).toBe(400);
  });
});

/* -------------------------------------------------------------- holiday */

const holiday = caller(holidayHomework, "/api/teacher/ai/holiday-homework");
const HOLIDAY_BODY = { classId: "cls_g5math", topic: "暑假", notes: "" };

describe("holiday practice homework", () => {
  it("is for the teacher of the class only", async () => {
    await expectTeacherOnly(holiday, HOLIDAY_BODY);
    expect((await holiday({ ...HOLIDAY_BODY, classId: "cls_g7math" })).status).toBe(404);
  });

  it("sends the topic and returns tasks, safety notes and a note for the family", async () => {
    const { response, payload } = await sentToProvider(() => holiday(HOLIDAY_BODY));
    const body = await readJson<{ data: HolidayHomeworkDraft; provider: string }>(response);
    expect(body.provider).toBe("demo");
    expect(body.data.title).toContain("暑假");
    expect(body.data.tasks.length).toBeGreaterThan(0);
    for (const task of body.data.tasks) {
      expect(task.criteria.length).toBeGreaterThan(0);
      expect(Number.isInteger(task.minutes)).toBe(true);
    }
    expect(body.data.safety.length).toBeGreaterThan(0);
    expect(body.data.familyNote.length).toBeGreaterThan(0);

    expect(payload.topic).toBe("暑假");
    expect(payload.gradeLevel).toBe(5);
    expect(JSON.stringify(payload)).not.toContain("Maya Lin");
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("assignments");
    await holiday(HOLIDAY_BODY);
    expect(auditRows("holiday_homework")).toEqual(auditRow);
    expect(rowCount("assignments")).toBe(before);
  });

  it("needs a class and a topic", async () => {
    expect((await holiday({ classId: "cls_g5math" })).status).toBe(400);
    expect((await holiday({ topic: "暑假" })).status).toBe(400);
  });
});

/* --------------------------------------------------------------- review */

const review = caller(homeworkReview, "/api/teacher/ai/homework-review");
const REVIEW_BODY = { assignmentId: "asg_frac_equiv", notes: "" };

interface ReviewFigures {
  assigned: number;
  submitted: number;
  averagePct: number | null;
  weakQuestionCount: number;
}

describe("homework review script", () => {
  it("is for the teacher of the assignment only", async () => {
    await expectTeacherOnly(review, REVIEW_BODY);
    expect((await review({ assignmentId: "asg_main_idea" })).status).toBe(404);
  });

  it("sends each question's rate and common wrong answers, and no name or answer", async () => {
    const { response, payload } = await sentToProvider(() => review(REVIEW_BODY));
    const body = await readJson<{ data: HomeworkReviewDraft; figures: ReviewFigures }>(response);
    expect(body.figures.submitted).toBeGreaterThan(0);
    expect(body.figures.assigned).toBeGreaterThanOrEqual(body.figures.submitted);
    expect(body.figures.averagePct).not.toBeNull();
    expect(body.figures.weakQuestionCount).toBeGreaterThanOrEqual(0);
    expect(body.data.focus.length).toBeGreaterThan(0);
    expect(body.data.flow.reduce((sum, step) => sum + step.minutes, 0)).toBe(40);

    const questions = payload.questions as Record<string, unknown>[];
    expect(questions).toHaveLength(3);
    expect(Object.keys(questions[0]).sort()).toEqual(["commonWrong", "correctRate", "prompt"]);
    const sent = JSON.stringify(payload);
    expect(sent).not.toContain("Maya");
    expect(sent).not.toContain("Lin");
    expect(sent).not.toContain("answers_json");
  });

  it("needs work turned in", async () => {
    getDb().prepare("UPDATE submissions SET status = 'assigned' WHERE assignment_id = ?").run("asg_frac_equiv");
    const response = await review(REVIEW_BODY);
    expect(response.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(response)).error.message).toContain("还没有学生提交");
  });

  it("records the action and saves nothing", async () => {
    const before = rowCount("submissions");
    await review(REVIEW_BODY);
    expect(auditRows("homework_review")).toEqual(auditRow);
    expect(rowCount("submissions")).toBe(before);
  });

  it("needs an assignment", async () => {
    expect((await review({})).status).toBe(400);
    expect((await review({ assignmentId: "asg_missing" })).status).toBe(404);
  });
});
