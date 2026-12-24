import type { AgentTool, AgentToolResult, StreamFn } from "@earendil-works/pi-agent-core";
import {
  createAssistantMessageEventStream,
  createModels,
  fauxProvider,
  type Api,
  type AssistantMessageEvent,
  type AssistantMessageEventStream,
  type FauxResponseFactory,
  type Model,
  type TranscriptContext,
} from "@earendil-works/pi-ai";
import { anthropicProvider } from "@earendil-works/pi-ai/providers/anthropic";
import type { FeatureToolName } from "@/lib/ai/features";
import { getAiProvider, isClaudeConfigured } from "@/lib/ai/providers";
import { getSystem } from "@/lib/domain/systems";
import { dictionaryFor, type DictKey } from "@/lib/i18n/translate";
import type { AgentSpec } from "./registry";
import { checkProblem, type AgentCheck } from "./checks";

/**
 * The Pi agent core, as BrightPath uses it.
 *
 * The agent loop is Pi's (`@earendil-works/pi-agent-core`): the model sees
 * the school's drafting tools declared with JSON Schema and chooses which to
 * call through native tool calling, Pi runs the calls, returns their results
 * to the model and keeps the transcript. The model is a `@earendil-works/pi-ai`
 * model: Anthropic's when a Claude credential is configured, and the offline
 * faux provider otherwise. A configured model that fails is answered by the
 * offline model for that turn, as a drafting tool falls back to the offline
 * provider.
 *
 * This module holds the parts that do not read the database: the prompts and
 * tool declarations the model is given, the offline and live cores, and the
 * fallback between them. The service in `src/lib/services/ai/agents` supplies
 * the tools that run, the rules that bound them and the record of the run.
 */

/** The model the agent core uses when none is configured. */
export const DEFAULT_AGENT_MODEL = "claude-opus-5-5";
/** The model id the offline core answers as. */
export const OFFLINE_MODEL = "demo-offline-v1";
/** How long one live request may take before the offline core answers for that turn. */
export const REQUEST_TIMEOUT_MS = 60_000;

/** What a run's model call is made with, and by whom. */
export interface AgentCore {
  /** "claude" when a configured model answers the agent's turns; "demo" for the offline model. */
  provider: "claude" | "demo";
  /** True when a configured model was chosen and the offline model answers in its place on failure. */
  fallback: boolean;
  model: Model<Api>;
  streamFn: StreamFn;
}

/** A Pi tool the agent may call: a JSON Schema for its one optional argument, and no more. */
export const TOOL_PARAMETERS = {
  type: "object",
  additionalProperties: false,
  properties: {
    note: {
      type: "string",
      description: "用一句话说明这一步要强调什么；可以不填。",
    },
  },
} as const;

/** Parameters of the tools an agent calls. */
export type AgentToolParams = { note?: string };

function dictFor(systemId: string): Record<string, string> {
  return dictionaryFor(getSystem(systemId).language) as unknown as Record<string, string>;
}

function textOf(systemId: string, key: string, fallback: string): string {
  const value = dictFor(systemId)[key];
  return typeof value === "string" && value ? value : fallback;
}

/** The name of a tool of the hundred in the language of the school's system. */
export function toolLabel(tool: string, systemId: string): string {
  return textOf(systemId, `feature.${tool}`, tool);
}

/** The one-line description of a tool of the hundred, for its declaration to the model. */
export function toolDescription(tool: FeatureToolName, required: boolean, systemId: string): string {
  const about = textOf(systemId, `ai.${tool}.about`, tool);
  const must = getSystem(systemId).language === "en" ? (required ? " (required)" : " (optional)") : required ? "（必须调用）" : "（可选，按需调用）";
  const note =
    getSystem(systemId).language === "en"
      ? " Optional argument note: one sentence on what this step should emphasise."
      : "可选参数 note：用一句话说明这一步要强调什么。";
  return `${about}${must}.${note}`;
}

/**
 * What the model is told before the run: the agent's name and purpose in the
 * language of the school's system, and the rules that bind every agent. The
 * goal, the facts and what the person typed follow in the first user message.
 */
export function agentSystemPrompt(spec: AgentSpec, systemId: string): string {
  const language = getSystem(systemId).language;
  const title = textOf(systemId, `agents.${spec.id}.title`, spec.id);
  const intro = textOf(systemId, `agents.${spec.id}.intro`, "");
  if (language === "en") {
    return [
      `You are the drafting agent "${title}" on the BrightPath school platform.`,
      intro,
      "",
      "Rules:",
      "- Call only the tools offered for this run. Each tool is called once; when a tool's result says a check failed, you may call that tool once more to correct it.",
      "- A tool returns an AI draft that a person checks. Do not write a draft yourself and do not add facts a tool did not give you.",
      "- Do not write a student's full name, a mark, a score or a risk level, do not label a student, and do not compare students.",
      "- You cannot send, save or publish anything. An action you propose at the end waits for the person who started this run to decide.",
      "- When the tools marked required have been called, or the drafts are enough, reply with a summary of two or three sentences: what was drafted and what needs checking. Do not say anything was sent or saved.",
    ]
      .filter((line) => line !== undefined)
      .join("\n");
  }
  return [
    `你是 BrightPath 学校平台上的起草智能体「${title}」。`,
    intro,
    "",
    "请遵守以下规则：",
    "- 只调用本次运行提供的工具。每个工具调用一次；工具的结果写着“检查未通过”时，可以再调用这个工具一次来修正。",
    "- 工具返回的是 AI 草稿，须由人核对。不要自己编写草稿内容，也不要补写工具没有提供的事实。",
    "- 不要写出学生的全名、成绩或风险等级，不要给学生贴标签，也不要把学生与别人比较。",
    "- 你不能发送、保存或发布任何东西。你在结束时提出的操作，由启动这次运行的人决定是否批准。",
    "- 标注为必须调用的工具都调用之后，或已经可以收尾时，用两三句话写小结：起草了什么、哪里需要人核对。不要声称已经发送或保存。",
  ].join("\n");
}

/** The first message of a run: the goal, the facts the tools are given, and what the person typed. */
export function agentBrief(input: { goal: string; facts: string; notes: string }): string {
  const lines = [`本次任务：${input.goal || "（按工具起草）"}`];
  if (input.notes.trim()) lines.push(`补充说明：${input.notes.trim()}`);
  if (input.facts.trim()) lines.push(`已知情况：${input.facts.trim()}`);
  return lines.join("\n");
}

/** What the model is told when it stopped before calling a tool that must be called. */
export function nudgeText(labels: readonly string[]): string {
  return `还有必须调用的工具没有调用：${labels.join("、")}。请现在调用。`;
}

/** What the model sees as the result of a tool: the draft and how the checks went. */
export function draftResultText(label: string, data: unknown, checks: readonly AgentCheck[]): string {
  let draft = JSON.stringify(data) ?? "";
  if (draft.length > 6000) draft = `${draft.slice(0, 5999)}…`;
  const failed = checks.filter((check) => !check.ok);
  const verdict = failed.length === 0 ? "检查通过。" : `检查未通过：${failed.map(checkProblem).filter(Boolean).join("")}`;
  return `【${label}】草稿（AI 草稿，须由人核对）：\n${draft}\n${verdict}`;
}

/** The result a Pi tool returns: content for the model, details for the app. */
export function toolResult(text: string, details: Record<string, unknown>, isError = false): AgentToolResult<Record<string, unknown>> {
  return { content: [{ type: "text", text }], details, isError };
}

/** The Pi tool declaration of one drafting tool of the run. */
export function piTool(input: {
  name: FeatureToolName;
  required: boolean;
  systemId: string;
  execute: (toolCallId: string, params: { note?: string }) => Promise<AgentToolResult<Record<string, unknown>>>;
}): AgentTool<typeof TOOL_PARAMETERS> {
  return {
    name: input.name,
    label: toolLabel(input.name, input.systemId),
    description: toolDescription(input.name, input.required, input.systemId),
    parameters: TOOL_PARAMETERS,
    execute: (toolCallId, params) => input.execute(toolCallId, params as { note?: string }),
  };
}

/* ------------------------------------------------------------- the cores */

/**
 * The offline core: Pi's faux provider answering with the scripted reply the
 * service gives for each turn, on the same `Models` and agent loop as a
 * configured model. A drafting model is never needed, and nothing leaves the
 * process. The reply is set for this run's turn only, so runs never share it.
 */
export function offlineCore(reply: FauxResponseFactory): AgentCore {
  const faux = fauxProvider({ provider: "demo", models: [{ id: OFFLINE_MODEL, name: OFFLINE_MODEL }] });
  const models = createModels();
  models.setProvider(faux.provider);
  // A corrected reply or a nudge can make more than one request in one advance.
  faux.setResponses([reply, reply, reply, reply]);
  return { provider: "demo", fallback: false, model: faux.getModel(), streamFn: models.streamSimple.bind(models) };
}

/**
 * The Anthropic core, when a Claude credential is configured. The same
 * `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_BASE_URL` and
 * `CLAUDE_MODEL` settings drive it as drive the drafting provider.
 */
export function liveCore(): AgentCore | null {
  if (!isClaudeConfigured()) return null;
  const models = createModels();
  models.setProvider(anthropicProvider());
  const wanted = (process.env.CLAUDE_MODEL ?? "").trim() || DEFAULT_AGENT_MODEL;
  const catalog = models.getModel("anthropic", wanted) ?? models.getModel("anthropic", DEFAULT_AGENT_MODEL);
  if (!catalog) return null;
  const baseUrl = (process.env.ANTHROPIC_BASE_URL ?? "").trim() || catalog.baseUrl;
  const model =
    catalog.id === wanted && baseUrl === catalog.baseUrl
      ? catalog
      : { ...catalog, id: wanted, name: wanted, baseUrl };
  const base = models.streamSimple.bind(models);
  return {
    provider: "claude",
    fallback: false,
    model,
    // A live request that hangs is answered by the offline core rather than holding the request.
    streamFn: (requestModel, context, options) =>
      base(requestModel, context, { ...options, timeoutMs: REQUEST_TIMEOUT_MS, maxRetries: 0 }),
  };
}

/**
 * The core a run uses: the offline one when the app is configured for the
 * offline provider, and the live one with the offline core answering any
 * failed or refused request otherwise.
 */
export function getAgentCore(offlineReply: FauxResponseFactory): AgentCore {
  const offline = offlineCore(offlineReply);
  // The drafting provider's setting decides the agent core too: `AI_PROVIDER=demo` and a
  // machine without credentials run offline.
  if (getAiProvider().name !== "claude") return offline;
  const live = liveCore();
  if (!live) return offline;
  return {
    provider: "claude",
    fallback: true,
    model: live.model,
    streamFn: withOfflineFallback(live.streamFn, offline),
  };
}

/** The provider and model a run starts with, from the app's configuration. */
export function coreIdentity(): { provider: "claude" | "demo"; model: string } {
  if (getAiProvider().name !== "claude") return { provider: "demo", model: OFFLINE_MODEL };
  const live = liveCore();
  return live ? { provider: "claude", model: live.model.id } : { provider: "demo", model: OFFLINE_MODEL };
}

/**
 * A stream function that answers a failed, refused or stalled primary
 * response with the offline core instead. The primary stream is read to its
 * end first, because only the final event says whether it failed, and the
 * whole read is held to a hard deadline: the provider's own HTTP timeout may
 * end when the response headers arrive, so a stream that stalls afterwards
 * would otherwise hold the request. On success the events are replayed
 * unchanged. Only the primary sees the deadline's abort signal; the offline
 * core answers with the original options.
 */
export function withOfflineFallback(primary: StreamFn, offline: AgentCore, timeoutMs = REQUEST_TIMEOUT_MS): StreamFn {
  return (model, context: TranscriptContext, options) => {
    const out = createAssistantMessageEventStream();
    void (async () => {
      const buffered: AssistantMessageEvent[] = [];
      let failed = false;
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const deadline = new Promise<"expired">((resolve) => {
        timer = setTimeout(() => {
          controller.abort();
          resolve("expired");
        }, timeoutMs);
      });
      const external = options?.signal;
      const onAbort = () => controller.abort();
      external?.addEventListener("abort", onAbort, { once: true });
      try {
        const primaryStream = await Promise.race([
          Promise.resolve().then(() => primary(model, context, { ...options, signal: controller.signal })),
          deadline,
        ]);
        if (primaryStream === "expired") {
          failed = true;
        } else {
          const iterator = primaryStream[Symbol.asyncIterator]();
          while (true) {
            const step = await Promise.race([iterator.next(), deadline]);
            if (step === "expired") {
              failed = true;
              break;
            }
            if (step.done) break;
            buffered.push(step.value);
            if (step.value.type === "error") failed = true;
            if (step.value.type === "error" || step.value.type === "done") break;
          }
        }
      } catch {
        failed = true;
      } finally {
        if (timer) clearTimeout(timer);
        external?.removeEventListener("abort", onAbort);
      }
      if (failed || buffered.length === 0) {
        try {
          const stream = await offline.streamFn(offline.model, context, options);
          for await (const event of stream) out.push(event);
          out.end(await stream.result());
        } catch {
          out.end();
        }
        return;
      }
      for (const event of buffered) out.push(event);
      const last = buffered[buffered.length - 1];
      out.end(last.type === "done" ? last.message : undefined);
    })();
    return out;
  };
}

/** The provider name the app records: Pi's Anthropic provider is the app's Claude provider. */
export function providerLabel(provider: string): string {
  return provider === "anthropic" ? "claude" : provider;
}
