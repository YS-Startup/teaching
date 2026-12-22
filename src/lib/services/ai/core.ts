import type { User } from "@/lib/types";
import { logAiAction } from "../audit";

/**
 * What every AI feature service shares: the error that carries a code the API
 * maps to a status, and the audit row each feature writes.
 *
 * Every result is a draft for a person to review, with three exceptions that are shown at
 * once: the session recap, which is a coaching turn in the transcript, a message
 * translation, which is stored beside the original and labelled as a machine translation,
 * and the child summary, which restates for a family only what that family can already see
 * and is labelled as written by AI.
 */

export class AiFeatureError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AiFeatureError";
  }
}

export interface ToolResult {
  provider: string;
  model: string;
  fallback: boolean;
}

export function audited<T extends ToolResult>(
  actor: User,
  feature: string,
  result: T,
  summary: string,
  flags: string[] = [],
): T {
  logAiAction({
    schoolId: actor.schoolId,
    actorId: actor.id,
    actorRole: actor.role,
    feature,
    provider: result.provider,
    model: result.model,
    status: result.fallback ? "fallback" : "ok",
    summary,
    flags,
  });
  return result;
}
