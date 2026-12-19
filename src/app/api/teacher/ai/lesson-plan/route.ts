import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { draftLessonPlan } from "@/lib/ai/tools";
import { logAiAction } from "@/lib/services/audit";
import { getDb } from "@/lib/db/connection";
import { handleError, text } from "@/lib/api";

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{
    classId?: unknown;
    topic?: unknown;
    notes?: unknown;
    durationMinutes?: unknown;
  }>(request);
  const topic = text(body.topic, 200);
  if (!topic) return jsonError("invalid", "Enter a topic.", 400);

  try {
    // Subject and grade come from the class, not from the form.
    const cls = getDb()
      .prepare("SELECT name, subject, grade_level FROM classes WHERE id = ? AND teacher_id = ?")
      .get(typeof body.classId === "string" ? body.classId : "", auth.user.id) as
      | { name: string; subject: string; grade_level: number }
      | undefined;
    const subject = cls?.subject ?? "General";
    const gradeLevel = cls?.grade_level ?? 5;
    const result = await draftLessonPlan({
      topic,
      subject,
      gradeLevel,
      durationMinutes: typeof body.durationMinutes === "number" ? body.durationMinutes : 45,
      notes: text(body.notes, 600),
    });
    logAiAction({
      schoolId: auth.user.schoolId,
      actorId: auth.user.id,
      actorRole: auth.user.role,
      feature: "lesson_plan",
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
