import type { Role } from "@/lib/types";
import * as assessment from "./features/assessment";
import * as classroom from "./features/classroom";
import * as family from "./features/family";
import * as leader from "./features/leader";
import * as parent from "./features/parent";
import * as planning from "./features/planning";
import * as student from "./features/student";

/**
 * Who each AI feature is for. The AI features page lists them by role, and
 * the governance page offers them as filters on the audit log.
 *
 * A coaching turn is not a tool: it runs through the study partner's own
 * provider call, inside the guardrails the teacher set, so it has no entry in
 * the feature registry.
 */
export const COACH_FEATURES = [
  "self_explain",
  "rephrase",
  "word_help",
  "session_reflection",
  "stuck_starter",
] as const;

export interface DirectoryEntry {
  feature: string;
  roles: Role[];
}

const BUILT_IN: DirectoryEntry[] = [
  { feature: "tutor", roles: ["student", "teacher", "parent", "leader"] },
  { feature: "lesson_plan", roles: ["teacher"] },
  { feature: "quiz", roles: ["teacher"] },
  { feature: "feedback", roles: ["teacher"] },
  { feature: "improve_message", roles: ["teacher", "parent", "leader"] },
  { feature: "translate", roles: ["teacher", "parent", "leader"] },
  { feature: "explain", roles: ["parent"] },
  { feature: "announcement", roles: ["leader"] },
  { feature: "session_summary", roles: ["teacher", "leader"] },
  { feature: "assignment_report", roles: ["teacher"] },
  { feature: "feedback_check", roles: ["teacher"] },
  { feature: "check_in", roles: ["teacher"] },
  { feature: "child_summary", roles: ["parent"] },
  { feature: "differentiate", roles: ["teacher"] },
  { feature: "support_plan", roles: ["leader", "teacher"] },
  { feature: "session_recap", roles: ["student"] },
];

const STUDENT: DirectoryEntry[] = Object.keys(student).map((feature) => ({ feature, roles: ["student"] }));
const PLANNING: DirectoryEntry[] = Object.keys(planning).map((feature) => ({ feature, roles: ["teacher"] }));
const ASSESSMENT: DirectoryEntry[] = Object.keys(assessment).map((feature) => ({ feature, roles: ["teacher"] }));
const CLASSROOM: DirectoryEntry[] = Object.keys(classroom).map((feature) => ({ feature, roles: ["teacher"] }));
const FAMILY: DirectoryEntry[] = Object.keys(family).map((feature) => ({ feature, roles: ["teacher", "leader"] }));
const PARENT: DirectoryEntry[] = Object.keys(parent).map((feature) => ({ feature, roles: ["parent"] }));
const LEADER: DirectoryEntry[] = Object.keys(leader).map((feature) => ({ feature, roles: ["leader"] }));

const COACH: DirectoryEntry[] = COACH_FEATURES.map((feature) => ({
  feature,
  roles: feature === "stuck_starter" ? (["student", "teacher"] as Role[]) : (["student"] as Role[]),
}));

/** A feature that runs on a built-in tool rather than a tool of its own. */
const ON_BUILT_IN: DirectoryEntry[] = [{ feature: "feedback_translation", roles: ["parent"] }];

/** Roles a feature reaches beyond the area it is filed under. */
const EXTRA_ROLES: Record<string, Role[]> = {
  thread_summary: ["teacher"],
};

export const FEATURE_DIRECTORY: DirectoryEntry[] = [
  ...BUILT_IN,
  ...STUDENT,
  ...PLANNING,
  ...ASSESSMENT,
  ...CLASSROOM,
  ...FAMILY,
  ...PARENT,
  ...LEADER,
  ...COACH,
  ...ON_BUILT_IN,
].map((entry) => ({ feature: entry.feature, roles: [...new Set([...entry.roles, ...(EXTRA_ROLES[entry.feature] ?? [])])] }));

/** Every value the `feature` column of the audit log can hold. */
export const AUDIT_FEATURES: string[] = [
  ...FEATURE_DIRECTORY.map((entry) => entry.feature),
  "policy",
  "draft_rating",
];
