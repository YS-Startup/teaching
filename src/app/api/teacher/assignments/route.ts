import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { createAssignment, type AssignmentInput } from "@/lib/services/teacher";
import { logAiAction } from "@/lib/services/audit";
import { handleError } from "@/lib/api";

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<Partial<AssignmentInput>>(request);
  if (typeof body.classId !== "string" || !body.classId) {
    return jsonError("invalid", "Choose a class.", 400);
  }
  try {
    const result = createAssignment(auth.user, {
      classId: body.classId,
      title: typeof body.title === "string" ? body.title : "",
      description: typeof body.description === "string" ? body.description : "",
      dueDate: typeof body.dueDate === "string" ? body.dueDate : "",
      questions: body.questions as AssignmentInput["questions"],
      rubric: Array.isArray(body.rubric) ? body.rubric : [],
      status: body.status === "published" ? "published" : "draft",
      aiGenerated: body.aiGenerated === true,
    });
    if (body.aiGenerated) {
      logAiAction({
        schoolId: auth.user.schoolId,
        actorId: auth.user.id,
        actorRole: auth.user.role,
        feature: "quiz",
        provider: "none",
        status: "published_by_teacher",
        summary: result.id,
      });
    }
    return json(result, 201);
  } catch (error) {
    return handleError(error);
  }
}
