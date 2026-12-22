import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, translateLesson } from "@/lib/services/ai";
import { isLocale } from "@/lib/types";

/** One AI literacy lesson in the language the student is reading the app in. Nothing is stored. */
export const POST = aiRoute(["student"], async ({ user, body }) => {
  const lessonId = text(body.lessonId, 60);
  if (!lessonId) throw new AiFeatureError("invalid", "Choose a lesson.");
  // The page sends the language it is showing; a request without one uses the student's own.
  return translateLesson(user, lessonId, isLocale(body.locale) ? body.locale : user.locale);
});
