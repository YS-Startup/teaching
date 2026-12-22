import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftReplyFromNotes } from "@/lib/services/ai";

/** Draft a reply to a message the teacher received, from rough notes. Nothing is sent. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, body, params }) => {
  const notes = text(body.notes, 1500);
  if (notes.length < 10) {
    throw new AiFeatureError("invalid", "Write what you want to say in a few words first.");
  }
  return draftReplyFromNotes(user, params.id, notes);
});
