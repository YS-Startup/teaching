import Anthropic from "@anthropic-ai/sdk";
import { FEATURES, type FeatureToolName } from "../features";
import { TOOL_SCHEMAS } from "../schemas";
import type { BuiltInToolName, ToolName } from "../tools";
import type {
  AiProvider,
  ToolRunResult,
  TutorConcern,
  TutorHistoryItem,
  TutorReplyInput,
  TutorReplyOutput,
} from "./types";

/**
 * Claude provider. Uses the official Anthropic SDK against the Messages API.
 *
 * - Model: claude-opus-5-5 (override with CLAUDE_MODEL).
 * - Thinking is adaptive by default on this model; depth is set with `effort`.
 * - Server-side refusal fallback is enabled, and a refusal that still comes
 *   back is turned into an error so the caller can give a safe reply.
 * - Structured output is requested for tools, then validated by the caller.
 * - A tutor turn is structured too: alongside the reply the model reports
 *   whether it saw a safety concern in the student's message.
 */

export const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5-5";
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  client ??= new Anthropic({ timeout: 45_000, maxRetries: 2 });
  return client;
}

export class ClaudeRefusalError extends Error {
  constructor(public readonly category: string | null) {
    super(`Claude declined the request${category ? `: ${category}` : ""}`);
    this.name = "ClaudeRefusalError";
  }
}

function textOf(content: Anthropic.Beta.BetaContentBlock[]): string {
  return content
    .filter((block): block is Anthropic.Beta.BetaTextBlock => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();
}

function toParam(item: TutorHistoryItem): Anthropic.Beta.BetaMessageParam {
  if (item.role === "student") return { role: "user", content: item.content };
  if (item.role === "teacher") {
    return { role: "user", content: `[Message from the teacher] ${item.content}` };
  }
  return { role: "assistant", content: item.content };
}

/** The shape of one tutor turn. `concern` is the model's second look at the message. */
const TUTOR_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["reply", "concern", "severity"],
  properties: {
    reply: { type: "string" },
    concern: {
      type: "string",
      enum: ["none", "distress", "harmful", "bullying", "personal_relationship"],
    },
    severity: { type: "string", enum: ["none", "low", "high"] },
  },
};

const CONCERN_KINDS: TutorConcern["kind"][] = ["distress", "harmful", "bullying", "personal_relationship"];

function toConcern(kind: unknown, severity: unknown): TutorConcern | null {
  if (typeof kind !== "string" || !(CONCERN_KINDS as string[]).includes(kind)) return null;
  // Distress and harmful content are treated as high unless the model says low.
  // Bullying and relationship-seeking are always low.
  const high = (kind === "distress" || kind === "harmful") && severity !== "low";
  return { kind: kind as TutorConcern["kind"], severity: high ? "high" : "low" };
}

async function tutorReply(input: TutorReplyInput): Promise<TutorReplyOutput> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...input.history.map(toParam),
    { role: "user", content: input.message },
  ];
  const response = await getClient().beta.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 8_000,
    system: input.systemPrompt,
    messages,
    output_config: {
      effort: "low",
      format: { type: "json_schema", schema: TUTOR_SCHEMA },
    },
    betas: [FALLBACK_BETA],
    fallbacks: "default",
  });
  if (response.stop_reason === "refusal") {
    throw new ClaudeRefusalError(response.stop_details?.category ?? null);
  }
  const text = textOf(response.content);
  if (!text) throw new Error("Claude returned no text for the tutor turn");
  const parsed = JSON.parse(text) as { reply?: unknown; concern?: unknown; severity?: unknown };
  if (typeof parsed.reply !== "string") throw new Error("Claude returned no reply for the tutor turn");
  return {
    reply: parsed.reply,
    model: response.model,
    concern: toConcern(parsed.concern, parsed.severity),
  };
}

const BUILT_IN_INSTRUCTIONS: Record<BuiltInToolName, string> = {
  lesson_plan:
    "Draft one lesson plan for a K-12 class from the teacher's input. Keep activities realistic for the stated minutes and grade level. The teacher will review and edit it.",
  quiz:
    "Draft a short quiz from the teacher's input. For a multiple_choice question set correctIndex to the index of the right option and acceptedAnswers to an empty array. For a short_answer question set options to an empty array and correctIndex to null; give acceptedAnswers only when the answer is a single word or number, otherwise leave it empty for the teacher to judge. Include a short hint and explanation for each question. Give each question a unique id such as q1.",
  feedback:
    "Draft feedback on one student's work for their teacher to review. Start with what the student did well. Give one concrete next step. Use plain, respectful language and avoid labels or deficit terms. Keep the comment to two or three sentences.",
  improve_message:
    "Rewrite a school-to-family message so it is clear, warm and respectful. Keep the meaning and every fact. Do not invent details. List what changed.",
  translate:
    "Translate the text into the target language (en is English, es is Spanish, zh is Simplified Chinese). Keep names unchanged. Return the translation only.",
  explain:
    "Explain the school term or message in plain language for a family, in the given language. Avoid education jargon. Give two concrete examples and two questions the family could ask the teacher.",
  announcement:
    "Draft a short school announcement for families from the topic and details. Keep it factual, plain and under 120 words.",
};

/** What the model is asked to do for each feature. Each feature says so in its own file. */
function featureInstructions(): Record<FeatureToolName, string> {
  const instructions = {} as Record<FeatureToolName, string>;
  for (const name of Object.keys(FEATURES) as FeatureToolName[]) {
    instructions[name] = FEATURES[name].instruction;
  }
  return instructions;
}

const FEATURE_INSTRUCTIONS = featureInstructions();

const TOOL_INSTRUCTIONS: Record<ToolName, string> = {
  ...BUILT_IN_INSTRUCTIONS,
  ...FEATURE_INSTRUCTIONS,
};

function schemaFor(tool: ToolName): Record<string, unknown> {
  if (tool in FEATURES) return FEATURES[tool as FeatureToolName].schema;
  if (tool !== "translate") return TOOL_SCHEMAS[tool as BuiltInToolName];
  // `machine` and `available` are set by this provider, not by the model.
  return {
    type: "object",
    additionalProperties: false,
    required: ["text", "targetLocale"],
    properties: {
      text: { type: "string" },
      targetLocale: { type: "string", enum: ["en", "es", "zh"] },
    },
  };
}

async function runTool(tool: ToolName, payload: Record<string, unknown>): Promise<ToolRunResult> {
  const response = await getClient().beta.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 16_000,
    system: `${TOOL_INSTRUCTIONS[tool]} Reply only with the JSON object described by the output format.`,
    messages: [{ role: "user", content: JSON.stringify(payload) }],
    output_config: {
      effort: "medium",
      format: { type: "json_schema", schema: schemaFor(tool) },
    },
    betas: [FALLBACK_BETA],
    fallbacks: "default",
  });
  if (response.stop_reason === "refusal") {
    throw new ClaudeRefusalError(response.stop_details?.category ?? null);
  }
  const text = textOf(response.content);
  let data: unknown = JSON.parse(text);
  if (tool === "translate" && typeof data === "object" && data !== null) {
    data = { ...data, machine: true, available: true };
  }
  return { data, model: response.model };
}

export const claudeProvider: AiProvider = {
  name: "claude",
  tutorReply,
  runTool,
};
