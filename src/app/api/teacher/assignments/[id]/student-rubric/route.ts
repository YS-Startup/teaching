import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftStudentRubric } from "@/lib/services/ai";

/** Rewrite an assignment's rubric for students. A draft for the teacher; nothing is saved. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params }) =>
  draftStudentRubric(user, text(params.id, 60)),
);
