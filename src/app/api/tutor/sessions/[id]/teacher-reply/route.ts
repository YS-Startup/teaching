import { aiRoute } from "@/lib/ai-route";
import { draftTeacherReply } from "@/lib/services/ai";

/** Draft a short message for a live session. Nothing is sent into the session. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params }) =>
  draftTeacherReply(user, params.id),
);
