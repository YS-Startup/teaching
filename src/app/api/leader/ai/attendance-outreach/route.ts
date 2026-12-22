import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftAttendanceOutreach } from "@/lib/services/ai";

/** Draft an attendance outreach plan and a first message. Nothing is sent. */
export const POST = aiRoute(["leader"], async ({ user, body }) => {
  const studentId = text(body.studentId, 60);
  if (!studentId) throw new AiFeatureError("invalid", "Choose a student.");
  return draftAttendanceOutreach(user, { studentId });
});
