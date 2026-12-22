import { vi } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { getDb } from "@/lib/db/connection";

/**
 * Helpers shared by the integration tests of the tools of the hundred: what was
 * handed to the provider, and what the audit log recorded.
 */

/** The last payload the offline provider was handed, after running the call. */
export async function sentToProvider<T>(
  call: () => Promise<T>,
): Promise<{ response: T; payload: Record<string, unknown> }> {
  const spy = vi.spyOn(demoProvider, "runTool");
  const response = await call();
  const payload = spy.mock.calls.at(-1)?.[1];
  spy.mockRestore();
  return { response, payload: (payload ?? {}) as Record<string, unknown> };
}

/** Every audit row for one feature, oldest first. */
export function auditRows(feature: string): { actorId: string; actorRole: string; status: string; provider: string }[] {
  const rows = getDb()
    .prepare("SELECT actor_id, actor_role, status, provider FROM ai_audit_log WHERE feature = ? ORDER BY created_at")
    .all(feature) as unknown as { actor_id: string; actor_role: string; status: string; provider: string }[];
  return rows.map((row) => ({
    actorId: row.actor_id,
    actorRole: row.actor_role,
    status: row.status,
    provider: row.provider,
  }));
}

/** How many rows a table holds, to show that a draft saved nothing. */
export function rowCount(table: string): number {
  return (getDb().prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
}
