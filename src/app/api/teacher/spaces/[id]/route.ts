import { json, readJson, requireUser } from "@/lib/auth/user";
import { updateSpace } from "@/lib/services/tutor";
import { handleError, text, type RouteContext } from "@/lib/api";
import type { SpaceGuardrails } from "@/lib/types";

function readGuardrails(value: unknown): SpaceGuardrails | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const raw = value as Partial<SpaceGuardrails>;
  const level = raw.maxHintLevel;
  return {
    noDirectAnswers: raw.noDirectAnswers !== false,
    workedExampleAfterAttempt: raw.workedExampleAfterAttempt === true,
    maxHintLevel: level === 1 || level === 2 ? level : 3,
  };
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<{
    title?: unknown;
    topic?: unknown;
    instructions?: unknown;
    guardrails?: unknown;
    timeLimitMinutes?: unknown;
    active?: unknown;
    problems?: unknown;
  }>(request);
  try {
    const space = updateSpace(auth.user, id, {
      title: typeof body.title === "string" ? text(body.title, 120) : undefined,
      topic: typeof body.topic === "string" ? text(body.topic, 300) : undefined,
      instructions: typeof body.instructions === "string" ? text(body.instructions, 1000) : undefined,
      guardrails: readGuardrails(body.guardrails),
      timeLimitMinutes: typeof body.timeLimitMinutes === "number" ? body.timeLimitMinutes : undefined,
      active: typeof body.active === "boolean" ? body.active : undefined,
      // Only when the request carries problems: an update without them leaves the saved ones alone.
      problems: body.problems === undefined ? undefined : body.problems,
    });
    return json({ space });
  } catch (error) {
    return handleError(error);
  }
}
