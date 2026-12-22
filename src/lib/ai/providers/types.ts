import type { SpaceGuardrails, SpaceProblem } from "@/lib/types";
import type { CoachMode } from "../guardrails";
import type { ScaffoldLevel } from "../scaffold";
import type { ToolName } from "../tools";

export interface TutorHistoryItem {
  role: "student" | "tutor" | "teacher";
  content: string;
}

export interface TutorReplyInput {
  systemPrompt: string;
  /** Earlier turns, oldest first, already redacted. */
  history: TutorHistoryItem[];
  /** The student's new message, already redacted. */
  message: string;
  level: ScaffoldLevel;
  problem: SpaceProblem | null;
  guardrails: SpaceGuardrails;
  topic: string;
  studentFirstName: string;
  /** Set on a coaching turn; an ordinary study-partner turn has none. */
  mode?: CoachMode;
  /** A hint the teacher has allowed a coaching turn to give. */
  hint?: string | null;
}

/**
 * A concern the model noticed in the student's message that the deterministic
 * checks did not catch. It is a second look, not a classifier: a flagged turn
 * is answered with a fixed, reviewed message, never with the model's reply.
 */
export type TutorConcernKind = "distress" | "harmful" | "bullying" | "personal_relationship";

export interface TutorConcern {
  kind: TutorConcernKind;
  severity: "low" | "high";
}

export interface TutorReplyOutput {
  reply: string;
  model: string;
  concern: TutorConcern | null;
}

export interface ToolRunResult {
  data: unknown;
  model: string;
}

export interface AiProvider {
  readonly name: "demo" | "claude";
  tutorReply(input: TutorReplyInput): Promise<TutorReplyOutput>;
  runTool(tool: ToolName, payload: Record<string, unknown>): Promise<ToolRunResult>;
}
