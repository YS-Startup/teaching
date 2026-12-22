import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai/core";
import { draftClassicalText } from "@/lib/services/ai/tools/chinese";

/** Draft the glosses, particles, translations and punctuation for a passage of classical Chinese. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const passage = text(body.text, 6000);
  if (!classId || !passage) throw new AiFeatureError("invalid", "请选择班级并粘贴文言文原文。");
  return draftClassicalText(user, { classId, text: passage, notes: text(body.notes, 1000) });
});
