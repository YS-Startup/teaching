import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { explainText } from "@/lib/ai/tools";
import { logAiAction } from "@/lib/services/audit";
import { handleError, text } from "@/lib/api";

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["parent"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ text?: unknown }>(request);
  const source = text(body.text, 1500);
  if (!source) return jsonError("invalid", "Paste the text you want explained.", 400);
  try {
    const result = await explainText({ text: source, locale: auth.user.locale });
    logAiAction({
      schoolId: auth.user.schoolId,
      actorId: auth.user.id,
      actorRole: auth.user.role,
      feature: "explain",
      provider: result.provider,
      model: result.model,
      status: result.fallback ? "fallback" : "ok",
      summary: source.slice(0, 60),
    });
    return json(result);
  } catch (error) {
    return handleError(error);
  }
}
