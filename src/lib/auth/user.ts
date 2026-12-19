import { getDb } from "@/lib/db/connection";
import { isLocale, type Role, type User } from "@/lib/types";
import { sessionFromRequest } from "./session";

interface UserRow {
  id: string;
  school_id: string;
  email: string;
  password_hash: string;
  name: string;
  role: Role;
  grade_level: number | null;
  locale: string;
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    schoolId: row.school_id,
    email: row.email,
    name: row.name,
    role: row.role,
    gradeLevel: row.grade_level,
    locale: isLocale(row.locale) ? row.locale : "en",
  };
}

export function findUserById(id: string): User | null {
  const row = getDb()
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(id) as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function findUserByEmail(
  email: string,
): { user: User; passwordHash: string } | null {
  const row = getDb()
    .prepare("SELECT * FROM users WHERE lower(email) = lower(?)")
    .get(email.trim()) as UserRow | undefined;
  return row ? { user: mapUser(row), passwordHash: row.password_hash } : null;
}

export function json(data: unknown, status = 200, headers?: HeadersInit): Response {
  return Response.json(data, { status, headers });
}

export function jsonError(code: string, message: string, status: number): Response {
  return Response.json({ error: { code, message } }, { status });
}

export type AuthResult = { ok: true; user: User } | { ok: false; response: Response };

/**
 * Resolve the signed-in user for a route handler and check their role.
 * Returns 401 when not signed in and 403 when the role is not allowed.
 */
export function requireUser(request: Request, roles?: Role[]): AuthResult {
  const session = sessionFromRequest(request);
  if (!session) {
    return { ok: false, response: jsonError("unauthenticated", "Sign in to continue.", 401) };
  }
  const user = findUserById(session.uid);
  if (!user || user.role !== session.role) {
    return { ok: false, response: jsonError("unauthenticated", "Your session is no longer valid.", 401) };
  }
  if (roles && !roles.includes(user.role)) {
    return { ok: false, response: jsonError("forbidden", "You do not have access to this resource.", 403) };
  }
  return { ok: true, user };
}

export async function readJson<T = Record<string, unknown>>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    return {} as T;
  }
}

/** The home page for a role. */
export function homeFor(role: Role): string {
  return `/${role}`;
}
