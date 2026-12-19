import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { completeLesson, getLesson } from "@/lib/ai-literacy";
import { handleError } from "@/lib/api";

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["student"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ lessonId?: unknown; selectedIndex?: unknown }>(request);
  if (typeof body.lessonId !== "string" || !getLesson(body.lessonId)) {
    return jsonError("not_found", "Lesson not found.", 404);
  }
  if (typeof body.selectedIndex !== "number" || !Number.isInteger(body.selectedIndex)) {
    return jsonError("invalid", "Choose an answer.", 400);
  }
  try {
    return json(completeLesson(auth.user.id, body.lessonId, body.selectedIndex));
  } catch (error) {
    return handleError(error);
  }
}
