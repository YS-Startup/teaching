import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { differentiatePassage } from "@/lib/services/ai";
import { handleError, text } from "@/lib/api";

/** Adapt a passage at three levels for one of the teacher's classes. Nothing is saved. */
export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ classId?: unknown; text?: unknown }>(request);
  const classId = typeof body.classId === "string" ? body.classId : "";
  const passage = text(body.text, 6000);
  if (!classId || !passage) return jsonError("invalid", "Choose a class and paste a passage.", 400);
  try {
    return json(await differentiatePassage(auth.user, { classId, text: passage }));
  } catch (error) {
    return handleError(error);
  }
}
