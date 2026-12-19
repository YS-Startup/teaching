import type { SpaceGuardrails, SpaceProblem } from "@/lib/types";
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
}

export interface TutorReplyOutput {
  reply: string;
  model: string;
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
