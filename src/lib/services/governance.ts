import { getDb, newId, nowIso } from "@/lib/db/connection";
import type { RiskFactor } from "@/lib/domain/early-warning";
import type { User } from "@/lib/types";
import { getStudentSignals } from "./signals";

/**
 * Governance records a district is expected to keep: the inventory of AI tools
 * the school has reviewed, and a record of what a person decided about each
 * early-warning flag. Nothing here decides anything; it only records what a
 * person decided and lets a leader see the pattern.
 */
export class GovernanceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "GovernanceError";
  }
}

/* ------------------------------------------------------- approved tools */

export type ApprovedToolStatus = "approved" | "under_review" | "retired";
const TOOL_STATUSES: ApprovedToolStatus[] = ["approved", "under_review", "retired"];

export interface ApprovedToolView {
  id: string;
  name: string;
  purpose: string;
  dataShared: string;
  vendorUrl: string | null;
  status: ApprovedToolStatus;
  notes: string | null;
  addedByName: string;
  createdAt: string;
  updatedAt: string;
}

/** What a family is shown: only approved tools, with no internal notes and no link to the vendor's site. */
export interface FamilyToolView {
  id: string;
  name: string;
  purpose: string;
  dataShared: string;
  status: ApprovedToolStatus;
}

export interface ApprovedToolInput {
  name: string;
  purpose: string;
  dataShared?: string;
  vendorUrl?: string | null;
  status?: string;
  notes?: string | null;
}

export interface ApprovedToolPatch {
  name?: string;
  purpose?: string;
  dataShared?: string;
  vendorUrl?: string | null;
  status?: string;
  notes?: string | null;
}

interface ToolRow {
  id: string;
  name: string;
  purpose: string;
  data_shared: string;
  vendor_url: string | null;
  status: ApprovedToolStatus;
  notes: string | null;
  added_by_name: string;
  created_at: string;
  updated_at: string;
}

function toToolView(row: ToolRow): ApprovedToolView {
  // Database rows have a null prototype; copy into a plain object so the value
  // can be passed to a page or a client component.
  return {
    id: row.id,
    name: row.name,
    purpose: row.purpose,
    dataShared: row.data_shared,
    vendorUrl: row.vendor_url,
    status: row.status,
    notes: row.notes,
    addedByName: row.added_by_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function requireLeader(actor: User): void {
  if (actor.role !== "leader") {
    throw new GovernanceError("forbidden", "Only a school leader can change the approved-tool inventory.");
  }
}

/** A required text field, trimmed, with a maximum length. */
function requiredText(value: unknown, max: number, label: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new GovernanceError("invalid", `${label} is required.`);
  if (text.length > max) {
    throw new GovernanceError("invalid", `${label} must be ${max} characters or fewer.`);
  }
  return text;
}

function optionalText(value: unknown, max: number, label: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length > max) {
    throw new GovernanceError("invalid", `${label} must be ${max} characters or fewer.`);
  }
  return text;
}

/** Only an http(s) address is stored; anything else is refused rather than dropped silently. */
function vendorLink(value: string | null | undefined, label: string): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return null;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new GovernanceError("invalid", `${label} must be a full http or https address.`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new GovernanceError("invalid", `${label} must be a full http or https address.`);
  }
  return url.toString();
}

function toolStatus(value: string): ApprovedToolStatus {
  if (!TOOL_STATUSES.includes(value as ApprovedToolStatus)) {
    throw new GovernanceError("invalid", "Status must be approved, under review or retired.");
  }
  return value as ApprovedToolStatus;
}

/** The school's tool inventory, by name. Retired tools are left out unless asked for. */
export function listApprovedTools(schoolId: string, includeRetired = false): ApprovedToolView[] {
  const rows = getDb()
    .prepare(
      `SELECT t.id, t.name, t.purpose, t.data_shared, t.vendor_url, t.status, t.notes, t.created_at, t.updated_at,
              u.name AS added_by_name
       FROM approved_tools t JOIN users u ON u.id = t.added_by
       WHERE t.school_id = ? ${includeRetired ? "" : "AND t.status != 'retired'"}
       ORDER BY t.name COLLATE NOCASE, t.created_at`,
    )
    .all(schoolId) as unknown as ToolRow[];
  return rows.map(toToolView);
}

/**
 * The same inventory as families see it: only the tools the school has
 * approved, and never the internal notes. A tool still under review is not
 * something a family should read as approved.
 */
export function listApprovedToolsForFamilies(schoolId: string): FamilyToolView[] {
  const rows = getDb()
    .prepare(
      `SELECT id, name, purpose, data_shared, status FROM approved_tools
       WHERE school_id = ? AND status = 'approved' ORDER BY name COLLATE NOCASE, created_at`,
    )
    .all(schoolId) as unknown as {
    id: string;
    name: string;
    purpose: string;
    data_shared: string;
    status: ApprovedToolStatus;
  }[];
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    purpose: row.purpose,
    dataShared: row.data_shared,
    status: row.status,
  }));
}

export function addApprovedTool(actor: User, input: ApprovedToolInput): { id: string } {
  requireLeader(actor);
  const name = requiredText(input.name, 120, "Tool name");
  const purpose = requiredText(input.purpose, 500, "Purpose");
  const dataShared = optionalText(input.dataShared, 500, "Data shared");
  const notes = optionalText(input.notes, 500, "Notes");
  const vendorUrl = vendorLink(input.vendorUrl, "Vendor link");
  const status = input.status === undefined ? "approved" : toolStatus(input.status);

  const id = newId("tool");
  const now = nowIso();
  getDb()
    .prepare(
      `INSERT INTO approved_tools (id, school_id, name, purpose, data_shared, vendor_url, status, notes, added_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, actor.schoolId, name, purpose, dataShared, vendorUrl, status, notes || null, actor.id, now, now);
  return { id };
}

/**
 * Change one entry. A tool is never deleted: it is retired, so the record of
 * what the school once approved stays.
 */
export function updateApprovedTool(actor: User, id: string, patch: ApprovedToolPatch): ApprovedToolView {
  requireLeader(actor);
  const fields = [patch.name, patch.purpose, patch.dataShared, patch.vendorUrl, patch.status, patch.notes];
  if (fields.every((value) => value === undefined)) {
    throw new GovernanceError("invalid", "Nothing to update.");
  }
  const db = getDb();
  const current = db
    .prepare(
      `SELECT t.id, t.name, t.purpose, t.data_shared, t.vendor_url, t.status, t.notes, t.created_at, t.updated_at,
              u.name AS added_by_name
       FROM approved_tools t JOIN users u ON u.id = t.added_by
       WHERE t.id = ? AND t.school_id = ?`,
    )
    .get(id, actor.schoolId) as unknown as ToolRow | undefined;
  if (!current) throw new GovernanceError("not_found", "Tool not found.");

  const next = {
    name: patch.name === undefined ? current.name : requiredText(patch.name, 120, "Tool name"),
    purpose: patch.purpose === undefined ? current.purpose : requiredText(patch.purpose, 500, "Purpose"),
    dataShared: patch.dataShared === undefined ? current.data_shared : optionalText(patch.dataShared, 500, "Data shared"),
    vendorUrl: patch.vendorUrl === undefined ? current.vendor_url : vendorLink(patch.vendorUrl, "Vendor link"),
    status: patch.status === undefined ? current.status : toolStatus(patch.status),
    notes: patch.notes === undefined ? current.notes : optionalText(patch.notes, 500, "Notes") || null,
  };
  const now = nowIso();

  db.prepare(
    `UPDATE approved_tools SET name = ?, purpose = ?, data_shared = ?, vendor_url = ?, status = ?, notes = ?, updated_at = ?
     WHERE id = ? AND school_id = ?`,
  ).run(
    next.name,
    next.purpose,
    next.dataShared,
    next.vendorUrl,
    next.status,
    next.notes,
    now,
    id,
    actor.schoolId,
  );
  return toToolView({
    ...current,
    name: next.name,
    purpose: next.purpose,
    data_shared: next.dataShared,
    vendor_url: next.vendorUrl,
    status: next.status,
    notes: next.notes,
    updated_at: now,
  });
}

/* --------------------------------------------- early-warning review record */

export type ReviewDecision = "no_action" | "action_taken";
const REVIEW_DECISIONS: ReviewDecision[] = ["no_action", "action_taken"];

export interface ReviewView {
  decision: ReviewDecision;
  reason: string;
  reviewerName: string;
  createdAt: string;
  levelAtReview: "watch" | "concern";
}

export interface ReviewListItem extends ReviewView {
  id: string;
  studentId: string;
  studentName: string;
}

export interface EarlyWarningReviewInput {
  studentId: string;
  decision: string;
  reason: string;
}

interface ReviewRow {
  id: string;
  student_id: string;
  student_name: string;
  decision: ReviewDecision;
  reason: string;
  created_at: string;
  level_at_review: "watch" | "concern";
  reviewer_name: string;
}

function toReviewView(row: ReviewRow): ReviewView {
  return {
    decision: row.decision,
    reason: row.reason,
    reviewerName: row.reviewer_name,
    createdAt: row.created_at,
    levelAtReview: row.level_at_review,
  };
}

/**
 * Record what a person decided about a flag, with the reason, and keep the
 * level and factors the flag had at that moment. Group membership is never
 * read or stored here.
 */
export function recordEarlyWarningReview(actor: User, input: EarlyWarningReviewInput): { id: string } {
  if (actor.role !== "leader" && actor.role !== "teacher") {
    throw new GovernanceError("forbidden", "Only an educator can record a review.");
  }
  if (!REVIEW_DECISIONS.includes(input.decision as ReviewDecision)) {
    throw new GovernanceError("invalid", "Decision must be no action or action taken.");
  }
  const reason = requiredText(input.reason, 500, "Reason");

  const db = getDb();
  const student = db
    .prepare("SELECT id FROM users WHERE id = ? AND role = 'student' AND school_id = ?")
    .get(input.studentId, actor.schoolId) as { id: string } | undefined;
  if (!student) throw new GovernanceError("not_found", "Student not found.");

  const signals = getStudentSignals(input.studentId);
  if (!signals) throw new GovernanceError("not_found", "Student not found.");
  if (signals.risk.level === "on_track") {
    throw new GovernanceError("invalid", "This student is not flagged, so there is nothing to review.");
  }

  const id = newId("ewr");
  const factors: RiskFactor[] = signals.risk.factors;
  db.prepare(
    `INSERT INTO early_warning_reviews (id, school_id, student_id, reviewer_id, decision, reason, level_at_review, factors_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    actor.schoolId,
    input.studentId,
    actor.id,
    input.decision,
    reason,
    signals.risk.level,
    JSON.stringify(factors),
    nowIso(),
  );
  return { id };
}

/** The most recent review for each student in the school. */
export function latestReviewByStudent(schoolId: string): Map<string, ReviewView> {
  const rows = getDb()
    .prepare(
      `SELECT r.id, r.student_id, u.name AS student_name, r.decision, r.reason, r.created_at, r.level_at_review,
              rv.name AS reviewer_name
       FROM early_warning_reviews r
       JOIN users u ON u.id = r.student_id
       JOIN users rv ON rv.id = r.reviewer_id
       WHERE r.school_id = ?
       ORDER BY r.created_at DESC, r.rowid DESC`,
    )
    .all(schoolId) as unknown as ReviewRow[];
  const latest = new Map<string, ReviewView>();
  for (const row of rows) {
    if (!latest.has(row.student_id)) latest.set(row.student_id, toReviewView(row));
  }
  return latest;
}

/** The school's review record, newest first. */
export function listReviewsForSchool(schoolId: string, limit = 100): ReviewListItem[] {
  const rows = getDb()
    .prepare(
      `SELECT r.id, r.student_id, u.name AS student_name, r.decision, r.reason, r.created_at, r.level_at_review,
              rv.name AS reviewer_name
       FROM early_warning_reviews r
       JOIN users u ON u.id = r.student_id
       JOIN users rv ON rv.id = r.reviewer_id
       WHERE r.school_id = ?
       ORDER BY r.created_at DESC, r.rowid DESC LIMIT ?`,
    )
    .all(schoolId, Math.min(Math.max(Math.trunc(limit) || 100, 1), 500)) as unknown as ReviewRow[];
  return rows.map((row) => ({
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    ...toReviewView(row),
  }));
}
