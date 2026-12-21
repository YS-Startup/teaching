import Anthropic from "@anthropic-ai/sdk";
import { FEATURE_SCHEMAS, TOOL_SCHEMAS } from "../schemas";
import type { FeatureToolName } from "../feature-tools";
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

const FEATURE_INSTRUCTIONS: Record<FeatureToolName, string> = {
  session_summary:
    "Summarise one study-partner session for the student's teacher. The transcript is the record: do not infer anything it does not show. Say what the student did, where they got stuck, and how they used the AI (tried first, or asked for the answer). End with one concrete next step for the teacher. Do not repeat personal details from the transcript.",
  assignment_report:
    "Write a short report on one assignment for the teacher, from the class's results. Identify a learning gap only where the correct rate is low, say what the wrong answers suggest, and give a concrete reteach idea. Do not name students. Describe this assignment only; do not claim the class has improved or fallen behind.",
  feedback_check:
    "Review a teacher's draft feedback before it is released to a student. Flag deficit language, labels, comparisons with other students, absolutes such as always and never, a reprimanding tone, and anything the results do not support. For each flag quote the phrase, say why it matters and suggest a replacement. Then say how the comment fits the rubric, and give a revised comment that keeps the teacher's meaning and every fact. If nothing needs flagging, return an empty flags list and the comment unchanged.",
  check_in:
    "Draft a short, warm message from a teacher to a parent or guardian, in the given language. Use only the facts provided and add nothing. Do not mention risk levels, behaviour or scores. Keep it under 120 words and end with one question that invites a reply.",
  child_summary:
    "Write a plain-language summary for a parent or guardian about their child, in the given language. Use only the facts provided. Avoid education jargon and judgements, and do not compare the child with anyone else. Give concrete things to do at home and questions to ask the teacher.",
  differentiate:
    "Adapt a passage for a class at three levels. The support version uses shorter sentences and plainer words, keeps the meaning, and lists the harder words in a glossary. The core version keeps the text as written, with only light edits. The extension version keeps the text and adds questions that ask for evidence and reasoning. Do not add facts the passage does not contain. In teacherNote, say what changed and what the teacher should check.",
  support_plan:
    "Draft a support plan for an educator to review, from the listed early-warning factors. The factors show what the data says, not why; do not guess at causes. Write one measurable goal, a strategy that fits the factors, and how to check whether it is working. Do not mention tier placement or a diagnosis.",
  session_recap:
    "Write a short recap for the student at the end of a study session, in the given language. Name what the student did without stating any final answer. Give one specific thing to try next time. Do not claim feelings or a relationship.",
};

const TOOL_INSTRUCTIONS: Record<ToolName, string> = {
  ...BUILT_IN_INSTRUCTIONS,
  ...FEATURE_INSTRUCTIONS,
};

function schemaFor(tool: ToolName): Record<string, unknown> {
  if (tool in FEATURE_SCHEMAS) return FEATURE_SCHEMAS[tool as FeatureToolName];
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
