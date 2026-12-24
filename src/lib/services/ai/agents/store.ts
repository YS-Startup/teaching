import type { Message } from "@earendil-works/pi-ai";
import type { AgentCheck } from "@/lib/ai/agents/checks";
import type { ActionKind, AgentId } from "@/lib/ai/agents/registry";
import { getDb, newId, nowIso, withTransaction } from "@/lib/db/connection";

/**
 * Where an agent's run is kept: the run itself, the steps it has taken and
 * the actions it has proposed. A run is a person's own working record, so
 * every read here is by the person who started it.
 *
 * What is stored is what the tools were given and what they drafted, with
 * the same personal details taken out that are taken out before a provider
 * sees them. A run is deleted when its person discards it, and when it is
 * older than the school's retention period.
 */

export type RunStatus = "running" | "needs_approval" | "done" | "failed";
export type StepStatus = "done" | "skipped" | "failed" | "superseded";
export type ActionStatus = "proposed" | "approved" | "rejected";

/** What a run works on: the ids of the class, assignment or student, and the topic or scenario typed. */
export interface AgentTarget {
  classId?: string;
  assignmentId?: string;
  studentId?: string;
  topic?: string;
  scenario?: string;
}

export interface AgentRunRow {
  id: string;
  schoolId: string;
  agent: AgentId;
  actorId: string;
  actorRole: string;
  goal: string;
  notes: string;
  target: AgentTarget;
  status: RunStatus;
  provider: string;
  model: string | null;
  /** Tool calls the model made that did not run: blocked, unoffered or with invalid arguments. */
  blocked: number;
  /** The tools the run may call, by rule, in the agent's order. */
  tools: string[];
  /** The Pi transcript: what the model has seen and written. */
  transcript: Message[];
  summary: string;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AgentStepRow {
  id: string;
  runId: string;
  position: number;
  kind: "tool" | "repair";
  tool: string;
  status: StepStatus;
  provider: string;
  model: string | null;
  fallback: boolean;
  notes: string;
  data: unknown;
  figures: Record<string, unknown>;
  checks: AgentCheck[];
  message: string;
  startedAt: string;
  endedAt: string;
}

export interface AgentActionRow {
  id: string;
  runId: string;
  kind: ActionKind;
  payload: Record<string, unknown>;
  status: ActionStatus;
  result: Record<string, unknown> | null;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
}

interface RunDbRow {
  id: string;
  school_id: string;
  agent: string;
  actor_id: string;
  actor_role: string;
  goal: string;
  notes: string;
  target_json: string;
  status: string;
  provider: string;
  model: string | null;
  plan_json: string;
  transcript_json: string;
  blocked_calls: number;
  summary: string;
  error: string | null;
  created_at: string;
  updated_at: string;
}

interface StepDbRow {
  id: string;
  run_id: string;
  position: number;
  kind: string;
  tool: string;
  status: string;
  provider: string;
  model: string | null;
  fallback: number;
  notes: string;
  data_json: string | null;
  figures_json: string;
  checks_json: string;
  message: string;
  started_at: string;
  ended_at: string;
}

interface ActionDbRow {
  id: string;
  run_id: string;
  kind: string;
  payload_json: string;
  status: string;
  result_json: string | null;
  decided_by: string | null;
  decided_at: string | null;
  created_at: string;
}

function parseObject(json: string | null): Record<string, unknown> {
  if (!json) return {};
  try {
    const value: unknown = JSON.parse(json);
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** A stored value that must be JSON, or null when it is missing or cannot be read. */
function parseValue(json: string | null): unknown {
  if (json === null) return null;
  try {
    return JSON.parse(json) as unknown;
  } catch {
    return null;
  }
}

function parseArray<T>(json: string | null): T[] {
  if (!json) return [];
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? (value as T[]) : [];
  } catch {
    return [];
  }
}

/** A stored transcript: messages are objects with a role; anything else is dropped. */
function parseTranscript(json: string | null): Message[] {
  return parseArray<unknown>(json).filter((entry): entry is Message => {
    return typeof entry === "object" && entry !== null && typeof (entry as { role?: unknown }).role === "string";
  });
}

function toRun(row: RunDbRow): AgentRunRow {
  const plan = parseObject(row.plan_json);
  const target = parseObject(row.target_json);
  const text = (value: unknown): string | undefined => (typeof value === "string" && value ? value : undefined);
  return {
    id: row.id,
    schoolId: row.school_id,
    agent: row.agent as AgentId,
    actorId: row.actor_id,
    actorRole: row.actor_role,
    goal: row.goal,
    notes: row.notes,
    target: {
      classId: text(target.classId),
      assignmentId: text(target.assignmentId),
      studentId: text(target.studentId),
      topic: text(target.topic),
      scenario: text(target.scenario),
    },
    status: row.status as RunStatus,
    provider: row.provider,
    model: row.model,
    // Runs written before the Pi core stored a plan of steps under this column; only the tool names carry over.
    tools: Array.isArray(plan.tools)
      ? plan.tools.filter((tool): tool is string => typeof tool === "string")
      : Array.isArray(plan.steps)
        ? plan.steps
            .map((entry) => (typeof entry === "object" && entry !== null ? (entry as { tool?: unknown }).tool : null))
            .filter((tool): tool is string => typeof tool === "string")
        : [],
    blocked: typeof row.blocked_calls === "number" ? row.blocked_calls : 0,
    transcript: parseTranscript(row.transcript_json),
    summary: row.summary,
    error: row.error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toStep(row: StepDbRow): AgentStepRow {
  return {
    id: row.id,
    runId: row.run_id,
    position: row.position,
    kind: row.kind as "tool" | "repair",
    tool: row.tool,
    status: row.status as StepStatus,
    provider: row.provider,
    model: row.model,
    fallback: row.fallback === 1,
    notes: row.notes,
    data: parseValue(row.data_json),
    figures: parseObject(row.figures_json),
    checks: parseArray<AgentCheck>(row.checks_json),
    message: row.message,
    startedAt: row.started_at,
    endedAt: row.ended_at,
  };
}

function toAction(row: ActionDbRow): AgentActionRow {
  return {
    id: row.id,
    runId: row.run_id,
    kind: row.kind as ActionKind,
    payload: parseObject(row.payload_json),
    status: row.status as ActionStatus,
    result: row.result_json === null ? null : parseObject(row.result_json),
    decidedBy: row.decided_by,
    decidedAt: row.decided_at,
    createdAt: row.created_at,
  };
}

export interface NewRun {
  schoolId: string;
  agent: AgentId;
  actorId: string;
  actorRole: string;
  goal: string;
  notes: string;
  target: AgentTarget;
  provider: string;
  model: string | null;
  tools: string[];
  transcript: Message[];
}

export function insertRun(input: NewRun): AgentRunRow {
  const id = newId("run");
  const now = nowIso();
  getDb()
    .prepare(
      `INSERT INTO agent_runs
         (id, school_id, agent, actor_id, actor_role, goal, notes, target_json, status, provider, model, plan_json, transcript_json, summary, error, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'running', ?, ?, ?, ?, '', NULL, ?, ?)`,
    )
    .run(
      id,
      input.schoolId,
      input.agent,
      input.actorId,
      input.actorRole,
      input.goal,
      input.notes,
      JSON.stringify(input.target),
      input.provider,
      input.model,
      JSON.stringify({ tools: input.tools }),
      JSON.stringify(input.transcript),
      now,
      now,
    );
  return loadRun(id) as AgentRunRow;
}

/** The run with this id, or null. A caller that has the signed-in user must check that the run is theirs. */
export function loadRun(id: string): AgentRunRow | null {
  const row = getDb().prepare("SELECT * FROM agent_runs WHERE id = ?").get(id) as RunDbRow | undefined;
  return row ? toRun(row) : null;
}

/** Count the model's tool calls that did not run: they spend the run's tool budget too. */
export function addBlockedCalls(id: string, count: number): void {
  if (count <= 0) return;
  getDb()
    .prepare("UPDATE agent_runs SET blocked_calls = blocked_calls + ?, updated_at = ? WHERE id = ?")
    .run(count, nowIso(), id);
}

export function updateRun(
  id: string,
  patch: Partial<Pick<AgentRunRow, "status" | "summary" | "error" | "transcript" | "provider" | "model">>,
): void {
  const sets = ["updated_at = ?"];
  const values: (string | number | null)[] = [nowIso()];
  if (patch.status !== undefined) {
    sets.push("status = ?");
    values.push(patch.status);
  }
  if (patch.summary !== undefined) {
    sets.push("summary = ?");
    values.push(patch.summary);
  }
  if (patch.error !== undefined) {
    sets.push("error = ?");
    values.push(patch.error);
  }
  if (patch.transcript !== undefined) {
    sets.push("transcript_json = ?");
    values.push(JSON.stringify(patch.transcript));
  }
  if (patch.provider !== undefined) {
    sets.push("provider = ?");
    values.push(patch.provider);
  }
  if (patch.model !== undefined) {
    sets.push("model = ?");
    values.push(patch.model);
  }
  getDb()
    .prepare(`UPDATE agent_runs SET ${sets.join(", ")} WHERE id = ?`)
    .run(...values, id);
}

export interface NewStep {
  runId: string;
  position: number;
  kind: "tool" | "repair";
  tool: string;
  status: StepStatus;
  provider: string;
  model: string | null;
  fallback: boolean;
  notes: string;
  data: unknown;
  figures: Record<string, unknown>;
  checks: AgentCheck[];
  message: string;
  startedAt: string;
  endedAt: string;
}

export function insertStep(input: NewStep): AgentStepRow {
  const id = newId("stp");
  getDb()
    .prepare(
      `INSERT INTO agent_steps
         (id, run_id, position, kind, tool, status, provider, model, fallback, notes, data_json, figures_json, checks_json, message, started_at, ended_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.runId,
      input.position,
      input.kind,
      input.tool,
      input.status,
      input.provider,
      input.model,
      input.fallback ? 1 : 0,
      input.notes,
      input.data === null || input.data === undefined ? null : JSON.stringify(input.data),
      JSON.stringify(input.figures),
      JSON.stringify(input.checks),
      input.message,
      input.startedAt,
      input.endedAt,
    );
  return toStep(getDb().prepare("SELECT * FROM agent_steps WHERE id = ?").get(id) as unknown as StepDbRow);
}

export function setStepStatus(id: string, status: StepStatus): void {
  getDb().prepare("UPDATE agent_steps SET status = ? WHERE id = ?").run(status, id);
}

/** The steps of a run, in the order they were taken. */
export function loadSteps(runId: string): AgentStepRow[] {
  const rows = getDb()
    .prepare("SELECT * FROM agent_steps WHERE run_id = ? ORDER BY position, rowid")
    .all(runId) as unknown as StepDbRow[];
  return rows.map(toStep);
}

export function insertAction(runId: string, kind: ActionKind, payload: Record<string, unknown>): AgentActionRow {
  const id = newId("act");
  getDb()
    .prepare(
      "INSERT INTO agent_actions (id, run_id, kind, payload_json, status, result_json, decided_by, decided_at, created_at) VALUES (?, ?, ?, ?, 'proposed', NULL, NULL, NULL, ?)",
    )
    .run(id, runId, kind, JSON.stringify(payload), nowIso());
  return loadAction(id) as AgentActionRow;
}

export function loadAction(id: string): AgentActionRow | null {
  const row = getDb().prepare("SELECT * FROM agent_actions WHERE id = ?").get(id) as ActionDbRow | undefined;
  return row ? toAction(row) : null;
}

export function loadActions(runId: string): AgentActionRow[] {
  const rows = getDb()
    .prepare("SELECT * FROM agent_actions WHERE run_id = ? ORDER BY created_at, rowid")
    .all(runId) as unknown as ActionDbRow[];
  return rows.map(toAction);
}

/** Record a person's decision on an action. Only an action nobody has decided on is changed. */
export function decideAction(
  id: string,
  status: "approved" | "rejected",
  decidedBy: string,
  payload: Record<string, unknown> | null,
  result: Record<string, unknown> | null,
): boolean {
  const changed = getDb()
    .prepare(
      `UPDATE agent_actions
       SET status = ?, decided_by = ?, decided_at = ?, payload_json = COALESCE(?, payload_json), result_json = ?
       WHERE id = ? AND status = 'proposed'`,
    )
    .run(status, decidedBy, nowIso(), payload === null ? null : JSON.stringify(payload), result === null ? null : JSON.stringify(result), id)
    .changes;
  return changed > 0;
}

/**
 * Close the runs a person left unfinished for longer than the limit. A run
 * that nobody advanced is stopped when its person comes back, so that it
 * stops counting as open and is not mistaken for one in progress.
 */
export function expireStaleRuns(actorId: string, cutoff: string, message: string, skip: readonly string[] = []): number {
  const placeholders = skip.map(() => "?").join(", ");
  const sql = `UPDATE agent_runs SET status = 'failed', error = ?, updated_at = ?
    WHERE actor_id = ? AND status = 'running' AND created_at < ?${skip.length > 0 ? ` AND id NOT IN (${placeholders})` : ""}`;
  return getDb().prepare(sql).run(message, nowIso(), actorId, cutoff, ...skip).changes as number;
}

/** How many runs a person has that are not finished. */
export function countOpenRuns(actorId: string): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS n FROM agent_runs WHERE actor_id = ? AND status = 'running'")
    .get(actorId) as { n: number };
  return row.n;
}

export interface RunSummary {
  id: string;
  agent: AgentId;
  goal: string;
  status: RunStatus;
  steps: number;
  createdAt: string;
  updatedAt: string;
}

/** A person's own runs, newest first. */
export function listRuns(actorId: string, limit = 20): RunSummary[] {
  const rows = getDb()
    .prepare(
      `SELECT r.id, r.agent, r.goal, r.status, r.created_at, r.updated_at,
              (SELECT COUNT(*) FROM agent_steps s WHERE s.run_id = r.id) AS steps
       FROM agent_runs r WHERE r.actor_id = ? ORDER BY r.created_at DESC, r.rowid DESC LIMIT ?`,
    )
    .all(actorId, limit) as unknown as {
    id: string;
    agent: string;
    goal: string;
    status: string;
    created_at: string;
    updated_at: string;
    steps: number;
  }[];
  return rows.map((row) => ({
    id: row.id,
    agent: row.agent as AgentId,
    goal: row.goal,
    status: row.status as RunStatus,
    steps: row.steps,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

/** Delete a run with its steps and actions. Returns false when there was no such run for this person. */
export function deleteRun(id: string, actorId: string): boolean {
  const db = getDb();
  // All of it or none of it: a run is never left without its steps.
  return withTransaction(() => {
    const run = db.prepare("SELECT id FROM agent_runs WHERE id = ? AND actor_id = ?").get(id, actorId);
    if (!run) return false;
    db.prepare("DELETE FROM agent_actions WHERE run_id = ?").run(id);
    db.prepare("DELETE FROM agent_steps WHERE run_id = ?").run(id);
    db.prepare("DELETE FROM agent_runs WHERE id = ?").run(id);
    return true;
  });
}

/**
 * Delete the school's runs that are older than its retention period. The
 * period is the one the school set for study-partner transcripts; a run
 * holds the same kind of record, a person's exchanges with an AI feature.
 * Returns how many runs were deleted.
 */
export function purgeExpiredRuns(schoolId: string, retentionDays: number, now: Date = new Date()): number {
  const days = Number.isFinite(retentionDays) && retentionDays > 0 ? Math.floor(retentionDays) : 365;
  const cutoff = new Date(now.getTime() - days * 86_400_000).toISOString();
  const db = getDb();
  return withTransaction(() => {
    const ids = db
      .prepare("SELECT id FROM agent_runs WHERE school_id = ? AND created_at < ?")
      .all(schoolId, cutoff) as unknown as { id: string }[];
    for (const { id } of ids) {
      db.prepare("DELETE FROM agent_actions WHERE run_id = ?").run(id);
      db.prepare("DELETE FROM agent_steps WHERE run_id = ?").run(id);
      db.prepare("DELETE FROM agent_runs WHERE id = ?").run(id);
    }
    return ids.length;
  });
}
