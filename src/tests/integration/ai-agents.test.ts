import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as startRoute, GET as listRoute } from "@/app/api/agents/route";
import { DELETE as deleteRoute, GET as getRoute } from "@/app/api/agents/runs/[id]/route";
import { POST as advanceRoute } from "@/app/api/agents/runs/[id]/advance/route";
import { POST as decideRoute } from "@/app/api/agents/runs/[id]/actions/[actionId]/route";
import { resetAiRateLimit } from "@/lib/ai-route";
import { findUserById } from "@/lib/auth/user";
import { demoProvider } from "@/lib/ai/providers/demo";
import { getDb } from "@/lib/db/connection";
import { resetBusyRuns, type AgentRunView } from "@/lib/services/ai/agents";
import { listTeacherStudents } from "@/lib/services/ai";
import { assignmentStats, ownAssignment } from "@/lib/services/ai/tools/shared";
import { updatePolicy } from "@/lib/services/school";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows, rowCount } from "../tools-helpers";
import type { Role, User } from "@/lib/types";

/**
 * AI agents end to end, through the routes: who may start one, what a run
 * does step by step, what it stores, what it may propose, and what happens
 * only when a person approves.
 */

useTestDb();
beforeEach(() => {
  resetAiRateLimit();
  resetBusyRuns();
});

type Account = { id: string; role: Role };

const params = <P extends Record<string, string>>(values: P) => ({ params: Promise.resolve(values) });

const start = (body: unknown, user: Account | null = ACCOUNTS.teacher) =>
  startRoute(apiRequest("/api/agents", { method: "POST", body, user: user ?? undefined }));

const advance = (id: string, user: Account | null = ACCOUNTS.teacher) =>
  advanceRoute(apiRequest(`/api/agents/runs/${id}/advance`, { method: "POST", user: user ?? undefined }), params({ id }));

const show = (id: string, user: Account | null = ACCOUNTS.teacher) =>
  getRoute(apiRequest(`/api/agents/runs/${id}`, { user: user ?? undefined }), params({ id }));

const discard = (id: string, user: Account | null = ACCOUNTS.teacher) =>
  deleteRoute(apiRequest(`/api/agents/runs/${id}`, { method: "DELETE", user: user ?? undefined }), params({ id }));

const decide = (id: string, actionId: string, body: unknown, user: Account | null = ACCOUNTS.teacher) =>
  decideRoute(
    apiRequest(`/api/agents/runs/${id}/actions/${actionId}`, { method: "POST", body, user: user ?? undefined }),
    params({ id, actionId }),
  );

async function runOf(response: Response): Promise<AgentRunView> {
  return (await readJson<{ run: AgentRunView }>(response)).run;
}

/** Start a run and take every step until it stops. */
async function drive(body: unknown, user: Account = ACCOUNTS.teacher): Promise<AgentRunView> {
  let run = await runOf(await start(body, user));
  while (run.status === "running") run = await runOf(await advance(run.id, user));
  return run;
}

const LESSON = { agent: "lesson_prep", classId: "cls_g5math", topic: "异分母分数加减法", notes: "学生在通分时容易直接把分子相加。" };

const ownStudentId = (): string => {
  const student = listTeacherStudents("tch_rivera").find((entry) => entry.classId === "cls_g5math");
  if (!student) throw new Error("the seeded class has no student");
  return student.id;
};

/** Every person's full name, as the school writes it. */
function fullNames(): string[] {
  const rows = getDb().prepare("SELECT name FROM users").all() as unknown as { name: string }[];
  return rows.map((row) => row.name);
}

/**
 * Every student's full name. A compliance draft names the school's own contact on purpose,
 * so the rule for a run is about students: no student's full name is stored.
 */
function studentNames(): string[] {
  const rows = getDb().prepare("SELECT name FROM users WHERE role = 'student'").all() as unknown as { name: string }[];
  return rows.map((row) => row.name);
}

function storedRuns(): string {
  const runs = getDb().prepare("SELECT * FROM agent_runs").all();
  const steps = getDb().prepare("SELECT * FROM agent_steps").all();
  const actions = getDb().prepare("SELECT * FROM agent_actions").all();
  return JSON.stringify({ runs, steps, actions });
}

describe("who may start an agent", () => {
  it("needs a signed-in person, and one whose role the agent is for", async () => {
    expect((await start(LESSON, null)).status).toBe(401);
    expect((await start(LESSON, ACCOUNTS.student)).status).toBe(403);
    expect((await start(LESSON, ACCOUNTS.parent)).status).toBe(403);
    expect((await start(LESSON, ACCOUNTS.leader)).status).toBe(403);
    expect((await start(LESSON)).status).toBe(200);

    const compliance = { agent: "compliance_pack", notes: "" };
    expect((await start(compliance, ACCOUNTS.teacher)).status).toBe(403);
    expect((await start(compliance, ACCOUNTS.parent)).status).toBe(403);
    expect((await start(compliance, ACCOUNTS.leader)).status).toBe(200);

    const family = { agent: "family_support", studentId: "stu_maya", topic: "作业" };
    expect((await start(family, ACCOUNTS.teacher)).status).toBe(403);
    expect((await start(family, ACCOUNTS.leader)).status).toBe(403);
    expect((await start(family, ACCOUNTS.parent)).status).toBe(200);
  });

  it("has no agent for a student", async () => {
    expect((await listRoute(apiRequest("/api/agents", { user: ACCOUNTS.student }))).status).toBe(403);
    const response = await listRoute(apiRequest("/api/agents", { user: ACCOUNTS.teacher }));
    const body = await readJson<{ agents: { id: string }[]; runs: unknown[] }>(response);
    expect(body.agents.map((agent) => agent.id)).toEqual([
      "lesson_prep",
      "assignment_review",
      "exam_prep",
      "family_outreach",
      "student_support",
    ]);
    expect(body.runs).toEqual([]);
  });

  it("turns away an agent that does not exist, and inherited names", async () => {
    for (const agent of ["nope", "toString", "constructor", "__proto__"]) {
      const response = await start({ ...LESSON, agent });
      expect(response.status).toBe(404);
    }
    expect(rowCount("agent_runs")).toBe(0);
  });

  it("turns away a class, an assignment and a student that are not the person's own", async () => {
    // Another teacher's class and assignment are reported as missing, so nothing about them leaks.
    expect((await start(LESSON, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await start({ agent: "assignment_review", assignmentId: "asg_main_idea" })).status).toBe(404);
    expect((await start({ agent: "assignment_review", assignmentId: "asg_frac_equiv" }, ACCOUNTS.otherTeacher)).status).toBe(404);
    expect((await start({ agent: "student_support", classId: "cls_g5math", studentId: "stu_leo", topic: "缺勤" })).status).toBe(404);
    expect((await start({ agent: "student_support", classId: "cls_g7math", studentId: "stu_leo", topic: "缺勤" })).status).toBe(404);
    // Another family's child.
    expect((await start({ agent: "family_support", studentId: "stu_sofia", topic: "作业" }, ACCOUNTS.parent)).status).toBe(404);
    expect((await start({ agent: "family_support", studentId: "stu_maya", topic: "作业" }, ACCOUNTS.otherParent)).status).toBe(404);
    // None of these leaves a run behind.
    expect(rowCount("agent_runs")).toBe(0);
  });

  it("needs what the agent works on and what the person must type", async () => {
    expect((await start({ agent: "lesson_prep", topic: "分数" })).status).toBe(400);
    expect((await start({ agent: "lesson_prep", classId: "cls_g5math" })).status).toBe(400);
    expect((await start({ agent: "lesson_prep", classId: "cls_g5math", topic: "分" })).status).toBe(400);
    expect((await start({ agent: "assignment_review" })).status).toBe(400);
    expect((await start({ agent: "student_support", classId: "cls_g5math", topic: "缺勤" })).status).toBe(400);
    expect((await start({ agent: "safety_readiness", notes: "" }, ACCOUNTS.leader)).status).toBe(400);
    expect((await start({ agent: "equity_report", notes: "集团内有三所学校。" }, ACCOUNTS.leader)).status).toBe(200);
    expect((await start({ agent: "equity_report", notes: "" }, ACCOUNTS.leader)).status).toBe(400);
    expect(rowCount("agent_runs")).toBe(1);
  });

  it("does not run when the school has switched AI features off", async () => {
    updatePolicy("sch_maple", { aiEnabled: false });
    expect((await start(LESSON)).status).toBe(403);
    expect(rowCount("agent_runs")).toBe(0);
  });

  it("lets a person have three unfinished runs, and no more", async () => {
    for (let index = 0; index < 3; index += 1) expect((await start(LESSON)).status).toBe(200);
    const fourth = await start(LESSON);
    expect(fourth.status).toBe(409);
    expect((await readJson<{ error: { code: string } }>(fourth)).error.code).toBe("agent_busy");
    expect(rowCount("agent_runs")).toBe(3);

    // Finishing one makes room for another.
    const runs = getDb().prepare("SELECT id FROM agent_runs ORDER BY created_at, rowid").all() as unknown as { id: string }[];
    let finished = await runOf(await advance(runs[0].id));
    while (finished.status === "running") finished = await runOf(await advance(runs[0].id));
    expect(finished.status).toBe("done");
    expect((await start(LESSON)).status).toBe(200);
  });
});

describe("a lesson preparation run", () => {
  it("plans five steps, takes them one request at a time, and finishes", async () => {
    const started = await runOf(await start(LESSON));
    expect(started.status).toBe("running");
    expect(started.goal).toBe("异分母分数加减法");
    expect(started.plan.map((entry) => entry.tool)).toEqual([
      "standard_alignment",
      "learning_objectives",
      "key_points",
      "lesson_design",
      "homework_tiered",
    ]);
    expect(started.plan.every((entry) => entry.status === "pending")).toBe(true);
    expect(started.steps).toEqual([]);
    expect(started.summary).toBe("");

    let run = started;
    const taken: string[] = [];
    while (run.status === "running") {
      run = await runOf(await advance(run.id));
      const latest = run.steps[run.steps.length - 1];
      if (run.status === "running" && latest) taken.push(latest.tool);
      // While tools are left, the plan shows what is still to come. After the last tool the run is
      // still running: the next request writes the summary.
      if (run.status === "running" && taken.length < 5) {
        expect(run.plan.filter((entry) => entry.status === "pending").length).toBeGreaterThan(0);
      }
    }
    expect(taken).toEqual(["standard_alignment", "learning_objectives", "key_points", "lesson_design", "homework_tiered"]);
    expect(run.status).toBe("done");
    expect(run.steps).toHaveLength(5);
    expect(run.steps.every((step) => step.status === "done")).toBe(true);
    expect(run.plan.every((entry) => entry.status === "done")).toBe(true);
    expect(run.actions).toEqual([]);
    expect(run.summary).toContain("本次运行完成 5 步");
    expect(run.summary).toContain("各项检查均通过");

    // Each step is a draft from the tool it names, with its checks.
    for (const step of run.steps) {
      expect(step.kind).toBe("tool");
      expect(step.provider).toBe("demo");
      expect((step.data as { checkNote: string }).checkNote).toContain("AI 草稿");
      expect(step.checks.every((check) => check.ok)).toBe(true);
    }
    // The lesson's steps add up to the period, and the homework fits the limit the system sets.
    const lesson = run.steps.find((step) => step.tool === "lesson_design");
    expect(lesson?.figures).toMatchObject({ periodMinutes: 40, stepMinutes: 40 });

    // A run that has finished takes no more steps.
    const again = await runOf(await advance(run.id));
    expect(again.steps).toHaveLength(5);
    expect((await show(run.id)).status).toBe(200);
  });

  it("writes an audit row for the start, for every tool, and for the summary", async () => {
    await drive(LESSON);
    for (const feature of ["standard_alignment", "learning_objectives", "key_points", "lesson_design", "homework_tiered"]) {
      expect(auditRows(feature)).toEqual([
        { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
      ]);
    }
    // The start makes no model call; the model's drafts and summary do.
    expect(auditRows("agent_start")).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "none" },
    ]);
    expect(auditRows("agent_finish")).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "demo" },
    ]);
    expect(auditRows("agent_action")).toEqual([]);
  });

  it("sends a provider no full name, and stores none", async () => {
    const spy = vi.spyOn(demoProvider, "runTool");
    const run = await drive({ ...LESSON, notes: "Maya Lin 缺勤三天，电话 13800138000，邮箱 maya.lin@maplegrove.edu。" });
    spy.mockRestore();

    const sent = JSON.stringify(spy.mock.calls.map((call) => call[1]));
    for (const name of fullNames()) {
      expect(sent, `sent ${name}`).not.toContain(name);
    }
    expect(sent).not.toContain("13800138000");
    expect(sent).not.toContain("maya.lin@maplegrove.edu");
    expect(sent).not.toContain("Maya");

    const stored = storedRuns();
    for (const name of fullNames()) {
      expect(stored, `stored ${name}`).not.toContain(name);
    }
    expect(stored).not.toContain("13800138000");
    expect(stored).toContain("[phone number]");
    // What the person typed is kept for the steps, with the personal details taken out.
    expect(run.notes).toContain("缺勤三天");
  });

  it("skips the homework step for a grade whose system sets no written homework", async () => {
    getDb()
      .prepare("INSERT INTO classes (id, school_id, name, subject, grade_level, teacher_id) VALUES ('cls_g2math', 'sch_maple', 'Grade 2 Math', 'Math', 2, 'tch_rivera')")
      .run();
    const started = await runOf(await start({ ...LESSON, classId: "cls_g2math" }));
    expect(started.plan.map((entry) => entry.tool)).toEqual([
      "standard_alignment",
      "learning_objectives",
      "key_points",
      "lesson_design",
    ]);
    const run = await drive({ ...LESSON, classId: "cls_g2math" });
    expect(run.status).toBe("done");
    expect(run.steps).toHaveLength(4);
    expect(auditRows("homework_tiered")).toEqual([]);
  });
});

describe("an assignment review run", () => {
  it("will not start on an assignment nobody has turned in", async () => {
    getDb()
      .prepare(
        `INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, questions_json, rubric_json, created_at)
         VALUES ('asg_new', 'cls_g5math', 'New assignment', '', 'Math', '2026-12-30', 'published', 'tch_rivera', '[]', '[]', '2026-12-20T00:00:00.000Z')`,
      )
      .run();
    const response = await start({ agent: "assignment_review", assignmentId: "asg_new" });
    expect(response.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(response)).error.message).toContain("还没有学生提交");
    expect(rowCount("agent_runs")).toBe(0);
  });

  it("reviews the marks, and looks at one question only when the class got it wrong", async () => {
    const stats = assignmentStats(ownAssignment(findUserById("tch_rivera") as User, "asg_frac_equiv"));
    const missed = stats.questions.some((question) => question.commonWrong.length > 0);
    const run = await drive({ agent: "assignment_review", assignmentId: "asg_frac_equiv", notes: "" });
    expect(run.status).toBe("done");
    const tools = run.plan.map((entry) => entry.tool);
    expect(tools.slice(0, 2)).toEqual(["score_analysis", "exam_review"]);
    expect(tools.includes("wrong_answer_analysis")).toBe(missed);
    expect(tools.includes("variant_practice")).toBe(missed);
    expect(run.steps).toHaveLength(tools.length);
    const analysis = run.steps.find((step) => step.tool === "score_analysis");
    expect(analysis?.figures).toMatchObject({ submitted: stats.submitted, assigned: stats.assigned });
    // No student's name is in what the run stored.
    const stored = storedRuns();
    for (const name of studentNames()) expect(stored).not.toContain(name);
  });

  it("sends no student's full name from an assignment's title or questions", async () => {
    const questions = [
      { id: "q1", type: "multiple_choice", prompt: "Maya Lin 有多少个苹果？", points: 1, options: ["1", "2"], correctIndex: 0 },
    ];
    getDb()
      .prepare(
        `INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, questions_json, rubric_json, created_at)
         VALUES ('asg_named', 'cls_g5math', 'Maya Lin 分数练习', '', 'Math', '2026-12-20', 'published', 'tch_rivera', ?, '[]', '2026-12-18T00:00:00.000Z')`,
      )
      .run(JSON.stringify(questions));
    getDb()
      .prepare(
        `INSERT INTO submissions (id, assignment_id, student_id, answers_json, status, submitted_at)
         VALUES ('sub_named', 'asg_named', ?, '{"q1":"1"}', 'submitted', '2026-12-19T00:00:00.000Z')`,
      )
      .run(ownStudentId());
    const spy = vi.spyOn(demoProvider, "runTool");
    const run = await drive({ agent: "assignment_review", assignmentId: "asg_named", notes: "" });
    spy.mockRestore();
    expect(run.status).toBe("done");
    expect(run.steps.map((step) => step.tool)).toEqual([
      "score_analysis",
      "exam_review",
      "wrong_answer_analysis",
      "variant_practice",
    ]);
    const sent = JSON.stringify(spy.mock.calls.map((call) => call[1]));
    expect(sent).not.toContain("Maya Lin");
    expect(JSON.stringify(run.steps.find((step) => step.tool === "score_analysis")?.data)).not.toContain("Maya Lin");
    expect(storedRuns()).not.toContain("Maya Lin");
  });

  it("passes over a tool that says its input is wrong for it, and says so", async () => {
    // A question too short for the wrong-answer tool to work on.
    const questions = [{ id: "q1", type: "multiple_choice", prompt: "1+1", points: 1, options: ["2", "3"], correctIndex: 0 }];
    getDb()
      .prepare(
        `INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, questions_json, rubric_json, created_at)
         VALUES ('asg_short', 'cls_g5math', 'Short', '', 'Math', '2026-12-20', 'published', 'tch_rivera', ?, '[]', '2026-12-18T00:00:00.000Z')`,
      )
      .run(JSON.stringify(questions));
    getDb()
      .prepare(
        `INSERT INTO submissions (id, assignment_id, student_id, answers_json, status, submitted_at)
         VALUES ('sub_short', 'asg_short', ?, '{"q1":"1"}', 'submitted', '2026-12-19T00:00:00.000Z')`,
      )
      .run(ownStudentId());

    const run = await drive({ agent: "assignment_review", assignmentId: "asg_short", notes: "" });
    expect(run.status).toBe("done");
    // The rules found a question the class got wrong, so both steps about it were planned.
    expect(run.plan.map((entry) => entry.tool)).toEqual([
      "score_analysis",
      "exam_review",
      "wrong_answer_analysis",
      "variant_practice",
    ]);
    expect(run.steps.map((step) => step.status)).toEqual(["done", "done", "skipped", "skipped"]);
    expect(run.steps[2].message).toContain("至少 4 个字");
    expect(run.summary).toContain("完成 2 步");
    expect(run.summary).toContain("有 2 步没有执行");
    expect(run.issues).toEqual([]);
  });
});

describe("what an agent proposes", () => {
  it("sends a class update only when the teacher approves it", async () => {
    const messages = rowCount("messages");
    const run = await drive({ agent: "family_outreach", classId: "cls_g5math", topic: "本周学习近况", notes: "" });
    expect(run.status).toBe("needs_approval");
    expect(run.summary).toContain("有 1 项操作等待您决定");
    expect(run.actions).toHaveLength(1);
    const action = run.actions[0];
    expect(action.kind).toBe("send_class_update");
    expect(action.status).toBe("proposed");
    const payload = action.payload as { classId: string; subject: string; body: Record<string, string> };
    expect(payload.classId).toBe("cls_g5math");
    expect(payload.subject.length).toBeGreaterThan(0);
    expect(Object.keys(payload.body).sort()).toEqual(["en", "es", "zh"]);
    // Nothing has been sent.
    expect(rowCount("messages")).toBe(messages);
    expect(auditRows("agent_action")).toEqual([]);

    // A subject the teacher left empty is refused, and the action is still there to correct.
    const empty = await decide(run.id, action.id, { decision: "approve", payload: { subject: "" } });
    expect(empty.status).toBe(400);
    expect(rowCount("messages")).toBe(messages);

    // The teacher edits the subject and approves.
    const approved = await runOf(
      await decide(run.id, action.id, { decision: "approve", payload: { subject: "五年级数学本周近况" } }),
    );
    expect(approved.status).toBe("done");
    expect(approved.actions[0].status).toBe("approved");
    const result = approved.actions[0].result as { sent: number; students: number };
    expect(result.sent).toBeGreaterThan(0);
    expect(rowCount("messages")).toBe(messages + result.sent);
    const sent = getDb().prepare("SELECT subject, body, translated_body, ai_assisted FROM messages WHERE subject = ?").all("五年级数学本周近况") as unknown as {
      subject: string;
      body: string;
      translated_body: string | null;
      ai_assisted: number;
    }[];
    expect(sent).toHaveLength(result.sent);
    expect(sent.every((message) => message.ai_assisted === 1)).toBe(true);
    expect(sent.every((message) => message.body === payload.body.en)).toBe(true);
    expect(auditRows("agent_action")).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "approved", provider: "none" },
    ]);

    // It is done once.
    expect((await decide(run.id, action.id, { decision: "approve" })).status).toBe(409);
    expect(rowCount("messages")).toBe(messages + result.sent);
  });

  it("does nothing when the teacher rejects what it proposes", async () => {
    const messages = rowCount("messages");
    const run = await drive({ agent: "family_outreach", classId: "cls_g5math", topic: "本周学习近况", notes: "" });
    const rejected = await runOf(await decide(run.id, run.actions[0].id, { decision: "reject" }));
    expect(rejected.status).toBe("done");
    expect(rejected.actions[0].status).toBe("rejected");
    expect(rowCount("messages")).toBe(messages);
    expect(auditRows("agent_action")[0].status).toBe("rejected");
  });

  it("saves a support plan only when the teacher writes the goal and approves", async () => {
    const plans = rowCount("interventions");
    const run = await drive({
      agent: "student_support",
      classId: "cls_g5math",
      studentId: ownStudentId(),
      topic: "作业缺交",
      notes: "希望先了解家里的情况。",
    });
    expect(run.status).toBe("needs_approval");
    const action = run.actions[0];
    expect(action.kind).toBe("save_support_plan");
    const payload = action.payload as { studentId: string; tier: number; goal: string; strategy: string };
    expect(payload.studentId).toBe(ownStudentId());
    expect(payload.tier).toBe(1);
    // The goal is the educator's to write; the strategy comes from the care plan.
    expect(payload.goal).toBe("");
    expect(payload.strategy.length).toBeGreaterThan(0);
    expect(rowCount("interventions")).toBe(plans);

    const noGoal = await decide(run.id, action.id, { decision: "approve", payload: { goal: "  " } });
    expect(noGoal.status).toBe(400);
    expect((await readJson<{ error: { message: string } }>(noGoal)).error.message).toContain("支持目标");
    expect(rowCount("interventions")).toBe(plans);

    const approved = await runOf(
      await decide(run.id, action.id, {
        decision: "approve",
        payload: { goal: "两周内按时提交数学作业", tier: 2, strategy: "每天放学前核对作业本" },
      }),
    );
    expect(approved.status).toBe("done");
    const saved = getDb().prepare("SELECT tier, goal, strategy, status, created_by FROM interventions ORDER BY rowid DESC LIMIT 1").get() as {
      tier: number;
      goal: string;
      strategy: string;
      status: string;
      created_by: string;
    };
    expect(saved).toEqual({
      tier: 2,
      goal: "两周内按时提交数学作业",
      strategy: "每天放学前核对作业本",
      status: "active",
      created_by: ACCOUNTS.teacher.id,
    });
    expect(rowCount("interventions")).toBe(plans + 1);
  });

  it("creates a consent form as a draft only when a leader approves", async () => {
    const forms = rowCount("forms");
    const run = await drive({ agent: "compliance_pack", notes: "" }, ACCOUNTS.leader);
    expect(run.status).toBe("needs_approval");
    expect(run.steps.map((step) => step.tool)).toEqual([
      "privacy_notice",
      "guardian_consent",
      "privacy_impact_assessment",
      "minor_audit",
    ]);
    const action = run.actions[0];
    expect(action.kind).toBe("create_form_draft");
    const payload = action.payload as { title: string; description: string; dueDate: string; fields: { label: string; type: string }[] };
    expect(payload.title.length).toBeGreaterThan(0);
    expect(payload.fields.length).toBeGreaterThan(0);
    expect(payload.fields.every((field) => field.type === "checkbox")).toBe(true);
    expect(payload.dueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(rowCount("forms")).toBe(forms);

    const approved = await runOf(await decide(run.id, action.id, { decision: "approve" }, ACCOUNTS.leader));
    expect(approved.status).toBe("done");
    expect(rowCount("forms")).toBe(forms + 1);
    const form = getDb().prepare("SELECT status, audience, title, fields_json, created_by FROM forms ORDER BY rowid DESC LIMIT 1").get() as {
      status: string;
      audience: string;
      title: string;
      fields_json: string;
      created_by: string;
    };
    expect(form.status).toBe("draft");
    expect(form.audience).toBe("school");
    expect(form.title).toBe(payload.title);
    expect(form.created_by).toBe(ACCOUNTS.leader.id);
    expect((JSON.parse(form.fields_json) as { type: string }[]).every((field) => field.type === "checkbox")).toBe(true);

    // A bad due date is refused and the form is not created.
    const second = await drive({ agent: "compliance_pack", notes: "" }, ACCOUNTS.leader);
    const bad = await decide(second.id, second.actions[0].id, { decision: "approve", payload: { dueDate: "next week" } }, ACCOUNTS.leader);
    expect(bad.status).toBe(400);
    expect(rowCount("forms")).toBe(forms + 1);
  });

  it("does not send a proposal once the school has switched AI features off", async () => {
    const run = await drive({ agent: "family_outreach", classId: "cls_g5math", topic: "本周学习近况", notes: "" });
    const messages = rowCount("messages");
    updatePolicy("sch_maple", { aiEnabled: false });

    const blocked = await decide(run.id, run.actions[0].id, { decision: "approve" });
    expect(blocked.status).toBe(403);
    expect(rowCount("messages")).toBe(messages);
    expect((await runOf(await show(run.id))).actions[0].status).toBe("proposed");

    // Rejecting does nothing, so it is allowed.
    const rejected = await runOf(await decide(run.id, run.actions[0].id, { decision: "reject" }));
    expect(rejected.status).toBe("done");
    expect(rowCount("messages")).toBe(messages);
  });

  it("says what a support plan would replace, and replaces it only when the teacher approves", async () => {
    getDb()
      .prepare(
        `INSERT INTO interventions (id, student_id, tier, goal, strategy, status, created_by, created_at, updated_at)
         VALUES ('int_old', ?, 2, '旧目标', '旧措施', 'active', 'tch_rivera', '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z')`,
      )
      .run(ownStudentId());
    const plans = rowCount("interventions");
    const run = await drive({
      agent: "student_support",
      classId: "cls_g5math",
      studentId: ownStudentId(),
      topic: "作业缺交",
      notes: "",
    });
    const action = run.actions[0];
    expect((action.payload as { replaces: unknown }).replaces).toEqual({ tier: 2, goal: "旧目标", strategy: "旧措施" });
    expect(rowCount("interventions")).toBe(plans);

    const approved = await runOf(
      await decide(run.id, action.id, {
        decision: "approve",
        // The page cannot say what would be replaced.
        payload: { goal: "新目标", strategy: "新措施", tier: 1, replaces: { tier: 3, goal: "别的", strategy: "别的" } },
      }),
    );
    expect(approved.status).toBe("done");
    expect(approved.actions[0].result).toMatchObject({ updated: true });
    expect((approved.actions[0].payload as { replaces: unknown }).replaces).toEqual({ tier: 2, goal: "旧目标", strategy: "旧措施" });
    const saved = getDb().prepare("SELECT tier, goal, strategy, status FROM interventions WHERE id = 'int_old'").get();
    expect(saved).toEqual({ tier: 1, goal: "新目标", strategy: "新措施", status: "active" });
    expect(rowCount("interventions")).toBe(plans);
  });

  it("keeps a proposal to the fields it has", async () => {
    const run = await drive({ agent: "compliance_pack", notes: "" }, ACCOUNTS.leader);
    const approved = await runOf(
      await decide(
        run.id,
        run.actions[0].id,
        { decision: "approve", payload: { audience: "grade", gradeLevel: 5, status: "published", created_by: "tch_rivera" } },
        ACCOUNTS.leader,
      ),
    );
    const form = getDb().prepare("SELECT status, audience, created_by FROM forms ORDER BY rowid DESC LIMIT 1").get();
    expect(form).toEqual({ status: "draft", audience: "school", created_by: ACCOUNTS.leader.id });
    expect(approved.actions[0].payload).not.toHaveProperty("audience");
  });

  it("is about the student the run was started for, whatever the page sends", async () => {
    // A student of another class of the same teacher.
    const other = listTeacherStudents("tch_rivera").find((entry) => entry.classId !== "cls_g5math");
    if (!other) throw new Error("the seeded teacher has one class only");
    const run = await drive({
      agent: "student_support",
      classId: "cls_g5math",
      studentId: ownStudentId(),
      topic: "作业缺交",
      notes: "",
    });
    const approved = await runOf(
      await decide(run.id, run.actions[0].id, {
        decision: "approve",
        payload: { studentId: other.id, goal: "按时提交作业", strategy: "每天核对作业本" },
      }),
    );
    expect(approved.status).toBe("done");
    const saved = getDb().prepare("SELECT student_id FROM interventions ORDER BY rowid DESC LIMIT 1").get() as { student_id: string };
    expect(saved.student_id).toBe(ownStudentId());
  });
});

describe("a family support run", () => {
  it("drafts for the parent's own child, and adds exam support only when the topic is about exams", async () => {
    const run = await drive({ agent: "family_support", studentId: "stu_maya", topic: "作业拖拉", notes: "" }, ACCOUNTS.parent);
    expect(run.status).toBe("done");
    expect(run.plan.map((entry) => entry.tool)).toEqual(["homework_coach", "parent_child_talk", "sleep_eye_care"]);

    const exams = await drive({ agent: "family_support", studentId: "stu_maya", topic: "期末考试复习", notes: "" }, ACCOUNTS.parent);
    expect(exams.plan.map((entry) => entry.tool)).toEqual([
      "homework_coach",
      "parent_child_talk",
      "sleep_eye_care",
      "exam_family_support",
    ]);
    expect(exams.steps).toHaveLength(4);
    expect(auditRows("exam_family_support")).toHaveLength(1);
  });

  it("stores the child's first name and no full name", async () => {
    await drive({ agent: "family_support", studentId: "stu_maya", topic: "作业", notes: "Maya Lin 晚上睡得晚。" }, ACCOUNTS.parent);
    const stored = storedRuns();
    for (const name of studentNames()) expect(stored).not.toContain(name);
    expect(stored).toContain("Maya");
  });
});

describe("a run belongs to the person who started it", () => {
  it("is not shown to, advanced by, decided on or discarded by anyone else", async () => {
    const run = await drive({ agent: "family_outreach", classId: "cls_g5math", topic: "本周学习近况", notes: "" });
    const actionId = run.actions[0].id;
    // A student may not use agents at all; anyone else who is signed in is told the run is not there.
    const expected = (other: Account | null): number => (other === null ? 401 : other.role === "student" ? 403 : 404);
    for (const other of [ACCOUNTS.otherTeacher, ACCOUNTS.leader, ACCOUNTS.parent, ACCOUNTS.student, null]) {
      expect((await show(run.id, other)).status, `GET as ${other?.role ?? "nobody"}`).toBe(expected(other));
      expect((await advance(run.id, other)).status).toBe(expected(other));
      expect((await discard(run.id, other)).status).toBe(expected(other));
      expect((await decide(run.id, actionId, { decision: "reject" }, other)).status).toBe(expected(other));
    }
    expect((await show("run_nope")).status).toBe(404);
    expect((await decide(run.id, "act_nope", { decision: "reject" })).status).toBe(404);
    const stored = getDb().prepare("SELECT status FROM agent_runs WHERE id = ?").get(run.id) as { status: string };
    expect(stored.status).toBe("needs_approval");
  });

  it("stops when the school switches AI features off, or the person loses the right to it", async () => {
    const started = await runOf(await start(LESSON));
    updatePolicy("sch_maple", { aiEnabled: false });
    const stopped = await runOf(await advance(started.id));
    expect(stopped.status).toBe("failed");
    expect(stopped.error).toContain("关闭 AI 功能");
    expect(stopped.steps).toEqual([]);
    expect((await advance(started.id)).status).toBe(200);
  });

  it("counts only runs taking turns among the three a person may have", async () => {
    for (let index = 0; index < 3; index += 1) {
      const run = await drive({ agent: "family_outreach", classId: "cls_g5math", topic: "本周学习近况", notes: "" });
      expect(run.status).toBe("needs_approval");
    }
    // Waiting for a decision is not taking turns: it does not hold one of the three places.
    expect((await start(LESSON)).status).toBe(200);
  });

  it("stops a run that was left unfinished for too long", async () => {
    const old = new Date(Date.now() - 30 * 60_000).toISOString();
    const started = await runOf(await start(LESSON));
    getDb().prepare("UPDATE agent_runs SET created_at = ? WHERE id = ?").run(old, started.id);

    // Opening it closes it: it is not mistaken for a run in progress, and it no longer counts as unfinished.
    const opened = await runOf(await show(started.id));
    expect(opened.status).toBe("failed");
    expect(opened.error).toContain("20 分钟");
    expect(opened.steps).toEqual([]);
    const listed = await readJson<{ runs: { id: string; status: string }[] }>(await listRoute(apiRequest("/api/agents", { user: ACCOUNTS.teacher })));
    expect(listed.runs.find((entry) => entry.id === started.id)?.status).toBe("failed");
    expect((await start(LESSON)).status).toBe(200);

    // One that goes stale between two reads is closed when it is next advanced.
    const second = await runOf(await start(LESSON));
    getDb().prepare("UPDATE agent_runs SET created_at = ? WHERE id = ?").run(old, second.id);
    const advanced = await runOf(await advance(second.id));
    expect(advanced.status).toBe("failed");
    expect(advanced.steps).toEqual([]);
  });

  it("stops when the student it works on is no longer in the teacher's class", async () => {
    const started = await runOf(
      await start({ agent: "student_support", classId: "cls_g5math", studentId: ownStudentId(), topic: "作业缺交", notes: "" }),
    );
    getDb().prepare("DELETE FROM enrollments WHERE student_id = ? AND class_id = 'cls_g5math'").run(ownStudentId());
    const stopped = await runOf(await advance(started.id));
    expect(stopped.status).toBe("failed");
    expect(stopped.error).toContain("没有找到这名学生");
    expect(stopped.steps).toEqual([]);
  });

  it("finishes a run whose final answer was stored without a finish", async () => {
    const run = await drive(LESSON);
    // Suppose the process died after the transcript was stored and before the run was finished.
    getDb().prepare("UPDATE agent_runs SET status = 'running' WHERE id = ?").run(run.id);
    const finished = await runOf(await advance(run.id));
    expect(finished.status).toBe("done");
    expect(finished.steps).toHaveLength(5);
    expect(finished.summary).toBe(run.summary);
  });

  it("stops when the class it works on is gone", async () => {
    const started = await runOf(await start(LESSON));
    getDb().prepare("DELETE FROM classes WHERE id = 'cls_g5math'").run();
    const stopped = await runOf(await advance(started.id));
    // The relationship is read again before the turn starts, so no tool runs.
    expect(stopped.status).toBe("failed");
    expect(stopped.error).toContain("没有找到这个班级");
    expect(stopped.steps).toEqual([]);
    expect(stopped.plan[0].status).toBe("pending");
  });

  it("is discarded with its steps and proposals", async () => {
    const run = await drive({ agent: "family_outreach", classId: "cls_g5math", topic: "本周学习近况", notes: "" });
    expect(rowCount("agent_runs")).toBe(1);
    expect(rowCount("agent_steps")).toBe(2);
    expect(rowCount("agent_actions")).toBe(1);
    expect((await discard(run.id)).status).toBe(200);
    expect(rowCount("agent_runs")).toBe(0);
    expect(rowCount("agent_steps")).toBe(0);
    expect(rowCount("agent_actions")).toBe(0);
    expect((await show(run.id)).status).toBe(404);
    expect((await discard(run.id)).status).toBe(404);
  });

  it("is listed for its person, newest first, with what it did", async () => {
    await drive(LESSON);
    const second = await drive({ agent: "family_outreach", classId: "cls_g5math", topic: "本周学习近况", notes: "" });
    const body = await readJson<{ runs: { id: string; agent: string; goal: string; status: string; steps: number }[] }>(
      await listRoute(apiRequest("/api/agents", { user: ACCOUNTS.teacher })),
    );
    expect(body.runs.map((entry) => entry.id)).toEqual([second.id, expect.any(String)]);
    expect(body.runs[0]).toMatchObject({ agent: "family_outreach", goal: "本周学习近况", status: "needs_approval", steps: 2 });
    expect(body.runs[1]).toMatchObject({ agent: "lesson_prep", goal: "异分母分数加减法", status: "done", steps: 5 });
  });

  it("is deleted once it is older than the school's retention period", async () => {
    const run = await drive(LESSON);
    getDb().prepare("UPDATE agent_runs SET created_at = ? WHERE id = ?").run("2020-01-01T00:00:00.000Z", run.id);
    const body = await readJson<{ runs: unknown[] }>(await listRoute(apiRequest("/api/agents", { user: ACCOUNTS.teacher })));
    expect(body.runs).toEqual([]);
    expect(rowCount("agent_runs")).toBe(0);
    expect(rowCount("agent_steps")).toBe(0);
    // Nor by its address.
    expect((await show(run.id)).status).toBe(404);
  });
});

describe("every agent, with the offline provider", () => {
  // The tools each agent offers, by rule: the offline model takes them in this order.
  const PLANS: Record<string, string[]> = {
    lesson_prep: ["standard_alignment", "learning_objectives", "key_points", "lesson_design", "homework_tiered"],
    assignment_review: ["score_analysis", "exam_review", "wrong_answer_analysis", "variant_practice"],
    exam_prep: ["exam_blueprint", "exam_paper_plan", "exam_prep_plan", "exam_stress"],
    family_outreach: ["class_update", "group_notice"],
    student_support: ["care_plan", "family_edu_advice", "parent_talk", "home_visit_outline"],
    compliance_pack: ["privacy_notice", "guardian_consent", "privacy_impact_assessment", "minor_audit"],
    ai_governance: ["ai_use_rules", "ai_labeling", "anti_addiction", "data_security"],
    safety_readiness: ["psych_crisis_plan", "emergency_plan", "disease_control"],
    equity_report: ["ai_divide", "mobile_students_report", "rural_support", "school_group_plan"],
    family_support: ["homework_coach", "parent_child_talk", "sleep_eye_care"],
  };

  it.each([
    ["lesson_prep", LESSON, ACCOUNTS.teacher],
    ["assignment_review", { agent: "assignment_review", assignmentId: "asg_frac_equiv", notes: "" }, ACCOUNTS.teacher],
    ["exam_prep", { agent: "exam_prep", classId: "cls_g5math", topic: "分数加减法", notes: "" }, ACCOUNTS.teacher],
    ["family_outreach", { agent: "family_outreach", classId: "cls_g5math", topic: "本周学习近况", notes: "" }, ACCOUNTS.teacher],
    [
      "student_support",
      { agent: "student_support", classId: "cls_g5math", studentId: ownStudentId(), topic: "作业缺交", notes: "" },
      ACCOUNTS.teacher,
    ],
    ["compliance_pack", { agent: "compliance_pack", notes: "" }, ACCOUNTS.leader],
    ["ai_governance", { agent: "ai_governance", notes: "" }, ACCOUNTS.leader],
    ["safety_readiness", { agent: "safety_readiness", scenario: "流感疫情", notes: "" }, ACCOUNTS.leader],
    ["equity_report", { agent: "equity_report", notes: "集团内有三所学校，乡村学校两所。" }, ACCOUNTS.leader],
    ["family_support", { agent: "family_support", studentId: "stu_maya", topic: "作业", notes: "" }, ACCOUNTS.parent],
  ] as const)("%s runs to the end with every check passed and nothing left undecided", async (_id, body, user) => {
    const run = await drive(body, user);
    // The three agents that propose something stop and wait; the rest are finished.
    const proposes = ["family_outreach", "student_support", "compliance_pack"].includes(_id);
    expect(run.status).toBe(proposes ? "needs_approval" : "done");
    expect(run.actions).toHaveLength(proposes ? 1 : 0);
    expect(run.plan.map((entry) => entry.tool)).toEqual(PLANS[_id]);
    expect(run.steps.map((step) => step.tool)).toEqual(PLANS[_id]);
    expect(run.steps.every((step) => step.status === "done")).toBe(true);
    expect(run.steps.flatMap((step) => step.checks).filter((check) => !check.ok)).toEqual([]);
    for (const action of run.actions) {
      const decided = await runOf(await decide(run.id, action.id, { decision: "reject" }, user));
      expect(decided.actions.find((entry) => entry.id === action.id)?.status).toBe("rejected");
    }
    expect((await runOf(await show(run.id, user))).status).toBe("done");
    const stored = storedRuns();
    for (const name of studentNames()) expect(stored, `stored ${name}`).not.toContain(name);
  });
});
