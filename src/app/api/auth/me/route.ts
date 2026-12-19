import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { getDb } from "@/lib/db/connection";
import { isLocale } from "@/lib/types";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request);
  if (!auth.ok) return auth.response;
  return json({ user: auth.user });
}

/** Save the user's interface language. */
export async function PATCH(request: Request): Promise<Response> {
  const auth = requireUser(request);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ locale?: unknown }>(request);
  if (!isLocale(body.locale)) {
    return jsonError("invalid", "Choose a supported language.", 400);
  }
  getDb().prepare("UPDATE users SET locale = ? WHERE id = ?").run(body.locale, auth.user.id);
  return json({ user: { ...auth.user, locale: body.locale } });
}
