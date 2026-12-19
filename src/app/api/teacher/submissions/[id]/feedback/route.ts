import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { draftFeedback } from "@/lib/ai/tools";
import { logAiAction } from "@/lib/services/audit";
import { getSubmissionForTeacher, saveFeedback, type FeedbackAction } from "@/lib/services/teacher";
import { getDb } from "@/lib/db/connection";
import { handleError, text, type RouteContext } from "@/lib/api";

/**
 * POST generates an AI feedback draft for the teacher to review.
 * PATCH saves, approves or returns the feedback. Approval is always a person's action.
 */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    const submission = getSubmissionForTeacher(auth.user.id, id);
    if (!submission) return jsonError("forbidden", "You do not teach this class.", 403);

    const result = await draftFeedback({
      studentFirstName: submission.studentName.split(" ")[0],
      assignmentTitle: submission.assignmentTitle,
      questions: submission.questions,
      answers: submission.answers,
      score: submission.score,
      maxScore: submission.maxScore,
      rubric: submission.rubric,
      gradeLevel: submission.gradeLevel,
    });
    getDb()
      .prepare("UPDATE submissions SET ai_draft = ?, feedback_status = 'draft' WHERE id = ?")
      .run(result.data.comment, id);
    logAiAction({
      schoolId: auth.user.schoolId,
      actorId: auth.user.id,
      actorRole: auth.user.role,
      feature: "feedback",
      provider: result.provider,
      model: result.model,
      status: result.fallback ? "fallback" : "drafted",
      summary: submission.assignmentTitle,
    });
    return json({ draft: result.data.comment, strengths: result.data.strengths, nextSteps: result.data.nextSteps, provider: result.provider, model: result.model, fallback: result.fallback });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<{ action?: unknown; feedback?: unknown }>(request);
  const action = body.action;
  if (action !== "save_draft" && action !== "approve" && action !== "return") {
    return jsonError("invalid", "Action must be save_draft, approve or return.", 400);
  }
  try {
    const result = saveFeedback(auth.user, id, action as FeedbackAction, text(body.feedback, 2000));
    logAiAction({
      schoolId: auth.user.schoolId,
      actorId: auth.user.id,
      actorRole: auth.user.role,
      feature: "feedback",
      provider: "none",
      status: action === "approve" ? "approved_by_teacher" : action,
      summary: id,
    });
    return json(result);
  } catch (error) {
    return handleError(error);
  }
}
