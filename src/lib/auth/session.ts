import { createHmac, timingSafeEqual } from "node:crypto";
import type { Role } from "@/lib/types";
import { ROLES } from "@/lib/types";

export const SESSION_COOKIE = "bp_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface SessionPayload {
  uid: string;
  role: Role;
  /** Expiry as milliseconds since the epoch. */
  exp: number;
}

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length > 0) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set in production");
  }
  return "brightpath-development-secret";
}

function encode(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function decode(input: string): Buffer {
  return Buffer.from(input, "base64url");
}

export function signSession(payload: SessionPayload, secret: string = getSessionSecret()): string {
  const body = encode(JSON.stringify(payload));
  const signature = createHmac("sha256", secret).update(body).digest();
  return `${body}.${encode(signature)}`;
}

export function verifySession(
  token: string | null | undefined,
  secret: string = getSessionSecret(),
  now: number = Date.now(),
): SessionPayload | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = createHmac("sha256", secret).update(body).digest();
  const given = decode(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const parsed: unknown = JSON.parse(decode(body).toString("utf8"));
    if (typeof parsed !== "object" || parsed === null) return null;
    const { uid, role, exp } = parsed as Record<string, unknown>;
    if (typeof uid !== "string" || typeof exp !== "number") return null;
    if (typeof role !== "string" || !(ROLES as string[]).includes(role)) return null;
    if (exp <= now) return null;
    return { uid, role: role as Role, exp };
  } catch {
    return null;
  }
}

export function createSessionToken(
  uid: string,
  role: Role,
  now: number = Date.now(),
  secret: string = getSessionSecret(),
): string {
  return signSession({ uid, role, exp: now + SESSION_MAX_AGE_SECONDS * 1000 }, secret);
}

export function parseCookies(header: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (name) cookies[name] = decodeURIComponent(value);
  }
  return cookies;
}

export function sessionFromRequest(request: Request): SessionPayload | null {
  return verifySession(parseCookies(request.headers.get("cookie"))[SESSION_COOKIE]);
}

function isHttps(request?: Request): boolean {
  if (!request) return process.env.NODE_ENV === "production";
  return (
    request.url.startsWith("https://") ||
    request.headers.get("x-forwarded-proto") === "https"
  );
}

/** `Set-Cookie` header value for a new session. */
export function sessionCookie(token: string, request?: Request): string {
  const attributes = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (isHttps(request)) attributes.push("Secure");
  return attributes.join("; ");
}

export function clearSessionCookie(request?: Request): string {
  const attributes = [
    `${SESSION_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (isHttps(request)) attributes.push("Secure");
  return attributes.join("; ");
}
