import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { improveMessage, translateText } from "@/lib/ai/tools";
import { logAiAction } from "@/lib/services/audit";
import { handleError, text } from "@/lib/api";
import { isLocale } from "@/lib/types";

/** AI help for a message: improve clarity, or translate. The sender reviews the result. */
export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher", "parent", "leader"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{
    action?: unknown;
    text?: unknown;
    targetLocale?: unknown;
    tone?: unknown;
  }>(request);
  const source = text(body.text, 4000);
  if (!source) return jsonError("invalid", "Write a message first.", 400);

  try {
    if (body.action === "translate") {
      if (!isLocale(body.targetLocale)) {
        return jsonError("invalid", "Choose a language.", 400);
      }
      const result = await translateText({ text: source, targetLocale: body.targetLocale });
      logAiAction({
        schoolId: auth.user.schoolId,
        actorId: auth.user.id,
        actorRole: auth.user.role,
        feature: "translate",
        provider: result.provider,
        model: result.model,
        status: result.data.available ? (result.fallback ? "fallback" : "ok") : "unavailable",
        summary: body.targetLocale,
      });
      return json(result);
    }
    if (body.action === "improve") {
      const result = await improveMessage({
        draft: source,
        audience: "families",
        tone: typeof body.tone === "string" ? body.tone : "warm",
      });
      logAiAction({
        schoolId: auth.user.schoolId,
        actorId: auth.user.id,
        actorRole: auth.user.role,
        feature: "improve_message",
        provider: result.provider,
        model: result.model,
        status: result.fallback ? "fallback" : "ok",
        summary: source.slice(0, 60),
      });
      return json(result);
    }
    return jsonError("invalid", "Action must be improve or translate.", 400);
  } catch (error) {
    return handleError(error);
  }
}
