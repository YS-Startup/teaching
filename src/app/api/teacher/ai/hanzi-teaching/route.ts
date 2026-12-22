import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai/core";
import { draftHanziTeaching } from "@/lib/services/ai/tools/chinese";

/** Draft writing guidance for the characters or words pasted. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const characters = text(body.text, 6000);
  if (!classId || !characters) throw new AiFeatureError("invalid", "请选择班级并粘贴要指导的汉字或词语。");
  return draftHanziTeaching(user, { classId, text: characters, notes: text(body.notes, 1000) });
});
