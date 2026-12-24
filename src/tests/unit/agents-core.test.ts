import { afterEach, describe, expect, it } from "vitest";
import type { StreamFn } from "@earendil-works/pi-agent-core";
import type { AssistantMessage } from "@earendil-works/pi-ai";
import {
  createAssistantMessageEventStream,
  fauxAssistantMessage,
  fauxText,
  fauxToolCall,
  normalizeContext,
} from "@earendil-works/pi-ai";
import { checkDraft, checkProblem, failedChecks, repairableFailures, repairNote } from "@/lib/ai/agents/checks";
import {
  agentBrief,
  agentSystemPrompt,
  coreIdentity,
  DEFAULT_AGENT_MODEL,
  draftResultText,
  getAgentCore,
  liveCore,
  nudgeText,
  OFFLINE_MODEL,
  offlineCore,
  providerLabel,
  TOOL_PARAMETERS,
  toolDescription,
  toolLabel,
  withOfflineFallback,
} from "@/lib/ai/agents/core";
import {
  carryText,
  composeNotes,
  digest,
  summarizeRun,
  TOOL_NOTE_MAX,
} from "@/lib/ai/agents/notes";
import { AGENTS } from "@/lib/ai/agents/registry";

/**
 * The pure parts of an agent on the Pi core: the notes a step is given, the
 * checks on a draft, the words the model is given, and the offline and live
 * Pi models with the fallback between them.
 */

const lesson = AGENTS.lesson_prep;

describe("the notes a step is given", () => {
  const draft = {
    title: "异分母分数加减法",
    objectives: [{ objective: "会通分", competency: "运算能力" }],
    empty: [],
    nothing: null,
    flag: true,
    minutes: 40,
    checkNote: "以上为 AI 草稿，使用前请核对。",
  };

  it("puts the person's own words first and whole, then the model's note and what earlier drafts said", () => {
    const person = "学生在通分时容易直接把分子相加。";
    expect(composeNotes(person, "突出算理", "")).toBe(`${person}\n突出算理`);
    expect(composeNotes(person, "", "")).toBe(person);
    expect(composeNotes("", "", "")).toBe("");
    // Nothing is added to what the person did not write.
    expect(composeNotes("", "突出算理", "要点")).toBe("突出算理\n要点");
    // The order is the person's words, the model's note, the carried text.
    expect(composeNotes("甲", "乙", "丙")).toBe("甲\n乙\n丙");
    // A long note fills the limit: the model's note and the carried text are left out, not the note.
    const long = "字".repeat(1000);
    expect(composeNotes(long, "突出算理", "要点")).toBe(long);
    const filled = composeNotes("字".repeat(990), "突出算理", "要点".repeat(100));
    expect(filled).toHaveLength(1000);
    expect(filled.startsWith("字".repeat(990) + "\n突出算理")).toBe(true);
    // A smaller limit is kept to.
    expect(composeNotes(person, "突出算理", "要点", 10)).toBe(person.slice(0, 10));
    expect(TOOL_NOTE_MAX).toBeLessThanOrEqual(200);
  });

  it("carries what an earlier draft says in a few lines, without the note about what to check", () => {
    const text = digest(draft);
    expect(text).toContain("title：异分母分数加减法");
    expect(text).toContain("objectives：objective=会通分，competency=运算能力");
    expect(text).toContain("flag：是");
    expect(text).toContain("minutes：40");
    expect(text).not.toContain("checkNote");
    expect(text).not.toContain("empty");
    expect(text).not.toContain("nothing");
    expect(digest("a string")).toBe("");
    expect(digest(undefined)).toBe("");
    const long = digest({ text: "字".repeat(1000) });
    expect(long).toHaveLength(400);
    expect(long.endsWith("…")).toBe(true);

    const carried = carryText([
      { tool: "standard_alignment", data: draft },
      { tool: "key_points", data: {} },
    ]);
    expect(carried).toContain("standard_alignment");
    expect(carried).not.toContain("key_points");
    expect(carryText([])).toBe("");
  });

  it("sums the run up from what happened when the model wrote no summary", () => {
    const label = (tool: string) => `《${tool}》`;
    expect(
      summarizeRun(
        [
          { tool: "standard_alignment", status: "done" },
          { tool: "learning_objectives", status: "done" },
          { tool: "key_points", status: "skipped" },
        ],
        2,
        1,
        label,
      ),
    ).toBe("本次运行完成 2 步：《standard_alignment》、《learning_objectives》。有 1 步没有执行。有 2 处需要您核对。有 1 项操作等待您决定。");
    expect(summarizeRun([{ tool: "key_points", status: "skipped" }], 0, 0, label)).toBe(
      "本次运行没有完成任何一步。有 1 步没有执行。各项检查均通过。",
    );
    expect(summarizeRun([{ tool: "key_points", status: "done" }], 0, 0, label)).toBe(
      "本次运行完成 1 步：《key_points》。各项检查均通过。",
    );
  });
});

describe("the checks on a draft", () => {
  const note = "请核对。以上为 AI 草稿，使用前请核对。";

  it("asks every tool of the hundred for the notice that says it is a draft", () => {
    expect(checkDraft("key_points", { checkNote: note }, undefined)).toEqual([
      { id: "draft_note", ok: true, repairable: false },
    ]);
    expect(checkDraft("key_points", { checkNote: "请核对。" }, undefined)).toEqual([
      { id: "draft_note", ok: false, repairable: false },
    ]);
    expect(checkDraft("key_points", {}, undefined)[0]).toEqual({ id: "draft_note", ok: false, repairable: false });
    // The class update is not one of the hundred and carries no such note.
    expect(checkDraft("class_update", { body: { en: "a", es: "b", zh: "c" } }, undefined)).toEqual([
      { id: "update_languages", ok: true, repairable: false },
    ]);
  });

  it("checks that a lesson's steps add up to the period", () => {
    const checks = checkDraft("lesson_design", { checkNote: note }, { periodMinutes: 40, stepMinutes: 50 });
    expect(checks[1]).toEqual({ id: "lesson_minutes", ok: false, vars: { minutes: 50, period: 40 }, repairable: true });
    expect(repairableFailures(checks).map((check) => check.id)).toEqual(["lesson_minutes"]);
    expect(repairNote(repairableFailures(checks))).toContain("合计为 50 分钟");
    expect(repairNote(repairableFailures(checks))).toContain("等于 40 分钟");
    // No figure to check against: nothing is said about the minutes.
    expect(checkDraft("lesson_design", { checkNote: note }, {})).toHaveLength(1);
    expect(checkDraft("lesson_design", { checkNote: note }, undefined)).toHaveLength(1);
  });

  it("checks the marks of a blueprint and of a paper", () => {
    const rows = (points: number[]) => points.map((value) => ({ knowledge: "k", level: "l", type: "t", points: value, difficulty: "易" }));
    expect(checkDraft("exam_blueprint", { rows: rows([60, 40]), checkNote: note }, undefined)[1]).toEqual({
      id: "blueprint_total",
      ok: true,
      repairable: false,
    });
    const short = checkDraft("exam_blueprint", { rows: rows([60, 30]), checkNote: note }, undefined);
    expect(short[1]).toEqual({ id: "blueprint_total", ok: false, vars: { total: 90 }, repairable: true });
    expect(repairNote(repairableFailures(short))).toContain("合计为 90 分");

    const paper = {
      sections: [
        { section: "一", type: "选择题", count: 10, pointsEach: 4, minutes: 30 },
        { section: "二", type: "解答题", count: 3, pointsEach: 20, minutes: 40 },
      ],
      checkNote: note,
    };
    expect(checkDraft("exam_paper_plan", paper, { examMinutes: 70 }).map((check) => check.ok)).toEqual([true, true, true]);
    const off = checkDraft(
      "exam_paper_plan",
      { ...paper, sections: [{ ...paper.sections[0], minutes: 20 }, paper.sections[1]] },
      { examMinutes: 70 },
    );
    expect(off[1]).toEqual({ id: "paper_minutes", ok: false, vars: { minutes: 60, exam: 70 }, repairable: true });
    expect(off[2]).toEqual({ id: "paper_marks", ok: true, repairable: false });
    const marks = checkDraft(
      "exam_paper_plan",
      { ...paper, sections: [{ ...paper.sections[0], pointsEach: 5 }, paper.sections[1]] },
      { examMinutes: 70 },
    );
    expect(marks[2]).toEqual({ id: "paper_marks", ok: false, vars: { total: 110 }, repairable: true });
    expect(repairNote(repairableFailures(marks))).toContain("合计为 110 分");
  });

  it("checks that a class update is written in all three languages", () => {
    expect(failedChecks(checkDraft("class_update", { body: { en: "a", es: "  ", zh: "c" } }, undefined))).toEqual([
      { id: "update_languages", ok: false, repairable: false },
    ]);
    expect(failedChecks(checkDraft("class_update", {}, undefined))).toHaveLength(1);
  });

  it("says what failed in words for the model", () => {
    expect(checkProblem({ id: "draft_note", ok: false, repairable: false })).toContain("AI 草稿");
    expect(checkProblem({ id: "names_removed", ok: false, repairable: false })).toContain("不要写学生的全名");
    expect(checkProblem({ id: "update_languages", ok: false, repairable: false })).toContain("三种语言");
    expect(checkProblem({ id: "nope", ok: false, repairable: false })).toBe("");
    expect(repairNote([{ id: "draft_note", ok: false, repairable: false }])).toContain("AI 草稿");
    expect(repairNote([{ id: "nope", ok: false, repairable: false }])).toBe("");
  });
});

describe("the words the model is given", () => {
  it("names the agent and the rules in the language of the school's system", () => {
    const prompt = agentSystemPrompt(lesson, "cn-k12");
    expect(prompt).toContain("备课");
    expect(prompt).toContain("课标对齐");
    expect(prompt).toContain("每个工具调用一次");
    expect(prompt).toContain("不要写出学生的全名");
    expect(prompt).toContain("不能发送、保存或发布");
  });

  it("opens the run with the goal, the facts and what the person typed", () => {
    expect(agentBrief({ goal: "异分母分数加减法", facts: "5 年级数学。", notes: "学生通分容易错。" })).toBe(
      "本次任务：异分母分数加减法\n补充说明：学生通分容易错。\n已知情况：5 年级数学。",
    );
    expect(agentBrief({ goal: "", facts: "", notes: "" })).toBe("本次任务：（按工具起草）");
  });

  it("declares each tool with its one-line description and its optional note", () => {
    expect(toolLabel("standard_alignment", "cn-k12")).toBe("课标对齐");
    const required = toolDescription("standard_alignment", true, "cn-k12");
    const optional = toolDescription("standard_alignment", false, "cn-k12");
    expect(required).toContain("（必须调用）");
    expect(optional).toContain("（可选，按需调用）");
    expect(required).toContain("参数 note");
    expect(TOOL_PARAMETERS).toMatchObject({
      type: "object",
      additionalProperties: false,
      properties: { note: { type: "string" } },
    });
    expect(nudgeText(["课标对齐", "学习目标"])).toContain("课标对齐、学习目标");
  });

  it("shows the model the draft and how the checks went", () => {
    const passed = draftResultText("课标对齐", { title: "分数" }, [{ id: "draft_note", ok: true, repairable: false }]);
    expect(passed).toContain("【课标对齐】");
    expect(passed).toContain('{"title":"分数"}');
    expect(passed).toContain("检查通过。");
    const failed = draftResultText("课时教学设计", { title: "分数" }, [
      { id: "lesson_minutes", ok: false, vars: { minutes: 50, period: 40 }, repairable: true },
    ]);
    expect(failed).toContain("检查未通过：");
    expect(failed).toContain("合计为 50 分钟");
    const huge = draftResultText("课标对齐", { text: "字".repeat(10_000) }, []);
    expect(huge.length).toBeLessThan(7000);
    expect(huge).toContain("…");
  });

  it("records Pi's Anthropic provider as the app's Claude provider", () => {
    expect(providerLabel("anthropic")).toBe("claude");
    expect(providerLabel("demo")).toBe("demo");
  });
});

/** Consume a stream into its events. */
async function eventsOf(stream: AsyncIterable<unknown>): Promise<{ type: string; message?: AssistantMessage }[]> {
  const events: { type: string; message?: AssistantMessage }[] = [];
  for await (const event of stream) events.push(event as { type: string; message?: AssistantMessage });
  return events;
}

const userContext = () =>
  normalizeContext({ messages: [{ role: "user", content: [{ type: "text", text: "go" }], timestamp: 1 }] });

describe("the offline core", () => {
  it("is Pi's faux provider: the same agent loop, answering with the scripted reply", async () => {
    const core = offlineCore(() => fauxAssistantMessage([fauxToolCall("standard_alignment", { note: "x" })], { stopReason: "toolUse" }));
    expect(core.provider).toBe("demo");
    expect(core.fallback).toBe(false);
    expect(core.model.id).toBe(OFFLINE_MODEL);
    expect(core.model.provider).toBe("demo");
    const events = await eventsOf(await core.streamFn(core.model, userContext(), {}));
    const last = events[events.length - 1] as { type: string; message: AssistantMessage };
    expect(last.type).toBe("done");
    expect(last.message.stopReason).toBe("toolUse");
    expect(last.message.provider).toBe("demo");
    expect(last.message.model).toBe(OFFLINE_MODEL);
    expect(last.message.content[0]).toMatchObject({ type: "toolCall", name: "standard_alignment", arguments: { note: "x" } });
  });
});

describe("the live core and its fallback", () => {
  const saved: Record<string, string | undefined> = {};
  const setEnv = (key: string, value: string | undefined) => {
    if (!(key in saved)) saved[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };
  afterEach(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    for (const key of Object.keys(saved)) delete saved[key];
  });

  it("uses Anthropic's model when Claude is configured, with the configured base URL and model", () => {
    setEnv("AI_PROVIDER", "auto");
    setEnv("ANTHROPIC_API_KEY", "sk-test-not-a-real-key");
    setEnv("ANTHROPIC_AUTH_TOKEN", undefined);
    setEnv("ANTHROPIC_BASE_URL", undefined);
    setEnv("CLAUDE_MODEL", undefined);
    const core = liveCore();
    expect(core?.provider).toBe("claude");
    expect(core?.model.id).toBe(DEFAULT_AGENT_MODEL);
    expect(core?.model.provider).toBe("anthropic");
    expect(core?.model.api).toBe("anthropic-messages");

    setEnv("ANTHROPIC_BASE_URL", "https://gateway.example/");
    setEnv("CLAUDE_MODEL", "claude-sonnet-5-5");
    const custom = liveCore();
    expect(custom?.model.id).toBe("claude-sonnet-5-5");
    expect(custom?.model.baseUrl).toBe("https://gateway.example/");
    // A model the catalog does not hold is sent under the configured name.
    setEnv("CLAUDE_MODEL", "gateway-model");
    expect(liveCore()?.model.id).toBe("gateway-model");
  });

  it("is offline when no credential is configured, or the app is set to the offline provider", () => {
    setEnv("AI_PROVIDER", "auto");
    setEnv("ANTHROPIC_API_KEY", undefined);
    setEnv("ANTHROPIC_AUTH_TOKEN", undefined);
    expect(liveCore()).toBeNull();
    const offline = getAgentCore(() => fauxAssistantMessage([fauxText("x")]));
    expect(offline.provider).toBe("demo");
    expect(offline.fallback).toBe(false);
    expect(coreIdentity()).toEqual({ provider: "demo", model: OFFLINE_MODEL });

    setEnv("ANTHROPIC_API_KEY", "sk-test-not-a-real-key");
    setEnv("AI_PROVIDER", "demo");
    expect(getAgentCore(() => fauxAssistantMessage([fauxText("x")])).provider).toBe("demo");
    setEnv("AI_PROVIDER", "auto");
    const live = getAgentCore(() => fauxAssistantMessage([fauxText("x")]));
    expect(live.provider).toBe("claude");
    expect(live.fallback).toBe(true);
    expect(coreIdentity()).toEqual({ provider: "claude", model: DEFAULT_AGENT_MODEL });
  });

  it("answers a failed live request with the offline core", async () => {
    const offline = offlineCore(() => fauxAssistantMessage([fauxText("离线的回答")]));
    let failedCalls = 0;
    const primary = () => {
      failedCalls += 1;
      const stream = createAssistantMessageEventStream();
      const failure = fauxAssistantMessage([fauxText("")], { stopReason: "error", errorMessage: "模型拒绝了请求" });
      stream.push({ type: "error", reason: "error", error: failure });
      stream.end(failure);
      return stream;
    };
    const streamFn = withOfflineFallback(primary, offline);
    const events = await eventsOf(await streamFn(offline.model, userContext(), {}));
    const last = events[events.length - 1] as { type: string; message: AssistantMessage };
    expect(failedCalls).toBe(1);
    expect(last.type).toBe("done");
    expect(last.message.content[0]).toMatchObject({ type: "text", text: "离线的回答" });
    expect(last.message.provider).toBe("demo");
  });

  it("also falls back when the live stream throws before it starts", async () => {
    const offline = offlineCore(() => fauxAssistantMessage([fauxText("仍然回答")]));
    const streamFn = withOfflineFallback(() => {
      throw new Error("没有凭据");
    }, offline);
    const events = await eventsOf(await streamFn(offline.model, userContext(), {}));
    const last = events[events.length - 1] as { type: string; message: AssistantMessage };
    expect(last.message.content[0]).toMatchObject({ type: "text", text: "仍然回答" });
  });

  it("answers a stalled live stream with the offline core when the deadline passes", async () => {
    const offline = offlineCore(() => fauxAssistantMessage([fauxText("超时后的回答")]));
    let signalled: AbortSignal | undefined;
    const stalled: StreamFn = (_model, _context, options) => {
      signalled = options?.signal;
      const stream = createAssistantMessageEventStream();
      stream.push({ type: "start", partial: fauxAssistantMessage([]) });
      // The live request sent headers and then stalled without another event.
      return stream;
    };
    const streamFn = withOfflineFallback(stalled, offline, 25);
    const events = await eventsOf(await streamFn(offline.model, userContext(), {}));
    const last = events[events.length - 1] as { type: string; message: AssistantMessage };
    expect(last.type).toBe("done");
    expect(last.message.content[0]).toMatchObject({ type: "text", text: "超时后的回答" });
    expect(signalled?.aborted).toBe(true);
  });

  it("replays a successful live answer unchanged and does not call the offline core", async () => {
    let offlineCalled = false;
    const offline = offlineCore(() => {
      offlineCalled = true;
      return fauxAssistantMessage([fauxText("不应使用")]);
    });
    const primary = offlineCore(() => fauxAssistantMessage([fauxText("来自主模型")]));
    const streamFn = withOfflineFallback(primary.streamFn, offline);
    const events = await eventsOf(await streamFn(primary.model, userContext(), {}));
    const last = events[events.length - 1] as { type: string; message: AssistantMessage };
    expect(last.type).toBe("done");
    expect(last.message.content[0]).toMatchObject({ type: "text", text: "来自主模型" });
    expect(offlineCalled).toBe(false);
    expect(events[0].type).toBe("start");
  });
});
