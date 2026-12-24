import { Agent, type AgentMessage } from "@earendil-works/pi-agent-core";
import {
  fauxAssistantMessage,
  fauxText,
  fauxToolCall,
  type AssistantMessage,
  type FauxResponseFactory,
  type Message,
} from "@earendil-works/pi-ai";
import { checkDraft, failedChecks, repairableFailures, repairNote, type AgentCheck } from "@/lib/ai/agents/checks";
import {
  agentBrief,
  agentSystemPrompt,
  coreIdentity,
  draftResultText,
  getAgentCore,
  nudgeText,
  piTool,
  providerLabel,
  toolLabel,
  toolResult,
} from "@/lib/ai/agents/core";
import { carryText, composeNotes, NOTES_LIMIT, summarizeRun, TOOL_NOTE_MAX } from "@/lib/ai/agents/notes";
import {
  agentSpec,
  agentsFor,
  MAX_OPEN_RUNS,
  MAX_REPAIRS_PER_RUN,
  MAX_REPAIRS_PER_TOOL,
  MAX_RUN_MINUTES,
  MAX_TOOL_STEPS,
  toolStep,
  type ActionKind,
  type AgentSpec,
} from "@/lib/ai/agents/registry";
import type { FeatureToolName } from "@/lib/ai/features";
import { getAiProvider } from "@/lib/ai/providers";
import { getDb, nowIso, withTransaction } from "@/lib/db/connection";
import { firstNameOf } from "@/lib/domain/names";
import type { Locale, User } from "@/lib/types";
import { logAiAction } from "../../audit";
import { createForm } from "../../forms";
import { saveIntervention } from "../../leader";
import { getSchool } from "../../school";
import { AiFeatureError } from "../core";
import { modelTextScrubber } from "../names";
import { sendClassUpdate } from "../teacher-classroom";
import { ownAssignment, ownChild, ownClass, ownStudent } from "../tools/shared";
import { ADAPTERS, type AgentAdapter, type AgentContext, type AgentInput } from "./adapters";
import * as store from "./store";

/**
 * AI agents on the Pi agent core.
 *
 * A person gives a goal. The model that runs the agent (Pi's agent loop,
 * `@earendil-works/pi-agent-core`) sees the school's drafting tools declared
 * with JSON Schema and calls the ones it chooses through native tool calling;
 * Pi executes them, returns their results to the model and keeps the
 * transcript. The model is a Pi model: Anthropic's when a Claude credential
 * is configured, and Pi's offline faux provider otherwise (or when the
 * configured model fails).
 *
 * What an agent may do is bounded on every side:
 *
 * - It calls only the tools its definition lists, each through the tool's own
 *   service, so who may ask and what is sent are the rules that already hold
 *   for the tool. A run re-checks the person's role and relationship at every
 *   step, not only when it starts.
 * - It reads nothing a tool would not be given, and stores the transcript,
 *   the drafts and any proposal with student names reduced to a first name.
 * - It changes nothing. When it has finished it may propose an action, which
 *   happens only if the person who started the run approves it.
 * - It takes at most `MAX_TOOL_STEPS` tool calls, corrects a draft at most
 *   `MAX_REPAIRS_PER_TOOL` times, and each request advances it by one model
 *   turn, so no request waits on more than one model call.
 */

export interface AgentStepView {
  id: string;
  position: number;
  kind: "tool" | "repair";
  tool: string;
  status: store.StepStatus;
  provider: string;
  model: string | null;
  fallback: boolean;
  notes: string;
  data: unknown;
  figures: Record<string, unknown>;
  checks: AgentCheck[];
  message: string;
  startedAt: string;
  endedAt: string;
}

export interface AgentActionView {
  id: string;
  kind: ActionKind;
  status: store.ActionStatus;
  payload: Record<string, unknown>;
  result: Record<string, unknown> | null;
  decidedAt: string | null;
}

export interface AgentRunView {
  id: string;
  agent: string;
  goal: string;
  notes: string;
  status: store.RunStatus;
  provider: string;
  model: string | null;
  summary: string;
  error: string | null;
  /** The tools the run may call, by rule, and whether each has been called. */
  plan: { tool: string; status: string }[];
  /** The checks that failed on the draft of each tool that stands: a corrected draft replaces the one it corrected. */
  issues: { stepId: string; tool: string; check: AgentCheck }[];
  steps: AgentStepView[];
  actions: AgentActionView[];
  createdAt: string;
  updatedAt: string;
}

export interface StartInput {
  agent: unknown;
  classId?: unknown;
  assignmentId?: unknown;
  studentId?: unknown;
  topic?: unknown;
  notes?: unknown;
  scenario?: unknown;
}

const invalid = (message: string): AiFeatureError => new AiFeatureError("invalid", message);

/** Runs that are taking a step or having an action decided right now. One process holds the database. */
const busy = new Set<string>();

/** How many times one advance may remind the model of a tool it must still call. */
const MAX_NUDGES = 1;

/* ------------------------------------------------------------------- views */

/** The draft of each tool that stands: the last one that was done, so a correction replaces what it corrected. */
function standingSteps(steps: store.AgentStepRow[]): store.AgentStepRow[] {
  const latest = new Map<string, store.AgentStepRow>();
  for (const step of steps) if (step.status === "done") latest.set(step.tool, step);
  return [...latest.values()];
}

function viewOf(run: store.AgentRunRow): AgentRunView {
  const steps = store.loadSteps(run.id);
  const actions = store.loadActions(run.id);
  return {
    id: run.id,
    agent: run.agent,
    goal: run.goal,
    notes: run.notes,
    status: run.status,
    provider: run.provider,
    model: run.model,
    summary: run.summary,
    error: run.error,
    plan: run.tools.map((tool) => {
      const mine = steps.filter((step) => step.tool === tool);
      const latest = mine[mine.length - 1];
      // A draft that stands is done, even if a correction of it failed afterwards.
      const standing = mine.some((step) => step.status === "done");
      return { tool, status: standing ? "done" : !latest ? "pending" : latest.status };
    }),
    issues: standingSteps(steps).flatMap((step) =>
      step.checks.filter((check) => !check.ok).map((check) => ({ stepId: step.id, tool: step.tool, check })),
    ),
    steps: steps.map((step) => ({
      id: step.id,
      position: step.position,
      kind: step.kind,
      tool: step.tool,
      status: step.status,
      provider: step.provider,
      model: step.model,
      fallback: step.fallback,
      notes: step.notes,
      data: step.data,
      figures: step.figures,
      checks: step.checks,
      message: step.message,
      startedAt: step.startedAt,
      endedAt: step.endedAt,
    })),
    actions: actions.map((action) => ({
      id: action.id,
      kind: action.kind,
      status: action.status,
      payload: action.payload,
      result: action.result,
      decidedAt: action.decidedAt,
    })),
    createdAt: run.createdAt,
    updatedAt: run.updatedAt,
  };
}

/** Why a run that was left unfinished is stopped. */
const STALE_MESSAGE = `这个运行超过 ${MAX_RUN_MINUTES} 分钟，已停止。`;

/**
 * Stop the signed-in person's runs that were left taking turns for longer
 * than a run may take. A run that is taking a turn right now is left alone.
 * Called whenever their runs are read or a new one starts.
 */
function closeStaleRuns(user: User): void {
  const cutoff = new Date(Date.now() - MAX_RUN_MINUTES * 60_000).toISOString();
  store.expireStaleRuns(user.id, cutoff, STALE_MESSAGE, [...busy]);
}

/** A run of the signed-in person, or a 404 that says nothing about anyone else's runs. */
function ownRun(user: User, runId: unknown): store.AgentRunRow {
  const run = typeof runId === "string" ? store.loadRun(runId) : null;
  if (!run || run.actorId !== user.id) throw new AiFeatureError("not_found", "没有这个运行。");
  return run;
}

/** Whether a run still taking turns was left for longer than a run may take. */
function isStale(run: store.AgentRunRow): boolean {
  return run.status === "running" && run.createdAt < new Date(Date.now() - MAX_RUN_MINUTES * 60_000).toISOString();
}

/** A run left taking turns for too long is closed, unless a turn is being taken right now. */
function closeIfStale(run: store.AgentRunRow): store.AgentRunRow {
  if (isStale(run) && !busy.has(run.id)) {
    store.updateRun(run.id, { status: "failed", error: STALE_MESSAGE });
    return store.loadRun(run.id) as store.AgentRunRow;
  }
  return run;
}

/* ------------------------------------------------------------------- input */

/** The ids of the class, assignment or student the run works on. */
function targetOf(spec: AgentSpec, input: StartInput): store.AgentTarget {
  const id = (value: unknown): string => (typeof value === "string" ? value.trim().slice(0, 60) : "");
  const target: store.AgentTarget = {};
  if (spec.scope === "class" || spec.scope === "student") {
    target.classId = id(input.classId);
    if (!target.classId) throw invalid("请选择班级。");
  }
  if (spec.scope === "assignment") {
    target.assignmentId = id(input.assignmentId);
    if (!target.assignmentId) throw invalid("请选择作业。");
  }
  if (spec.scope === "student" || spec.scope === "child") {
    target.studentId = id(input.studentId);
    if (!target.studentId) throw invalid(spec.scope === "child" ? "请选择孩子。" : "请选择学生。");
  }
  return target;
}

/**
 * What the person typed: trimmed, capped, and with personal details taken
 * out. The name of the student the run is about is reduced to a first name,
 * like every other name in the school.
 */
function typedInput(user: User, spec: AgentSpec, target: store.AgentTarget, input: StartInput): AgentInput {
  const scrub = modelTextScrubber(user.schoolId, target.studentId ?? null);
  const clean = (value: unknown, max: number): string => scrub(typeof value === "string" ? value.trim().slice(0, max) : "");
  const typed: AgentInput = { topic: "", notes: "", scenario: "" };
  for (const field of spec.inputs) {
    const value = clean(input[field.name], field.maxLength);
    const least = field.name === "notes" ? 4 : 2;
    if (field.required && value.length < least) {
      const label = field.name === "notes" ? "情况说明" : field.name === "scenario" ? "情境" : "主题";
      throw invalid(`请填写${label}（至少 ${least} 个字）。`);
    }
    typed[field.name] = value;
  }
  return typed;
}

/* -------------------------------------------------------------------- start */

/**
 * Start a run: check who may, read what the person typed, decide by rule
 * which tools fit, and keep the first message of the transcript. No model is
 * called yet; each later request advances the agent by one model turn.
 */
export async function startRun(user: User, input: StartInput): Promise<AgentRunView> {
  const spec = agentSpec(input.agent);
  if (!spec) throw new AiFeatureError("not_found", "没有这个智能体。");
  if (spec.role !== user.role) throw new AiFeatureError("forbidden", "这个智能体不适用于你的角色。");
  const school = getSchool(user.schoolId);
  if (!school.policy.aiEnabled) throw new AiFeatureError("ai_disabled", "学校已关闭 AI 功能，智能体暂不可用。");
  closeStaleRuns(user);
  if (store.countOpenRuns(user.id) >= MAX_OPEN_RUNS) {
    throw new AiFeatureError("agent_busy", `你还有 ${MAX_OPEN_RUNS} 个未完成的运行，请先完成或丢弃。`);
  }

  const target = targetOf(spec, input);
  const typed = typedInput(user, spec, target, input);
  target.topic = typed.topic;
  target.scenario = typed.scenario;
  const ctx: AgentContext = { user, target, input: typed, outputs: new Map(), figures: new Map() };
  const adapter = ADAPTERS[spec.id];

  // Which tools fit is decided by rule. A run that cannot start, because the class is not
  // the person's own or nobody has turned the work in, throws here and leaves no run behind.
  const allowed = adapter.allowed(ctx);
  if (allowed.length === 0) throw invalid("这次运行没有可以执行的步骤。");
  const facts = adapter.facts(ctx);
  const goal = typed.topic || typed.scenario || typed.notes.slice(0, 80);
  const scrub = modelTextScrubber(user.schoolId, target.studentId ?? null);
  const brief = scrub(agentBrief({ goal, facts, notes: typed.notes }));
  const transcript: Message[] = [{ role: "user", content: [{ type: "text", text: brief }], timestamp: Date.now() }];
  const identity = coreIdentity();

  const run = store.insertRun({
    schoolId: user.schoolId,
    agent: spec.id,
    actorId: user.id,
    actorRole: user.role,
    goal,
    notes: typed.notes,
    target,
    provider: identity.provider,
    model: identity.model,
    tools: [...allowed],
    transcript,
  });
  logAiAction({
    schoolId: user.schoolId,
    actorId: user.id,
    actorRole: user.role,
    feature: "agent_start",
    provider: "none",
    status: "ok",
    summary: `${spec.id}: ${allowed.length} tools`,
  });
  return viewOf(run);
}

/* ------------------------------------------------------------------ advance */

/** The latest draft of each tool, for a step that builds on what came before. */
function buildContext(user: User, run: store.AgentRunRow, steps: store.AgentStepRow[]): AgentContext {
  const outputs = new Map<string, unknown>();
  const figures = new Map<string, Record<string, unknown>>();
  for (const step of steps) {
    if (step.status !== "done") continue;
    outputs.set(step.tool, step.data);
    figures.set(step.tool, step.figures);
  }
  return {
    user,
    target: run.target,
    input: { topic: run.target.topic ?? "", notes: run.notes, scenario: run.target.scenario ?? "" },
    outputs,
    figures,
  };
}

/**
 * The relationship a run works through, read again: the class, assignment or
 * student the run is about must still be the person's own, and a parent's
 * child still theirs. Throws not_found otherwise.
 */
function assertRelationship(user: User, spec: AgentSpec, target: store.AgentTarget): void {
  switch (spec.scope) {
    case "class":
      ownClass(user, target.classId ?? "");
      break;
    case "assignment":
      ownAssignment(user, target.assignmentId ?? "");
      break;
    case "student":
      ownStudent(user, target.classId ?? "", target.studentId ?? "");
      break;
    case "child":
      ownChild(user, target.studentId ?? "");
      break;
    case "school":
      break;
  }
}

/**
 * A scrubber for a draft: a student's full name is reduced to that student's
 * first name when the run is about that student, and to "[name]" otherwise.
 * Only the whole name is matched. A part of a name on its own is left alone,
 * because a surname may also be a staff member's surname: a notice that names
 * the school's own contact must keep it.
 */
function studentScrubber(schoolId: string, keepFirstOf: string | null): (text: string) => string {
  const rows = getDb()
    .prepare("SELECT id, name FROM users WHERE school_id = ? AND role = 'student'")
    .all(schoolId) as unknown as { id: string; name: string }[];
  const replacements = new Map<string, string>();
  for (const row of rows) {
    const full = row.name.trim().replace(/\s+/g, " ");
    if (!full) continue;
    // A name whose "first name" is the whole name (one token, or a separator that is not a space)
    // is still a full name: only a part of a name may be kept.
    const first = firstNameOf(full);
    const replacement = row.id === keepFirstOf && first.length < full.length ? first : "[name]";
    if (replacement === full) continue;
    replacements.set(full.toLowerCase(), replacement);
    // A Chinese name written with a space is also written without one.
    const compact = full.replace(/\s+/g, "");
    if (compact !== full) replacements.set(compact.toLowerCase(), replacement);
  }
  if (replacements.size === 0) return (text) => text;
  const alternatives = [...replacements.keys()]
    .sort((a, b) => b.length - a.length)
    .map((key) => {
      const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      // Scripts written without spaces between words have no word boundary around a name.
      return /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(key)
        ? escaped
        : `(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`;
    });
  const pattern = new RegExp(`(?:${alternatives.join("|")})`, "giu");
  return (text) => text.replace(pattern, (match) => replacements.get(match.toLowerCase()) ?? "[name]");
}

/** Apply a scrubber to every string of a draft. Reports whether anything changed. */
function scrubbed(value: unknown, scrub: (text: string) => string): { data: unknown; changed: boolean } {
  let changed = false;
  const walk = (entry: unknown): unknown => {
    if (typeof entry === "string") {
      const next = scrub(entry);
      if (next !== entry) changed = true;
      return next;
    }
    if (Array.isArray(entry)) return entry.map(walk);
    if (typeof entry === "object" && entry !== null) {
      return Object.fromEntries(Object.entries(entry).map(([key, inner]) => [key, walk(inner)]));
    }
    return entry;
  };
  return { data: walk(value), changed };
}

function scrubStrings(value: unknown, scrub: (text: string) => string): unknown {
  if (typeof value === "string") return scrub(value);
  if (Array.isArray(value)) return value.map((entry) => scrubStrings(entry, scrub));
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, scrubStrings(inner, scrub)]));
  }
  return value;
}

/**
 * The transcript as it is kept: contact details and every name in the school
 * are taken out of what a person wrote and of the assistant's text, tool
 * arguments and error message, with the target student's first name allowed
 * to stay. A tool result is the draft the tool wrote, already reduced of
 * student full names. Thinking blocks keep their content and signature, which
 * the provider binds; they were written from scrubbed input and name no
 * student.
 */
function scrubTranscript(messages: readonly Message[], scrub: (text: string) => string): Message[] {
  return messages.map((message): Message => {
    if (message.role === "assistant") {
      const content = message.content.map((block) => {
        if (block.type === "text") return { ...block, text: scrub(block.text) };
        if (block.type === "toolCall") return { ...block, arguments: scrubStrings(block.arguments, scrub) as typeof block.arguments };
        return block;
      });
      return { ...message, content };
    }
    if (message.role === "user") {
      const content =
        typeof message.content === "string"
          ? scrub(message.content)
          : message.content.map((block) => (block.type === "text" ? { ...block, text: scrub(block.text) } : block));
      return { ...message, content };
    }
    if (message.role === "toolResult") {
      const content = message.content.map((block) => (block.type === "text" ? { ...block, text: scrub(block.text) } : block));
      return { ...message, content };
    }
    return message;
  });
}

/** The text of an assistant message. */
function assistantText(message: AssistantMessage): string {
  return message.content
    .filter((block): block is Extract<AssistantMessage["content"][number], { type: "text" }> => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();
}

/**
 * What the offline model answers in a run: the next tool in the agent's
 * order that fits the run, a tool again when its draft failed a check that
 * can be put right, or the deterministic summary when there is nothing left.
 */
function offlineReplyFor(run: store.AgentRunRow, adapter: AgentAdapter, ctx: AgentContext, systemId: string): FauxResponseFactory {
  const label = (tool: string): string => toolLabel(tool, systemId);
  const summary = (): AssistantMessage => {
    const steps = store.loadSteps(run.id);
    const latest = standingSteps(steps);
    const issues = latest.reduce((sum, step) => sum + failedChecks(step.checks).length, 0);
    const proposals = adapter.propose(ctx).length;
    const text = summarizeRun(
      steps
        .filter((step) => step.kind === "tool")
        .map((step) => ({ tool: step.tool, status: step.status === "done" || step.status === "superseded" ? "done" : "skipped" })),
      issues,
      proposals,
      label,
    );
    return fauxAssistantMessage([fauxText(text)]);
  };

  return () => {
    const steps = store.loadSteps(run.id);
    const taken = steps.filter((step) => step.kind === "tool" || step.kind === "repair");
    if (taken.length >= MAX_TOOL_STEPS) return summary();
    const repairs = taken.filter((step) => step.kind === "repair").length;
    for (const tool of run.tools) {
      const mine = taken.filter((step) => step.tool === tool);
      if (mine.length === 0) return fauxAssistantMessage([fauxToolCall(tool, {})], { stopReason: "toolUse" });
      const first = mine[0];
      const failures = first.status === "done" ? repairableFailures(first.checks) : [];
      if (failures.length > 0 && mine.length <= MAX_REPAIRS_PER_TOOL && repairs < MAX_REPAIRS_PER_RUN) {
        return fauxAssistantMessage([fauxToolCall(tool, {})], { stopReason: "toolUse" });
      }
    }
    return summary();
  };
}

/**
 * The run's end: the summary, the proposals, the audit row. With `transcript`
 * the transcript is written in the same transaction, so a run is never left
 * running with its final answer stored and no finish.
 */
function finishRun(
  run: store.AgentRunRow,
  spec: AgentSpec,
  adapter: AgentAdapter,
  ctx: AgentContext,
  assistant: AssistantMessage,
  systemId: string,
  transcript?: Message[],
): AgentRunView {
  const steps = store.loadSteps(run.id);
  const latest = standingSteps(steps);
  const issues = latest.reduce((sum, step) => sum + failedChecks(step.checks).length, 0);
  const proposals = adapter.propose(ctx);
  const scrub = modelTextScrubber(run.schoolId, run.target.studentId ?? null);

  // The summary is the model's only when it closed the conversation normally; a response cut off
  // at the output limit or a turn that ended on tool calls gets the run's own summary.
  const completed = assistant.stopReason === "stop" && !assistant.content.some((block) => block.type === "toolCall");
  let summary = completed ? scrub(assistantText(assistant)).slice(0, 600) : "";
  if (!summary) {
    summary = summarizeRun(
      steps
        .filter((step) => step.kind === "tool")
        .map((step) => ({ tool: step.tool, status: step.status === "done" || step.status === "superseded" ? "done" : "skipped" })),
      issues,
      proposals.length,
      (tool) => toolLabel(tool, systemId),
    );
    if (assistant.stopReason === "length") summary += " 模型输出达到长度上限，这份小结按运行记录生成。";
  }
  const required = run.tools.filter((tool) => toolStep(spec, tool)?.required);
  const called = new Set(steps.filter((step) => step.kind === "tool" || step.kind === "repair").map((step) => step.tool));
  const missing = required.filter((tool) => !called.has(tool));
  if (missing.length > 0) {
    summary = `${summary}${summary ? " " : ""}有必须调用的工具没有调用：${missing.map((tool) => toolLabel(tool, systemId)).join("、")}。`;
  }

  // The transcript, the proposals and the end of the run are one fact: a run is never left
  // running with a proposal beside it, to be finished a second time.
  withTransaction(() => {
    for (const proposal of proposals) store.insertAction(run.id, proposal.kind, proposal.payload);
    store.updateRun(run.id, {
      status: proposals.length > 0 ? "needs_approval" : "done",
      summary,
      ...(transcript ? { transcript } : {}),
    });
  });
  const stored = store.loadRun(run.id) as store.AgentRunRow;
  // A configured model was tried and the offline model answered at least one turn in its place.
  const fellBack =
    getAiProvider().name === "claude" &&
    stored.transcript.some((message) => message.role === "assistant" && providerLabel(message.provider) !== "claude");
  logAiAction({
    schoolId: run.schoolId,
    actorId: run.actorId,
    actorRole: run.actorRole,
    feature: "agent_finish",
    provider: providerLabel(assistant.provider),
    model: assistant.model,
    status: fellBack ? "fallback" : "ok",
    summary: `${run.agent}: ${steps.length} steps`,
  });
  return viewOf(stored);
}

/**
 * Advance a run by one model turn: the Pi agent loop is given the tools the
 * run may call, the model answers (a tool call or the final summary), Pi
 * executes the calls and the loop stops after that turn. The transcript is
 * kept so the next request continues where this one stopped. A model that
 * stops before calling a tool the run must call is reminded once, which makes
 * a second model call in the same request.
 */
export async function advanceRun(user: User, runId: unknown): Promise<AgentRunView> {
  const run = ownRun(user, runId);
  if (run.status !== "running") return viewOf(run);

  const spec = agentSpec(run.agent) as AgentSpec;
  // The person's role, the school's settings and the relationship to what the run works on are
  // read again at every turn.
  const stop = (error: string): AgentRunView => {
    store.updateRun(run.id, { status: "failed", error });
    return viewOf(store.loadRun(run.id) as store.AgentRunRow);
  };
  if (busy.has(run.id)) throw new AiFeatureError("agent_busy", "这个运行正在执行一步，请稍候。");
  if (isStale(run)) return stop(STALE_MESSAGE);
  if (spec.role !== user.role) return stop("你的角色已变更，这个运行无法继续。");
  if (!getSchool(user.schoolId).policy.aiEnabled) return stop("学校已关闭 AI 功能，这个运行无法继续。");
  try {
    assertRelationship(user, spec, run.target);
  } catch (error) {
    if (error instanceof AiFeatureError) return stop(error.message);
    throw error;
  }

  busy.add(run.id);
  try {
    const adapter = ADAPTERS[spec.id];
    const systemId = getSchool(run.schoolId).policy.system;
    const steps = store.loadSteps(run.id);
    const ctx = buildContext(user, run, steps);
    // A run whose final answer was stored but whose finish did not happen is finished now.
    const tail = run.transcript[run.transcript.length - 1];
    if (tail && tail.role === "assistant") {
      return finishRun(run, spec, adapter, ctx, tail as AssistantMessage, systemId);
    }
    const required = run.tools.filter((tool) => toolStep(spec, tool)?.required);
    const scrubStudent = studentScrubber(run.schoolId, run.target.studentId ?? null);
    const scrubModelText = modelTextScrubber(run.schoolId, run.target.studentId ?? null);
    const stepSpecs = new Map(run.tools.map((tool) => [tool, toolStep(spec, tool)]));

    // What a person typed, the model's note for a tool call and what earlier drafts say, in
    // the language of the school's system. Shown with each step.
    let fatal: string | null = null;
    let pendingNudge: string[] | null = null;
    let nudges = 0;
    // Tool calls refused before they ran, this request. They count toward the run's tool budget.
    let blockedThisTurn = 0;

    const core = getAgentCore(offlineReplyFor(run, adapter, ctx, systemId));

    const tools = run.tools.map((tool) =>
      piTool({
        name: tool as FeatureToolName,
        required: required.includes(tool),
        systemId,
        execute: async (_toolCallId, params) => {
          if (fatal) return toolResult(fatal, { tool, fatal: true }, true);
          const prior = store.loadSteps(run.id);
          const mine = prior.filter((step) => step.tool === tool);
          const last = mine[mine.length - 1];
          const failures = last && last.status === "done" ? repairableFailures(last.checks) : [];
          const repair = failures.length > 0;

          // The model's own words are kept and passed on to the tool, so they go through the
          // same scrubbing as what a person types.
          const rawNote = typeof params?.note === "string" ? params.note : "";
          const modelNote = scrubModelText(rawNote).slice(0, TOOL_NOTE_MAX);
          // The offline provider composes a draft from the facts and does not read notes, so
          // what an earlier step wrote is passed on only to a configured model.
          const carried = stepSpecs.get(tool)?.carry ?? [];
          const carry =
            getAiProvider().name === "demo"
              ? ""
              : carryText(
                  carried
                    .map((earlier) => ({ tool: earlier, data: ctx.outputs.get(earlier) }))
                    .filter((part) => part.data !== undefined),
                );
          // A correction is told what failed, and that note is kept whole: the rest is composed around it.
          const correction = repair ? `【需要修正】${repairNote(failures)}` : "";
          const notes =
            composeNotes(run.notes, modelNote, carry, NOTES_LIMIT - correction.length - (correction ? 1 : 0)) +
            (correction ? `\n${correction}` : "");

          const base = {
            runId: run.id,
            position: prior.length + 1,
            kind: repair ? ("repair" as const) : ("tool" as const),
            tool,
            notes,
            startedAt: nowIso(),
          };
          try {
            const result = await adapter.runTool(tool, ctx, notes);
            const clean = scrubbed(result.data, scrubStudent);
            const checks = checkDraft(tool as FeatureToolName, clean.data, result.figures);
            if (clean.changed) checks.push({ id: "names_removed", ok: false, repairable: false });
            const saved = store.insertStep({
              ...base,
              status: "done",
              provider: result.provider,
              model: result.model,
              fallback: result.fallback,
              data: clean.data,
              figures: result.figures ?? {},
              checks,
              message: "",
              endedAt: nowIso(),
            });
            if (repair) {
              const first = prior.find((step) => step.tool === tool && step.kind === "tool");
              if (first) store.setStepStatus(first.id, "superseded");
            }
            ctx.outputs.set(tool, clean.data);
            ctx.figures.set(tool, result.figures ?? {});
            return toolResult(draftResultText(toolLabel(tool, systemId), clean.data, checks), { tool, stepId: saved.id });
          } catch (error) {
            // A tool that says its input is wrong for it is recorded and passed over; anything
            // else stops the run, so that a person looks at what happened.
            const domain = error instanceof AiFeatureError;
            if (!domain) console.error("[agents] a step failed", error);
            const message = domain ? error.message : "这一步没有完成。";
            const skipped = domain && error.code === "invalid";
            store.insertStep({
              ...base,
              status: skipped ? "skipped" : "failed",
              provider: "",
              model: null,
              fallback: false,
              data: null,
              figures: {},
              checks: [],
              message,
              endedAt: nowIso(),
            });
            if (skipped) return toolResult(`这个工具这次没有执行：${message}`, { tool, skipped: true });
            fatal = message;
            // Pi records the thrown error as the tool result and the loop is stopped below.
            throw new Error(message);
          }
        },
      }),
    );

    const agent = new Agent({
      initialState: {
        systemPrompt: agentSystemPrompt(spec, systemId),
        model: core.model,
        // The school's drafts and the agent's notes are in the language of its system; the
        // model's effort is low for choosing tools. The offline model takes no reasoning option.
        thinkingLevel: core.model.reasoning ? "low" : "off",
        tools,
        messages: run.transcript as AgentMessage[],
      },
      streamFn: core.streamFn,
      // One call at a time: a tool changes what the next one is given.
      toolExecution: "sequential",
      // Requests are made on the school's behalf; no attribution headers are added.
      identity: { attribution: null },
      beforeToolCall: async (context) => {
        if (fatal) return { block: true, reason: fatal, terminate: true };
        const name = context.toolCall.name;
        if (!run.tools.includes(name)) {
          blockedThisTurn += 1;
          return { block: true, reason: "这个工具不在本次运行的范围内。" };
        }
        const prior = store.loadSteps(run.id);
        const taken = prior.filter((step) => step.kind === "tool" || step.kind === "repair");
        // Every call the model makes is charged to the run's budget, whether or not it runs.
        if (taken.length + run.blocked + blockedThisTurn >= MAX_TOOL_STEPS) {
          blockedThisTurn += 1;
          return { block: true, reason: "本次运行的工具调用次数已达上限。", terminate: true };
        }
        const mine = taken.filter((step) => step.tool === name);
        if (mine.length === 0) return undefined;
        const last = mine[mine.length - 1];
        const repairs = taken.filter((step) => step.kind === "repair").length;
        const failures = last.status === "done" ? repairableFailures(last.checks) : [];
        if (failures.length > 0 && mine.length <= MAX_REPAIRS_PER_TOOL && repairs < MAX_REPAIRS_PER_RUN) return undefined;
        blockedThisTurn += 1;
        return { block: true, reason: "这个工具已经调用过了。每个工具调用一次；检查未通过时可以再调用一次来修正。" };
      },
      missingToolError: () => "这个工具不在本次运行的范围内。",
      finishTurn: (turn) => {
        if (fatal) return { action: "end" };
        const message = turn.message;
        if (message.stopReason === "error" || message.stopReason === "aborted") return undefined;
        const hasTools = message.content.some((block) => block.type === "toolCall");
        // This request has taken its model turn: the next request continues the transcript.
        if (hasTools) return { action: "end" };
        // The model stopped with text. A tool the run must call and that it has not called is
        // reminded of once; after that the run ends with the gap noted in the summary.
        const called = new Set(
          store
            .loadSteps(run.id)
            .filter((step) => step.kind === "tool" || step.kind === "repair")
            .map((step) => step.tool),
        );
        const missing = required.filter((tool) => !called.has(tool));
        if (missing.length > 0 && nudges < MAX_NUDGES) {
          nudges += 1;
          pendingNudge = missing.map((tool) => toolLabel(tool, systemId));
          return { action: "continue" };
        }
        return undefined;
      },
      prepareNextTurnWithContext: () => {
        if (!pendingNudge) return undefined;
        const text = nudgeText(pendingNudge);
        pendingNudge = null;
        return { messages: [{ role: "user", content: [{ type: "text", text }], timestamp: Date.now() }] };
      },
    });

    // Pi continues from the transcript: the first message of a new run is the person's goal,
    // and every later advance starts from the tool results of the turn before.
    await agent.continue();
    const transcript = scrubTranscript(agent.state.messages as Message[], scrubModelText);
    // The turn's answer is the last assistant message: after a turn that called tools the
    // transcript ends with their results instead.
    const assistant =
      ([...transcript].reverse().find((message) => message.role === "assistant") as AssistantMessage | undefined) ?? null;
    const provider = assistant ? providerLabel(assistant.provider) : run.provider;
    const model = assistant ? assistant.model : run.model;

    // Every tool call the model made is charged to the run's budget: a call that was refused,
    // unoffered or had invalid arguments did not run, and still spent the call.
    const afterSteps = store.loadSteps(run.id);
    const calls = assistant ? assistant.content.filter((block) => block.type === "toolCall").length : 0;
    const executedNow = Math.max(0, afterSteps.length - steps.length);
    const blockedNow = calls > 0 ? Math.max(0, calls - executedNow) : 0;
    if (blockedNow > 0) store.addBlockedCalls(run.id, blockedNow);
    const used = afterSteps.length + run.blocked + blockedNow;

    if (fatal) {
      store.updateRun(run.id, { transcript, provider, model });
      return stop(fatal);
    }
    if (!assistant) {
      store.updateRun(run.id, { transcript, provider, model });
      return stop("没有收到模型的回复。");
    }
    if (assistant.stopReason === "error" || assistant.stopReason === "aborted") {
      store.updateRun(run.id, { transcript, provider, model });
      return stop(scrubModelText(assistant.errorMessage ?? "模型没有回答。").slice(0, 300));
    }
    const turnTookTools = calls > 0 && assistant.stopReason !== "length";
    if (turnTookTools && used < MAX_TOOL_STEPS) {
      store.updateRun(run.id, { transcript, provider, model });
      return viewOf(store.loadRun(run.id) as store.AgentRunRow);
    }
    return finishRun(run, spec, adapter, ctx, assistant, systemId, transcript);
  } finally {
    busy.delete(run.id);
  }
}

/* ------------------------------------------------------------------ actions */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringOf(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/**
 * What a person may change about a proposal before approving it: the fields
 * the proposal has, and nothing else. A nested object, such as the three
 * languages of an update, is merged field by field.
 */
function mergePayload(original: Record<string, unknown>, edited: unknown): Record<string, unknown> {
  if (!isRecord(edited)) return original;
  const merged: Record<string, unknown> = { ...original };
  for (const key of Object.keys(original)) {
    // What a proposal is about is not for the page to change: the class and the student come
    // from the run.
    if (key === "classId" || key === "studentId") continue;
    if (!Object.hasOwn(edited, key)) continue;
    const before = original[key];
    const after = edited[key];
    merged[key] = isRecord(before) && isRecord(after) ? { ...before, ...after } : after;
  }
  return merged;
}

/** The plan a proposal would replace, as the proposal was made: for the person to read, not to change. */
function replacesOf(value: unknown): { tier: number; goal: string; strategy: string } | null {
  if (!isRecord(value)) return null;
  const tier = value.tier;
  if (typeof tier !== "number" || !Number.isInteger(tier) || tier < 1 || tier > 3) return null;
  const goal = stringOf(value.goal, 300);
  const strategy = stringOf(value.strategy, 1000);
  return goal || strategy ? { tier, goal, strategy } : null;
}

/**
 * Check that a proposal is well formed, and return it with only the fields
 * the action uses. `original` is the proposal as the agent made it.
 */
function checkedPayload(kind: ActionKind, payload: Record<string, unknown>, original: Record<string, unknown>): Record<string, unknown> {
  switch (kind) {
    case "send_class_update": {
      const classId = stringOf(payload.classId, 60);
      const subject = stringOf(payload.subject, 200);
      const body = isRecord(payload.body) ? payload.body : {};
      const text = {
        en: stringOf(body.en, 4000),
        es: stringOf(body.es, 4000),
        zh: stringOf(body.zh, 4000),
      };
      if (!classId || !subject) throw invalid("请填写主题后再发送。");
      if (!text.en || !text.es || !text.zh) throw invalid("请先写好三种语言的通知正文。");
      return { classId, subject, body: text };
    }
    case "save_support_plan": {
      const studentId = stringOf(payload.studentId, 60);
      const tier = payload.tier;
      const goal = stringOf(payload.goal, 300);
      const strategy = stringOf(payload.strategy, 1000);
      if (!studentId) throw invalid("缺少学生信息。");
      if (typeof tier !== "number" || !Number.isInteger(tier) || tier < 1 || tier > 3) {
        throw invalid("支持层级应为 1、2 或 3。");
      }
      if (!goal) throw invalid("请先填写支持目标。");
      if (!strategy) throw invalid("请先填写支持措施。");
      return { studentId, tier, goal, strategy, replaces: replacesOf(original.replaces) };
    }
    case "create_form_draft": {
      const title = stringOf(payload.title, 200);
      const description = stringOf(payload.description, 2000);
      const dueDate = stringOf(payload.dueDate, 10);
      const fields = Array.isArray(payload.fields) ? payload.fields.slice(0, 10) : [];
      if (!title) throw invalid("请填写表单标题。");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw invalid("截止日期格式应为 YYYY-MM-DD。");
      const checked = fields.map((field) => {
        const entry = isRecord(field) ? field : {};
        const label = stringOf(entry.label, 200);
        if (!label) throw invalid("表单题目的文字不能为空。");
        if (entry.type !== "checkbox" && entry.type !== "text") throw invalid("表单题目只能是勾选或填写。");
        return { label, type: entry.type, required: entry.required === true };
      });
      return { title, description, dueDate, fields: checked };
    }
    default:
      throw invalid("未知的操作类型。");
  }
}

/** Do what was approved, through the service that already owns the action. */
function executeAction(
  user: User,
  run: store.AgentRunRow,
  kind: ActionKind,
  payload: Record<string, unknown>,
): Record<string, unknown> {
  switch (kind) {
    case "send_class_update": {
      const body = payload.body as Record<Locale, string>;
      return sendClassUpdate(user, payload.classId as string, { subject: payload.subject as string, body });
    }
    case "save_support_plan": {
      // The plan is for a student of the teacher's own class, checked again now.
      ownStudent(user, run.target.classId ?? "", payload.studentId as string);
      return saveIntervention(user, {
        studentId: payload.studentId as string,
        tier: payload.tier as number,
        goal: payload.goal as string,
        strategy: payload.strategy as string,
      });
    }
    case "create_form_draft": {
      const { id } = createForm(user, {
        title: payload.title as string,
        description: payload.description as string,
        audience: "school",
        dueDate: payload.dueDate as string,
        fields: payload.fields as { label: string; type: string; required: boolean }[],
        status: "draft",
      });
      return { formId: id };
    }
    default:
      throw invalid("未知的操作类型。");
  }
}

/**
 * A person's decision on one action an agent proposed. An approved action
 * happens at once, under the person's own name, and is done once. An action
 * that fails, because what was typed is not valid, stays proposed and can
 * be corrected and approved again.
 */
export function decideAction(
  user: User,
  runId: unknown,
  actionId: unknown,
  decision: unknown,
  edited?: unknown,
): AgentRunView {
  const run = ownRun(user, runId);
  const action = typeof actionId === "string" ? store.loadAction(actionId) : null;
  if (!action || action.runId !== run.id) throw new AiFeatureError("not_found", "没有这项操作。");
  if (action.status !== "proposed") throw new AiFeatureError("already_decided", "这项操作已经处理过了。");
  if (run.status !== "needs_approval") throw invalid("这个运行没有等待决定的操作。");
  if (decision !== "approve" && decision !== "reject") throw invalid("请选择批准或拒绝。");
  if (busy.has(run.id)) throw new AiFeatureError("agent_busy", "这个运行正在处理另一项操作，请稍候。");

  busy.add(run.id);
  try {
    // What the action does and the record of the decision are one transaction. A failure after
    // the messages went out would otherwise leave the action waiting to be approved again.
    withTransaction(() => {
      let result: Record<string, unknown> | null = null;
      let payload = action.payload;
      if (decision === "approve") {
        // A school that has switched AI features off since the run does not have its drafts sent.
        if (!getSchool(user.schoolId).policy.aiEnabled) {
          throw new AiFeatureError("ai_disabled", "学校已关闭 AI 功能，这项操作不能执行。");
        }
        payload = checkedPayload(action.kind, mergePayload(action.payload, edited), action.payload);
        result = executeAction(user, run, action.kind, payload);
      }
      if (!store.decideAction(action.id, decision === "approve" ? "approved" : "rejected", user.id, payload, result)) {
        throw new AiFeatureError("already_decided", "这项操作已经处理过了。");
      }
      logAiAction({
        schoolId: user.schoolId,
        actorId: user.id,
        actorRole: user.role,
        feature: "agent_action",
        provider: "none",
        status: decision === "approve" ? "approved" : "rejected",
        summary: `${run.agent}: ${action.kind}`,
      });
      return { payload, result };
    });
    if (!store.loadActions(run.id).some((entry) => entry.status === "proposed")) {
      store.updateRun(run.id, { status: "done" });
    }
    return viewOf(store.loadRun(run.id) as store.AgentRunRow);
  } finally {
    busy.delete(run.id);
  }
}

/* ------------------------------------------------------------------- reads */

/** The agents the signed-in person may start, as plain data for a page or the API. */
export function listAgents(user: User): {
  id: string;
  scope: string;
  inputs: { name: string; required: boolean; maxLength: number }[];
  tools: string[];
  proposes: string[];
}[] {
  return agentsFor(user.role).map((spec) => ({
    id: spec.id,
    scope: spec.scope,
    inputs: spec.inputs.map((field) => ({ name: field.name, required: field.required, maxLength: field.maxLength })),
    tools: spec.tools.map((entry) => entry.tool),
    proposes: [...spec.proposes],
  }));
}

/** One run of the signed-in person, with its steps and proposals. */
export function getRun(user: User, runId: unknown): AgentRunView {
  store.purgeExpiredRuns(user.schoolId, getSchool(user.schoolId).policy.retentionDays);
  return viewOf(closeIfStale(ownRun(user, runId)));
}

/** The signed-in person's recent runs, newest first. Runs past the school's retention period are deleted first. */
export function listRuns(user: User): store.RunSummary[] {
  const school = getSchool(user.schoolId);
  closeStaleRuns(user);
  store.purgeExpiredRuns(user.schoolId, school.policy.retentionDays);
  return store.listRuns(user.id);
}

/** Discard a run with everything it holds. */
export function discardRun(user: User, runId: unknown): void {
  // Ownership first: anyone else's run is reported as missing whether or not a turn is running.
  const run = ownRun(user, runId);
  // A run that is taking a turn, or having an action decided, is not discarded under it.
  if (busy.has(run.id)) throw new AiFeatureError("agent_busy", "这个运行正在执行一步，请稍候再丢弃。");
  if (!store.deleteRun(run.id, user.id)) throw new AiFeatureError("not_found", "没有这个运行。");
}

/** Forget the runs that are taking a step. Used by tests. */
export function resetBusyRuns(): void {
  busy.clear();
}
