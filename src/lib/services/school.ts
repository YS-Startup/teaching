import { getDb } from "@/lib/db/connection";
import { DEFAULT_SYSTEM_ID, getSystem, isSystemId } from "@/lib/domain/systems";
import type { SchoolPolicy } from "@/lib/types";

export interface School {
  id: string;
  name: string;
  timezone: string;
  policy: SchoolPolicy;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export const DEFAULT_POLICY: SchoolPolicy = {
  system: DEFAULT_SYSTEM_ID,
  tutorEnabledGrades: [4, 5, 6, 7],
  defaultSessionLimitMinutes: 20,
  retentionDays: 365,
  safeguardingLeadName: "",
  safeguardingLeadEmail: "",
  aiEnabled: true,
  approvedStatement: "",
};

export function parsePolicy(json: string): SchoolPolicy {
  const raw = JSON.parse(json) as Partial<SchoolPolicy>;
  // A policy written before systems existed, or one naming a system that is not shipped, runs on the default.
  return { ...DEFAULT_POLICY, ...raw, system: getSystem(raw.system).id };
}

export function getSchool(schoolId: string): School {
  const row = getDb()
    .prepare("SELECT id, name, timezone, policy_json FROM schools WHERE id = ?")
    .get(schoolId) as { id: string; name: string; timezone: string; policy_json: string } | undefined;
  if (!row) throw new Error("School not found");
  return { id: row.id, name: row.name, timezone: row.timezone, policy: parsePolicy(row.policy_json) };
}

function intInRange(value: unknown, min: number, max: number, label: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new ValidationError(`${label} must be a whole number between ${min} and ${max}.`);
  }
  return value;
}

/** Apply a validated patch to the school's AI policy and return the new policy. */
export function updatePolicy(schoolId: string, patch: Partial<SchoolPolicy>): SchoolPolicy {
  const current = getSchool(schoolId).policy;
  const next: SchoolPolicy = { ...current };

  if (patch.system !== undefined) {
    if (!isSystemId(patch.system)) {
      throw new ValidationError("Unknown school system.");
    }
    next.system = patch.system;
  }
  if (patch.tutorEnabledGrades !== undefined) {
    if (!Array.isArray(patch.tutorEnabledGrades)) {
      throw new ValidationError("Tutor grades must be a list of grade numbers.");
    }
    next.tutorEnabledGrades = [
      ...new Set(patch.tutorEnabledGrades.map((grade) => intInRange(grade, 1, 12, "Grade"))),
    ].sort((a, b) => a - b);
  }
  if (patch.defaultSessionLimitMinutes !== undefined) {
    next.defaultSessionLimitMinutes = intInRange(
      patch.defaultSessionLimitMinutes,
      5,
      60,
      "Session limit",
    );
  }
  if (patch.retentionDays !== undefined) {
    next.retentionDays = intInRange(patch.retentionDays, 30, 3650, "Retention");
  }
  if (patch.safeguardingLeadName !== undefined) {
    if (typeof patch.safeguardingLeadName !== "string" || patch.safeguardingLeadName.trim() === "") {
      throw new ValidationError("A safeguarding lead name is required.");
    }
    next.safeguardingLeadName = patch.safeguardingLeadName.trim();
  }
  if (patch.safeguardingLeadEmail !== undefined) {
    if (typeof patch.safeguardingLeadEmail !== "string" || !patch.safeguardingLeadEmail.includes("@")) {
      throw new ValidationError("A valid safeguarding lead email is required.");
    }
    next.safeguardingLeadEmail = patch.safeguardingLeadEmail.trim();
  }
  if (patch.aiEnabled !== undefined) {
    if (typeof patch.aiEnabled !== "boolean") throw new ValidationError("aiEnabled must be true or false.");
    next.aiEnabled = patch.aiEnabled;
  }
  if (patch.approvedStatement !== undefined) {
    if (typeof patch.approvedStatement !== "string") {
      throw new ValidationError("The approved-use statement must be text.");
    }
    next.approvedStatement = patch.approvedStatement.trim();
  }

  getDb()
    .prepare("UPDATE schools SET policy_json = ? WHERE id = ?")
    .run(JSON.stringify(next), schoolId);
  return next;
}
