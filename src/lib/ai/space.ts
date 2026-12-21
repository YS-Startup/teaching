import type { SpaceGuardrails, SpaceProblem } from "@/lib/types";

/** Read a space's teacher-set guardrails, filling in the defaults for missing fields. */
export function parseGuardrails(json: string): SpaceGuardrails {
  const raw = JSON.parse(json) as Partial<SpaceGuardrails>;
  return {
    noDirectAnswers: raw.noDirectAnswers ?? true,
    workedExampleAfterAttempt: raw.workedExampleAfterAttempt ?? false,
    maxHintLevel: raw.maxHintLevel === 1 || raw.maxHintLevel === 2 ? raw.maxHintLevel : 3,
  };
}

/** Read a space's reference problems. Anything that is not a list is no problems. */
export function parseProblems(json: string): SpaceProblem[] {
  const raw = JSON.parse(json) as unknown;
  return Array.isArray(raw) ? (raw as SpaceProblem[]) : [];
}
