import { json } from "@/lib/auth/user";
import { clearSessionCookie } from "@/lib/auth/session";

export async function POST(request: Request): Promise<Response> {
  return json({ ok: true }, 200, { "set-cookie": clearSessionCookie(request) });
}
