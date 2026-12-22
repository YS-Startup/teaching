import type { Role } from "@/lib/types";
import * as assessment from "./features/assessment";
import * as classroom from "./features/classroom";
import * as family from "./features/family";
import * as leader from "./features/leader";
import * as parent from "./features/parent";
import * as planning from "./features/planning";
import * as student from "./features/student";
import * as cnPrep from "./features/cn/prep";
import * as cnHomework from "./features/cn/homework";
import * as cnChinese from "./features/cn/chinese";
import * as cnStem from "./features/cn/stem";
import * as cnEnglish from "./features/cn/english";
import * as cnExam from "./features/cn/exam";
import * as cnResearch from "./features/cn/research";
import * as cnHomeroom from "./features/cn/homeroom";
import * as cnFamily from "./features/cn/family";
import * as cnParent from "./features/cn/parent";
import * as cnCompliance from "./features/cn/compliance";
import * as cnWellbeing from "./features/cn/wellbeing";
import * as cnRegion from "./features/cn/region";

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
  "cn_coach_poetry",
  "cn_coach_essay",
  "cn_coach_wrong_answer",
  "cn_coach_speaking",
  "cn_coach_hanzi",
  "cn_coach_review_plan",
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

const area = (features: object, roles: Role[]): DirectoryEntry[] =>
  Object.keys(features).map((feature) => ({ feature, roles }));

/**
 * The China features, by area. A teacher area holds the tools of one part of
 * a teacher's work; the leader areas hold the tools of a leader's.
 */
const CN_TEACHER: DirectoryEntry[] = [
  ...area(cnPrep, ["teacher"]),
  ...area(cnHomework, ["teacher"]),
  ...area(cnChinese, ["teacher"]),
  ...area(cnStem, ["teacher"]),
  ...area(cnEnglish, ["teacher"]),
  ...area(cnExam, ["teacher"]),
  ...area(cnResearch, ["teacher"]),
  ...area(cnHomeroom, ["teacher"]),
  ...area(cnFamily, ["teacher"]),
];
const CN_PARENT: DirectoryEntry[] = area(cnParent, ["parent"]);
const CN_LEADER: DirectoryEntry[] = [
  ...area(cnCompliance, ["leader"]),
  ...area(cnWellbeing, ["leader"]),
  ...area(cnRegion, ["leader"]),
];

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
  ...CN_TEACHER,
  ...CN_PARENT,
  ...CN_LEADER,
  ...COACH,
  ...ON_BUILT_IN,
].map((entry) => ({ feature: entry.feature, roles: [...new Set([...entry.roles, ...(EXTRA_ROLES[entry.feature] ?? [])])] }));

/** Every value the `feature` column of the audit log can hold. */
export const AUDIT_FEATURES: string[] = [
  ...FEATURE_DIRECTORY.map((entry) => entry.feature),
  "policy",
  "draft_rating",
];
