import { findUserByEmail, homeFor, json, jsonError, readJson } from "@/lib/auth/user";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionToken, sessionCookie } from "@/lib/auth/session";

/** Simple in-memory throttle: five failed attempts per address per minute. */
const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;

function clientKey(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

export async function POST(request: Request): Promise<Response> {
  const key = clientKey(request);
  const now = Date.now();
  const record = attempts.get(key);
  if (record && record.resetAt > now && record.count >= MAX_ATTEMPTS) {
    return jsonError("rate_limited", "Too many attempts. Wait a minute and try again.", 429);
  }

  const body = await readJson<{ email?: string; password?: string }>(request);
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const found = email ? findUserByEmail(email) : null;
  if (!found || !verifyPassword(password, found.passwordHash)) {
    const current = attempts.get(key);
    if (!current || current.resetAt <= now) {
      attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    } else {
      current.count += 1;
    }
    return jsonError("invalid_credentials", "That email and password do not match an account.", 401);
  }

  attempts.delete(key);
  const token = createSessionToken(found.user.id, found.user.role);
  return json(
    { user: found.user, redirectTo: homeFor(found.user.role) },
    200,
    { "set-cookie": sessionCookie(token, request) },
  );
}
