import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, helpWriteReply } from "@/lib/services/ai";

/** A clear reply to a teacher or leader, from a parent's rough notes. Nothing is sent. */
export const POST = aiRoute(["parent"], async ({ user, body }) => {
  const recipientId = text(body.recipientId, 60);
  const notes = text(body.notes, 2000);
  if (!recipientId || !notes) throw new AiFeatureError("invalid", "Choose who to write to and write your notes.");
  return helpWriteReply(user, {
    recipientId,
    studentId: text(body.studentId, 60) || null,
    notes,
  });
});
