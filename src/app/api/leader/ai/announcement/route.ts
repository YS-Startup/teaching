import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { draftAnnouncement } from "@/lib/ai/tools";
import { logAiAction } from "@/lib/services/audit";
import { handleError, text } from "@/lib/api";
import type { Audience } from "@/lib/types";

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ topic?: unknown; details?: unknown; audience?: unknown }>(request);
  const topic = text(body.topic, 200);
  if (!topic) return jsonError("invalid", "Enter a topic.", 400);
  try {
    const result = await draftAnnouncement({
      topic,
      details: text(body.details, 2000),
      audience: (typeof body.audience === "string" ? body.audience : "all") as Audience,
    });
    logAiAction({
      schoolId: auth.user.schoolId,
      actorId: auth.user.id,
      actorRole: auth.user.role,
      feature: "announcement",
      provider: result.provider,
      model: result.model,
      status: result.fallback ? "fallback" : "drafted",
      summary: topic,
    });
    return json(result);
  } catch (error) {
    return handleError(error);
  }
}
