import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role, User } from "@/lib/types";
import { findUserById, homeFor } from "./user";
import { SESSION_COOKIE, verifySession } from "./session";

/** The signed-in user for a Server Component, or null. */
export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const session = verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = findUserById(session.uid);
  return user && user.role === session.role ? user : null;
}

/** Require a role in a Server Component; redirects to the sign-in page otherwise. */
export async function requirePageUser(roles: Role[]): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!roles.includes(user.role)) redirect(homeFor(user.role));
  return user;
}

