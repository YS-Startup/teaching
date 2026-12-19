import { getDb, newId, nowIso } from "@/lib/db/connection";

export interface AuditEntry {
  schoolId: string;
  actorId: string | null;
  actorRole: string | null;
  feature: string;
  provider: string;
  model?: string | null;
  status: string;
  summary?: string;
  flags?: string[];
}

/** Record one AI action. Durable record for leaders; see docs/06. */
export function logAiAction(entry: AuditEntry): void {
  getDb()
    .prepare(
      `INSERT INTO ai_audit_log
         (id, school_id, actor_id, actor_role, feature, provider, model, status, summary, flags_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      newId("aud"),
      entry.schoolId,
      entry.actorId,
      entry.actorRole,
      entry.feature,
      entry.provider,
      entry.model ?? null,
      entry.status,
      entry.summary ?? "",
      JSON.stringify(entry.flags ?? []),
      nowIso(),
    );
}
