import { AGENT_IDS, AGENTS } from "./agents/registry";
import type { Role } from "@/lib/types";
import * as assessment from "./features/assessment";
import * as classroom from "./features/classroom";
import * as family from "./features/family";
import * as leader from "./features/leader";
import * as parent from "./features/parent";
import * as planning from "./features/planning";
import * as student from "./features/student";
import * as toolsPrep from "./features/prep";
import * as toolsHomework from "./features/homework";
import * as toolsChinese from "./features/chinese";
import * as toolsStem from "./features/stem";
import * as toolsEnglish from "./features/english";
import * as toolsExam from "./features/exam";
import * as toolsResearch from "./features/research";
import * as toolsHomeroom from "./features/homeroom";
import * as toolsHomeSchool from "./features/home-school";
import * as toolsFamilyEducation from "./features/family-education";
import * as toolsCompliance from "./features/compliance";
import * as toolsWellbeing from "./features/wellbeing";
import * as toolsRegion from "./features/region";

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
  "coach_poetry",
  "coach_essay",
  "coach_wrong_answer",
  "coach_speaking",
  "coach_hanzi",
  "coach_review_plan",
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
 * The tools of the hundred, by area. A teacher area holds the tools of one part of
 * a teacher's work; the leader areas hold the tools of a leader's.
 */
const TOOLS_TEACHER: DirectoryEntry[] = [
  ...area(toolsPrep, ["teacher"]),
  ...area(toolsHomework, ["teacher"]),
  ...area(toolsChinese, ["teacher"]),
  ...area(toolsStem, ["teacher"]),
  ...area(toolsEnglish, ["teacher"]),
  ...area(toolsExam, ["teacher"]),
  ...area(toolsResearch, ["teacher"]),
  ...area(toolsHomeroom, ["teacher"]),
  ...area(toolsHomeSchool, ["teacher"]),
];
const TOOLS_FAMILY_EDUCATION: DirectoryEntry[] = area(toolsFamilyEducation, ["parent"]);
const TOOLS_LEADER: DirectoryEntry[] = [
  ...area(toolsCompliance, ["leader"]),
  ...area(toolsWellbeing, ["leader"]),
  ...area(toolsRegion, ["leader"]),
];

/** A feature that runs on a built-in tool rather than a tool of its own. */
const ON_BUILT_IN: DirectoryEntry[] = [{ feature: "feedback_translation", roles: ["parent"] }];

/** Roles a feature reaches beyond the area it is filed under. */
const EXTRA_ROLES: Record<string, Role[]> = {
  thread_summary: ["teacher"],
};

/** The ten agents, each for the role that may start it. */
const AGENT_ENTRIES: DirectoryEntry[] = AGENT_IDS.map((id) => ({ feature: `agent_${id}`, roles: [AGENTS[id].role] }));

export const FEATURE_DIRECTORY: DirectoryEntry[] = [
  ...BUILT_IN,
  ...STUDENT,
  ...PLANNING,
  ...ASSESSMENT,
  ...CLASSROOM,
  ...FAMILY,
  ...PARENT,
  ...LEADER,
  ...TOOLS_TEACHER,
  ...TOOLS_FAMILY_EDUCATION,
  ...TOOLS_LEADER,
  ...COACH,
  ...ON_BUILT_IN,
  ...AGENT_ENTRIES,
].map((entry) => ({ feature: entry.feature, roles: [...new Set([...entry.roles, ...(EXTRA_ROLES[entry.feature] ?? [])])] }));

/**
 * Every value the `feature` column of the audit log can hold. The agents
 * themselves (agent_lesson_prep, …) are a catalogue entry for the AI features
 * page only: the log records an agent's start, its tools, its finish and its
 * actions, never the agent's own name as a feature.
 */
export const AUDIT_FEATURES: string[] = [
  ...FEATURE_DIRECTORY.filter((entry) => !/^agent_/.test(entry.feature)).map((entry) => entry.feature),
  "policy",
  "draft_rating",
  "agent_start",
  "agent_finish",
  "agent_action",
];

/**
 * The names some features were first registered under. The tools of the
 * hundred lost their `cn_` prefix, and three were given a fuller name, when
 * they became part of one product. The audit log keeps the name a row was
 * written with, so a row is read under the name its feature has now.
 */
const EARLIER_NAMES: Record<string, string> = {
  cn_pipia: "privacy_impact_assessment",
  cn_zzpj_comment: "holistic_comment",
  cn_migrant_report: "mobile_students_report",
};

const KNOWN_FEATURES = new Set<string>(AUDIT_FEATURES);

/** The name a feature has now, for a row written under an earlier name. A name nothing is registered under is returned as it is. */
export function currentFeatureName(feature: string): string {
  if (Object.hasOwn(EARLIER_NAMES, feature)) return EARLIER_NAMES[feature];
  if (feature.startsWith("cn_")) {
    const plain = feature.slice(3);
    if (KNOWN_FEATURES.has(plain)) return plain;
  }
  return feature;
}

/** Every name a feature has been written to the audit log under: the one it has now, and any earlier one. */
export function storedFeatureNames(feature: string): string[] {
  const earlier = Object.keys(EARLIER_NAMES).filter((name) => EARLIER_NAMES[name] === feature);
  return [feature, `cn_${feature}`, ...earlier];
}
