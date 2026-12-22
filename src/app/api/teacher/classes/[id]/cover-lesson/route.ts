import { aiRoute } from "@/lib/ai-route";
import { draftCoverLesson } from "@/lib/services/ai";

/** Draft a cover lesson a substitute can run for one of the teacher's classes. Nothing is saved. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params }) =>
  draftCoverLesson(user, params.id),
);
