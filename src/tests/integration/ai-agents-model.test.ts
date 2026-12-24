import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AssistantMessage, Message, TranscriptContext } from "@earendil-works/pi-ai";

/**
 * An agent's run on the Pi core when a configured model answers. A scripted
 * stand-in model and stand-in drafting provider return whatever the test
 * chooses, so the tests show what a run does with a model's answers that the
 * rules would not accept as they stand: a tool the run may not call, a tool
 * called twice, a draft whose figures do not add up, a draft that names a
 * student in full, a model that stops too early, a model that fails.
 */
type ScriptStep = AssistantMessage | ((context: TranscriptContext) => AssistantMessage);

const fake = vi.hoisted(() => ({
  script: [] as unknown[],
  /** When true, the configured model fails every request and the offline model answers. */
  fallback: false,
  /** Drafts handed back for a tool, one per call, before the offline answer is used. */
  drafts: {} as Record<string, unknown[]>,
  /** When set, a drafting call waits for this before it answers. */
  gate: null as Promise<void> | null,
  /** Called when a drafting call has reached the gate. */
  entered: null as (() => void) | null,
  toolCalls: [] as { tool: string; payload: Record<string, unknown> }[],
}));

vi.mock("@/lib/ai/providers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/providers")>();
  const { FEATURES } = await import("@/lib/ai/features");
  return {
    ...actual,
    getAiProvider: () => ({
      name: "claude" as const,
      async tutorReply() {
        throw new Error("not used in this file");
      },
      async runTool(tool: string, payload: Record<string, unknown>) {
        fake.toolCalls.push({ tool, payload });
        const feature = (FEATURES as Record<string, { demo: (input: unknown) => unknown }>)[tool];
        const queued = fake.drafts[tool]?.shift();
        if (fake.gate) {
          fake.entered?.();
          await fake.gate;
        }
        return { data: queued ?? feature.demo(payload), model: "fake-model" };
      },
    }),
  };
});

// The agent core is the real Pi loop; only the model it calls is scripted, with Pi's own
// faux provider answering the script the test sets.
vi.mock("@/lib/ai/agents/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/agents/core")>();
  const pi = await import("@earendil-works/pi-ai");
  return {
    ...actual,
    coreIdentity: () => ({ provider: "claude" as const, model: "fake-model" }),
    getAgentCore: (offlineReply: Parameters<typeof actual.offlineCore>[0]) => {
      if (fake.fallback) {
        const offline = actual.offlineCore(offlineReply);
        const failing: import("@earendil-works/pi-agent-core").StreamFn = () => {
          const stream = pi.createAssistantMessageEventStream();
          const failure = pi.fauxAssistantMessage([pi.fauxText("")], { stopReason: "error", errorMessage: "网关不可用" });
          stream.push({ type: "error", reason: "error", error: failure });
          stream.end(failure);
          return stream;
        };
        return { provider: "claude" as const, fallback: true, model: offline.model, streamFn: actual.withOfflineFallback(failing, offline) };
      }
      const faux = pi.fauxProvider({ provider: "claude", models: [{ id: "fake-model", name: "fake-model" }] });
      const models = pi.createModels();
      models.setProvider(faux.provider);
      faux.setResponses(
        Array.from({ length: 16 }, () => (context: TranscriptContext) => {
          const next = fake.script.shift() as ScriptStep | undefined;
          if (!next) return pi.fauxAssistantMessage([pi.fauxText("（测试脚本用尽）")]);
          return typeof next === "function" ? next(context) : next;
        }),
      );
      return {
        provider: "claude" as const,
        fallback: false,
        model: faux.getModel(),
        streamFn: models.streamSimple.bind(models),
      };
    },
  };
});

import { POST as startRoute } from "@/app/api/agents/route";
import { POST as advanceRoute } from "@/app/api/agents/runs/[id]/advance/route";
import { DELETE as discardRoute } from "@/app/api/agents/runs/[id]/route";
import { fauxAssistantMessage, fauxText, fauxToolCall } from "@earendil-works/pi-ai";
import { resetAiRateLimit } from "@/lib/ai-route";
import { FEATURES } from "@/lib/ai/features";
import { getDb } from "@/lib/db/connection";
import { resetBusyRuns, type AgentRunView } from "@/lib/services/ai/agents";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";
import { auditRows } from "../tools-helpers";

useTestDb();
beforeEach(() => {
  resetAiRateLimit();
  resetBusyRuns();
  fake.script = [];
  fake.fallback = false;
  fake.drafts = {};
  fake.gate = null;
  fake.entered = null;
  fake.toolCalls = [];
});

const LESSON = { agent: "lesson_prep", classId: "cls_g5math", topic: "异分母分数加减法", notes: "学生在通分时容易直接把分子相加。" };
const PLAYBOOK = ["standard_alignment", "learning_objectives", "key_points", "lesson_design", "homework_tiered"];

/** What the scripted model answers: one tool call. */
const call = (tool: string, note?: string) =>
  fauxAssistantMessage([fauxToolCall(tool, note === undefined ? {} : { note })], { stopReason: "toolUse" });

/** What the scripted model answers: several tool calls in one message. */
const callAll = (...tools: string[]) =>
  fauxAssistantMessage(
    tools.map((tool) => fauxToolCall(tool, {})),
    { stopReason: "toolUse" },
  );

/** What the scripted model answers: text, no tool calls. */
const say = (text: string) => fauxAssistantMessage([fauxText(text)]);

/** A script that calls each of the tools in order and then says the given text. */
const playbook = (...tools: string[]) => [...tools.map((tool) => call(tool)), say("小结")];

const start = (body: unknown = LESSON) => startRoute(apiRequest("/api/agents", { method: "POST", body, user: ACCOUNTS.teacher }));
const advance = (id: string) =>
  advanceRoute(apiRequest(`/api/agents/runs/${id}/advance`, { method: "POST", user: ACCOUNTS.teacher }), {
    params: Promise.resolve({ id }),
  });
const discard = (id: string) =>
  discardRoute(apiRequest(`/api/agents/runs/${id}`, { method: "DELETE", user: ACCOUNTS.teacher }), {
    params: Promise.resolve({ id }),
  });

async function runOf(response: Response): Promise<AgentRunView> {
  return (await readJson<{ run: AgentRunView }>(response)).run;
}

async function drive(body: unknown = LESSON): Promise<AgentRunView> {
  let run = await runOf(await start(body));
  while (run.status === "running") run = await runOf(await advance(run.id));
  return run;
}

/** Continue a run from its current state until it stops. */
async function driveFrom(run: AgentRunView): Promise<AgentRunView> {
  let current = run;
  while (current.status === "running") current = await runOf(await advance(current.id));
  return current;
}

/** The transcript the run stored, as the model saw it. */
function transcript(runId: string): Message[] {
  const row = getDb().prepare("SELECT transcript_json FROM agent_runs WHERE id = ?").get(runId) as { transcript_json: string };
  return JSON.parse(row.transcript_json) as Message[];
}

function toolResultTexts(messages: Message[]): string[] {
  return messages
    .filter((message) => message.role === "toolResult")
    .map((message) => message.content.map((block) => (block.type === "text" ? block.text : "")).join(""));
}

function userTexts(messages: Message[]): string[] {
  return messages
    .filter((message) => message.role === "user")
    .map((message) =>
      typeof message.content === "string"
        ? message.content
        : message.content.map((block) => (block.type === "text" ? block.text : "")).join(""),
    );
}

/** The offline lesson, with its first step changed so that the steps no longer add up to the period. */
function lessonWithMinutes(extra: number): unknown {
  const feature = FEATURES.lesson_design;
  const draft = feature.demo(feature.sample) as { steps: { minutes: number }[] };
  return { ...draft, steps: draft.steps.map((step, index) => (index === 0 ? { ...step, minutes: step.minutes + extra } : step)) };
}

/** The offline blueprint, with its first row changed so that the marks no longer add up to 100. */
function blueprintWithTotal(total: number): unknown {
  const feature = FEATURES.exam_blueprint;
  const draft = feature.demo(feature.sample) as { rows: { points: number }[] };
  const current = draft.rows.reduce((sum, row) => sum + row.points, 0);
  return { ...draft, rows: draft.rows.map((row, index) => (index === 0 ? { ...row, points: row.points - (current - total) } : row)) };
}

/** The offline paper plan, with its first part changed so that the minutes no longer add up to the exam. */
function paperWithMinutes(extra: number): unknown {
  const feature = FEATURES.exam_paper_plan;
  const draft = feature.demo(feature.sample) as { sections: { minutes: number }[] };
  return { ...draft, sections: draft.sections.map((part, index) => (index === 0 ? { ...part, minutes: part.minutes + extra } : part)) };
}

describe("the tools a model calls", () => {
  it("are taken in the model's order, and the tools the rules allowed are what the run offers", async () => {
    fake.script = [
      call("homework_tiered", "  少一些  "),
      call("lesson_design"),
      call("standard_alignment"),
      call("learning_objectives"),
      call("key_points"),
      say("都起草好了。"),
    ];
    const started = await runOf(await start());
    expect(started.status).toBe("running");
    expect(started.provider).toBe("claude");
    expect(started.model).toBe("fake-model");
    expect(started.plan.map((entry) => entry.tool)).toEqual(PLAYBOOK);
    expect(started.steps).toEqual([]);

    const run = await runOf(await advance(started.id));
    expect(run.status).toBe("running");
    expect(run.steps.map((step) => step.tool)).toEqual(["homework_tiered"]);
    expect(run.plan.find((entry) => entry.tool === "homework_tiered")?.status).toBe("done");

    const finished = await driveFrom(run);
    expect(finished.status).toBe("done");
    expect(finished.steps.map((step) => step.tool)).toEqual([
      "homework_tiered",
      "lesson_design",
      "standard_alignment",
      "learning_objectives",
      "key_points",
    ]);
    expect(finished.summary).toBe("都起草好了。");
    expect(finished.provider).toBe("claude");
    expect(finished.steps.every((step) => step.provider === "claude" && step.model === "fake-model")).toBe(true);
  });

  it("takes what the model noted for a step, after the person's own words", async () => {
    fake.script = [
      call("standard_alignment"),
      call("learning_objectives"),
      call("key_points"),
      call("lesson_design", "突出通分"),
      say("好"),
    ];
    const run = await drive();
    const first = fake.toolCalls.find((entry) => entry.tool === "standard_alignment");
    expect(first?.payload.notes).toBe(LESSON.notes);
    const lesson = fake.toolCalls.find((entry) => entry.tool === "lesson_design");
    const notes = String(lesson?.payload.notes);
    // What the person typed first, then the model's note, then what the earlier drafts said.
    expect(notes.startsWith(`${LESSON.notes}\n突出通分`)).toBe(true);
    expect(notes).toContain("【前面步骤 learning_objectives 的草稿要点】");
    expect(notes).toContain("【前面步骤 key_points 的草稿要点】");
    expect(notes).toContain("objectives：");
    expect(notes.length).toBeLessThanOrEqual(1000);
    // The note that was given is kept with the step for the person to see.
    expect(run.steps.find((step) => step.tool === "lesson_design")?.notes).toContain("突出通分");
  });

  it("is told what a correction needs, without cutting the person's own words", async () => {
    const notes = "字".repeat(900);
    fake.script = [call("standard_alignment"), call("lesson_design"), call("lesson_design"), say("改好了")];
    fake.drafts.lesson_design = [lessonWithMinutes(10), lessonWithMinutes(0)];
    const run = await drive({ ...LESSON, notes });
    const lesson = run.steps.filter((step) => step.tool === "lesson_design");
    expect(lesson.map((step) => step.kind)).toEqual(["tool", "repair"]);
    expect(lesson[1].notes.startsWith(notes)).toBe(true);
    expect(lesson[1].notes).toContain("【需要修正】");
    expect(lesson[1].notes).toContain("合计为 50 分钟");
    expect(lesson[1].notes.length).toBeLessThanOrEqual(1000);
  });

  it("offers no tool the rules left out, and blocks a tool called a second time", async () => {
    getDb()
      .prepare("INSERT INTO classes (id, school_id, name, subject, grade_level, teacher_id) VALUES ('cls_g2math', 'sch_maple', 'Grade 2 Math', 'Math', 2, 'tch_rivera')")
      .run();
    // Grade 2 gets no written-homework draft: homework_tiered is not offered. standard_alignment is
    // asked for twice in one message; the second call is blocked.
    fake.script = [callAll("homework_tiered", "standard_alignment", "standard_alignment"), say("就这些。")];
    const run = await drive({ ...LESSON, classId: "cls_g2math" });
    expect(run.status).toBe("done");
    expect(run.plan.map((entry) => entry.tool)).toEqual(["standard_alignment", "learning_objectives", "key_points", "lesson_design"]);
    expect(run.steps.map((step) => step.tool)).toEqual(["standard_alignment"]);

    const results = toolResultTexts(transcript(run.id));
    // The model is told why each call did not run.
    expect(results.some((text) => text.includes("这个工具不在本次运行的范围内"))).toBe(true);
    expect(results.some((text) => text.includes("这个工具已经调用过了"))).toBe(true);
    expect(auditRows("homework_tiered")).toEqual([]);
  });
});

describe("the drafts a model gets back", () => {
  it("are checked, and a failed figure is shown to the model to correct", async () => {
    fake.script = [call("standard_alignment"), call("lesson_design"), call("lesson_design"), say("改好了")];
    fake.drafts.lesson_design = [lessonWithMinutes(10), lessonWithMinutes(0)];
    const run = await drive();
    const lesson = run.steps.filter((step) => step.tool === "lesson_design");
    expect(lesson.map((step) => step.kind)).toEqual(["tool", "repair"]);
    expect(lesson.map((step) => step.status)).toEqual(["superseded", "done"]);
    expect(lesson[0].checks.find((check) => check.id === "lesson_minutes")).toMatchObject({
      ok: false,
      vars: { minutes: 50, period: 40 },
    });
    expect(lesson[1].checks.every((check) => check.ok)).toBe(true);
    // The model sees what failed, with the figures the rule worked out.
    const results = toolResultTexts(transcript(run.id));
    expect(results.some((text) => text.includes("检查未通过") && text.includes("合计为 50 分钟") && text.includes("等于 40 分钟"))).toBe(true);
    expect(results.some((text) => text.includes("检查通过"))).toBe(true);
    // The run's checks speak for the draft that stands.
    expect(run.issues).toEqual([]);
  });

  it("leaves a failure for the person when the model's correction fails the same check", async () => {
    fake.script = [call("standard_alignment"), call("lesson_design"), call("lesson_design"), call("lesson_design"), say("尽力了")];
    fake.drafts.lesson_design = [lessonWithMinutes(10), lessonWithMinutes(5), lessonWithMinutes(5)];
    const run = await drive();
    const lesson = run.steps.filter((step) => step.tool === "lesson_design");
    // A third call is blocked: one correction per tool.
    expect(lesson.map((step) => step.kind)).toEqual(["tool", "repair"]);
    expect(run.status).toBe("done");
    expect(run.issues.map((issue) => issue.check.id)).toEqual(["lesson_minutes"]);
    expect(toolResultTexts(transcript(run.id)).some((text) => text.includes("已经调用过了"))).toBe(true);
  });

  it("corrects each tool at most once, and stops a further correction", async () => {
    fake.script = [
      call("exam_blueprint"),
      call("exam_paper_plan"),
      call("exam_blueprint"),
      call("exam_paper_plan"),
      call("exam_paper_plan"),
      call("exam_prep_plan"),
      call("exam_stress"),
      say("完成"),
    ];
    fake.drafts.exam_blueprint = [blueprintWithTotal(90), blueprintWithTotal(100)];
    fake.drafts.exam_paper_plan = [paperWithMinutes(10), paperWithMinutes(5), paperWithMinutes(5)];
    const run = await drive({ agent: "exam_prep", classId: "cls_g5math", topic: "分数加减法", notes: "" });
    expect(run.status).toBe("done");
    // The steps are in the order the model asked for them.
    expect(run.steps.map((step) => `${step.tool}:${step.kind}:${step.status}`)).toEqual([
      "exam_blueprint:tool:superseded",
      "exam_paper_plan:tool:superseded",
      "exam_blueprint:repair:done",
      "exam_paper_plan:repair:done",
      "exam_prep_plan:tool:done",
      "exam_stress:tool:done",
    ]);
    expect(run.issues.map((issue) => issue.check.id)).toEqual(["paper_minutes"]);
    expect(fake.toolCalls.filter((entry) => entry.tool === "exam_paper_plan")).toHaveLength(2);
    expect(toolResultTexts(transcript(run.id)).some((text) => text.includes("已经调用过了"))).toBe(true);
  });

  it("has a student's full name taken out, and tells the model so", async () => {
    const draft = lessonWithMinutes(0) as { board: string };
    fake.script = [call("standard_alignment"), call("lesson_design"), say("完成")];
    fake.drafts.lesson_design = [{ ...draft, board: "板书：Maya Lin 的解题过程" }];
    const run = await drive();
    const lesson = run.steps.find((step) => step.tool === "lesson_design");
    expect(JSON.stringify(lesson?.data)).not.toContain("Maya Lin");
    expect(JSON.stringify(lesson?.data)).toContain("[name]");
    expect(lesson?.checks.find((check) => check.id === "names_removed")).toEqual({
      id: "names_removed",
      ok: false,
      repairable: false,
    });
    expect(run.issues.map((issue) => issue.check.id)).toEqual(["names_removed"]);
    expect(JSON.stringify(lesson?.data)).not.toContain("Maya");
    const results = toolResultTexts(transcript(run.id));
    expect(results.some((text) => text.includes("草稿中不要写学生的全名"))).toBe(true);
  });
});

describe("the tool budget", () => {
  it("counts a tool called again toward the budget, and ends the run when it is spent", async () => {
    // The first call runs; seven more are refused. The eighth call spends the budget of 8 and
    // the run ends there, without a further model turn.
    fake.script = [call("standard_alignment"), ...Array.from({ length: 7 }, () => call("standard_alignment")), say("不应答")];
    const run = await drive();
    expect(run.status).toBe("done");
    expect(run.steps.map((step) => step.tool)).toEqual(["standard_alignment"]);
    expect(run.summary).not.toBe("不应答");
    expect(run.summary).toContain("本次运行完成 1 步");
    expect(JSON.stringify(transcript(run.id))).not.toContain("不应答");
  });

  it("counts a tool the run does not offer toward the budget too", async () => {
    fake.script = [...Array.from({ length: 8 }, () => call("quiz")), say("不应答")];
    const run = await drive();
    expect(run.status).toBe("done");
    expect(run.steps).toEqual([]);
    expect(run.summary).toContain("本次运行没有完成任何一步");
    expect(JSON.stringify(transcript(run.id))).not.toContain("不应答");
    expect(toolResultTexts(transcript(run.id)).filter((text) => text.includes("不在本次运行的范围"))).toHaveLength(8);
  });

  it("counts an unoffered tool call in a family run the same way", async () => {
    // Grade 2 has no written-homework tool; asking for it spends the budget without running.
    getDb()
      .prepare("INSERT INTO classes (id, school_id, name, subject, grade_level, teacher_id) VALUES ('cls_g2math', 'sch_maple', 'Grade 2 Math', 'Math', 2, 'tch_rivera')")
      .run();
    fake.script = [call("homework_tiered"), say("没有这个工具")];
    const run = await drive({ ...LESSON, classId: "cls_g2math" });
    // The text turn is answered with a reminder, and the script gives no tool call after it, so
    // the run ends with the gap noted.
    expect(run.status).toBe("done");
    expect(run.steps).toEqual([]);
    expect(run.summary).toContain("有必须调用的工具没有调用");
    expect(run.plan.find((entry) => entry.tool === "homework_tiered")).toBeUndefined();
  });
});

describe("a model that stops too early or fails", () => {
  it("is reminded once of a tool the run must call, then ends with the gap noted", async () => {
    fake.script = [say("我觉得可以了。"), say("真的可以了。")];
    const run = await drive();
    expect(run.status).toBe("done");
    expect(run.steps).toEqual([]);
    // The first stop was answered with one reminder; the second was the end.
    const asked = userTexts(transcript(run.id));
    expect(asked.filter((text) => text.includes("还有必须调用的工具没有调用"))).toHaveLength(1);
    expect(asked[1]).toContain("课标对齐");
    expect(run.summary).toContain("有必须调用的工具没有调用");
    expect(run.plan.every((entry) => entry.status === "pending")).toBe(true);
  });

  it("is reminded in the same request, and goes on to call the tools it was reminded of", async () => {
    fake.script = [
      say("先这样。"),
      (context: TranscriptContext) => {
        const last = context.messages[context.messages.length - 1];
        const text =
          last.role === "user"
            ? typeof last.content === "string"
              ? last.content
              : last.content.map((block) => (block.type === "text" ? block.text : "")).join("")
            : "";
        return text.includes("必须调用") ? call("standard_alignment") : say("没有收到提醒");
      },
      ...["learning_objectives", "key_points", "lesson_design", "homework_tiered"].map((tool) => call(tool)),
      say("全部完成。"),
    ];
    const run = await drive();
    expect(run.status).toBe("done");
    expect(run.steps.map((step) => step.tool).sort()).toEqual([...PLAYBOOK].sort());
    expect(run.summary).toBe("全部完成。");
  });

  it("stops the run with the error when the model fails", async () => {
    fake.script = [fauxAssistantMessage([fauxText("")], { stopReason: "error", errorMessage: "模型暂时不可用（测试）。" })];
    const run = await drive();
    expect(run.status).toBe("failed");
    expect(run.steps).toEqual([]);
    expect(run.error).toContain("模型暂时不可用");
    // A failed run writes no finish row; the tools that ran, if any, wrote theirs.
    expect(auditRows("agent_finish")).toEqual([]);
  });

  it("keeps a staff name, an email and a phone number out of the stored transcript and summary", async () => {
    fake.script = [
      call("standard_alignment", "use Dr. Sarah Chen sarah.chen@maplegrove.edu or 555-0142"),
      call("learning_objectives"),
      call("key_points"),
      call("lesson_design"),
      call("homework_tiered"),
      say("请联系 Dr. Sarah Chen <sarah.chen@maplegrove.edu>，电话 555-0142。"),
    ];
    const run = await drive();
    const stored = JSON.stringify(transcript(run.id));
    expect(stored).not.toContain("Sarah Chen");
    expect(stored).not.toContain("sarah.chen@maplegrove.edu");
    expect(stored).not.toContain("555-0142");
    expect(stored).toContain("[name]");
    expect(stored).toContain("[email]");
    expect(stored).toContain("[phone number]");
    expect(run.steps[0].notes).toContain("[name]");
    expect(run.steps[0].notes).not.toContain("Sarah Chen");
    expect(run.summary).toContain("[name]");
    expect(run.summary).not.toContain("Sarah Chen");
  });

  it("is answered by the offline model, and recorded as a fallback, when the configured model fails", async () => {
    fake.fallback = true;
    const run = await drive();
    expect(run.status).toBe("done");
    expect(run.steps.map((step) => step.tool)).toEqual(PLAYBOOK);
    expect(run.summary).toContain("本次运行完成 5 步");
    expect(run.provider).toBe("demo");
    expect(auditRows("agent_finish")).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "fallback", provider: "demo" },
    ]);
    // The offline model's own playbook is what ran; no scripted reply was used.
    expect(fake.script).toEqual([]);
  });

  it("records a model's tool-call note without a student's full name", async () => {
    fake.script = [call("standard_alignment", "先看 Maya Lin 的作业"), say("好")];
    const run = await drive();
    const first = fake.toolCalls.find((entry) => entry.tool === "standard_alignment");
    expect(String(first?.payload.notes)).toContain("先看 [name] 的作业");
    expect(String(first?.payload.notes)).not.toContain("Maya Lin");
    expect(JSON.stringify(transcript(run.id))).not.toContain("Maya Lin");
    expect(JSON.stringify(transcript(run.id))).toContain("先看 [name] 的作业");
  });

  it("keeps the summary the model wrote, with personal details taken out", async () => {
    fake.script = [...PLAYBOOK.map((tool) => call(tool)), say("  写好了：Maya Lin 的作业已分析。  ")];
    const run = await drive();
    expect(run.summary).toBe("写好了：[name] 的作业已分析。");
    expect(auditRows("agent_finish")[0]).toMatchObject({ status: "ok", provider: "claude" });
  });

  it("falls back to the run's own summary when the model wrote none", async () => {
    fake.script = [...PLAYBOOK.map((tool) => call(tool)), say("   ")];
    const run = await drive();
    expect(run.summary).toContain("本次运行完成 5 步");
    expect(run.summary).toContain("各项检查均通过");
  });
});

describe("a run takes one step at a time", () => {
  it("turns away a second advance, and a discard, while a step is in progress", async () => {
    fake.script = playbook(...PLAYBOOK);
    let release!: () => void;
    let entered!: () => void;
    fake.gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const reached = new Promise<void>((resolve) => {
      entered = resolve;
    });
    fake.entered = () => entered();

    const started = await runOf(await start());
    const first = advance(started.id);
    await reached;
    expect((await advance(started.id)).status).toBe(409);
    expect((await discard(started.id)).status).toBe(409);

    release();
    const done = await runOf(await first);
    expect(done.steps).toHaveLength(1);
    expect(done.status).toBe("running");
    // The transcript is kept after every turn, so the next request can continue from it.
    expect(transcript(started.id).map((message) => message.role)).toEqual(["system", "user", "assistant", "toolResult"]);
    expect((await discard(started.id)).status).toBe(200);
  });
});

describe("the audit log", () => {
  it("records the start, each tool under its own name, and the finish", async () => {
    fake.script = playbook(...PLAYBOOK);
    const run = await drive();
    expect(run.status).toBe("done");
    expect(auditRows("agent_start")).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "none" },
    ]);
    expect(auditRows("agent_finish")).toEqual([
      { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "claude" },
    ]);
    for (const tool of PLAYBOOK) {
      expect(auditRows(tool)).toEqual([
        { actorId: ACCOUNTS.teacher.id, actorRole: "teacher", status: "ok", provider: "claude" },
      ]);
    }
    // Nothing sent to a provider holds a person's full name.
    const sent = JSON.stringify(fake.toolCalls.map((entry) => entry.payload));
    const names = getDb().prepare("SELECT name FROM users").all() as unknown as { name: string }[];
    for (const { name } of names) expect(sent).not.toContain(name);
    expect(JSON.stringify(transcript(run.id))).not.toContain("Maya Lin");
  });
});
