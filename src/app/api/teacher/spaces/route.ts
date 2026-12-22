import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { createSpace } from "@/lib/services/tutor";
import { handleError, text } from "@/lib/api";
import type { SpaceGuardrails } from "@/lib/types";

function readGuardrails(value: unknown): SpaceGuardrails {
  const raw = (typeof value === "object" && value !== null ? value : {}) as Partial<SpaceGuardrails>;
  const level = raw.maxHintLevel;
  return {
    noDirectAnswers: raw.noDirectAnswers !== false,
    workedExampleAfterAttempt: raw.workedExampleAfterAttempt === true,
    maxHintLevel: level === 1 || level === 2 ? level : 3,
  };
}

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{
    classId?: unknown;
    title?: unknown;
    topic?: unknown;
    instructions?: unknown;
    guardrails?: unknown;
    timeLimitMinutes?: unknown;
    active?: unknown;
    problems?: unknown;
  }>(request);
  if (typeof body.classId !== "string" || !body.classId) {
    return jsonError("invalid", "Choose a class.", 400);
  }
  try {
    const space = createSpace(auth.user, {
      classId: body.classId,
      title: text(body.title, 120),
      topic: text(body.topic, 300),
      instructions: text(body.instructions, 1000),
      guardrails: readGuardrails(body.guardrails),
      timeLimitMinutes: typeof body.timeLimitMinutes === "number" ? body.timeLimitMinutes : 20,
      active: body.active !== false,
      problems: body.problems,
    });
    return json({ space }, 201);
  } catch (error) {
    return handleError(error);
  }
}
