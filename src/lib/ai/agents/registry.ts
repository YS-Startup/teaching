import type { Role } from "@/lib/types";
import type { FeatureToolName } from "../features";

/**
 * What an AI agent is, as data: who may start it, what it works on, what the
 * person types, the drafting tools it may call, and what it may propose.
 *
 * An agent is a bounded run on Pi's agent loop (`core.ts`): the model sees
 * the school's existing drafting tools declared as tools, chooses which to
 * call, checks each draft against rules, and stops with a pack for a person
 * to review. The tools, who may call them and what they are given stay
 * exactly as they are: an agent has no tool of its own and no way to reach
 * data a tool could not already be given.
 *
 * This module is pure. The services in `src/lib/services/ai/agents` gather
 * the facts, call the tools and keep the run.
 */

export type AgentId =
  | "lesson_prep"
  | "assignment_review"
  | "exam_prep"
  | "family_outreach"
  | "student_support"
  | "compliance_pack"
  | "ai_governance"
  | "safety_readiness"
  | "equity_report"
  | "family_support";

/** What an agent works on, chosen above its form. */
export type AgentScope = "class" | "assignment" | "student" | "child" | "school";

/** What a person types to start an agent. */
export type AgentInputName = "topic" | "notes" | "scenario";

/** The kinds of thing an agent may propose. Each one waits for a person to approve it. */
export type ActionKind = "send_class_update" | "save_support_plan" | "create_form_draft";

export interface AgentInputSpec {
  name: AgentInputName;
  required: boolean;
  maxLength: number;
}

export interface AgentToolSpec {
  /** The drafting tool this step calls. */
  tool: FeatureToolName;
  /** A step every run takes. An optional step is taken only when a rule says it fits the run. */
  required: boolean;
  /** Earlier tools whose draft is passed on to this one, so that the step builds on what came before. */
  carry: readonly FeatureToolName[];
}

export interface AgentSpec {
  id: AgentId;
  role: Role;
  scope: AgentScope;
  inputs: readonly AgentInputSpec[];
  /** The tools the agent may call (the offline model takes them in this order). */
  tools: readonly AgentToolSpec[];
  /** The kinds of action the agent may propose when it has finished. */
  proposes: readonly ActionKind[];
}

const topic: AgentInputSpec = { name: "topic", required: true, maxLength: 200 };
const scenario: AgentInputSpec = { name: "scenario", required: true, maxLength: 200 };
const notes: AgentInputSpec = { name: "notes", required: false, maxLength: 1000 };
const requiredNotes: AgentInputSpec = { name: "notes", required: true, maxLength: 1000 };

const step = (tool: FeatureToolName, carry: readonly FeatureToolName[] = []): AgentToolSpec => ({
  tool,
  required: true,
  carry,
});
const optional = (tool: FeatureToolName, carry: readonly FeatureToolName[] = []): AgentToolSpec => ({
  tool,
  required: false,
  carry,
});

/**
 * The ten agents. Five are a teacher's, four a school leader's and one a
 * parent's. There is none for a student: the study partner is the only AI a
 * student talks to, it works inside one space a teacher has set up, and
 * nothing in it is allowed to run on its own.
 */
export const AGENTS = {
  lesson_prep: {
    id: "lesson_prep",
    role: "teacher",
    scope: "class",
    inputs: [topic, notes],
    tools: [
      step("standard_alignment"),
      step("learning_objectives", ["standard_alignment"]),
      step("key_points", ["learning_objectives"]),
      step("lesson_design", ["learning_objectives", "key_points"]),
      step("homework_tiered", ["lesson_design"]),
    ],
    proposes: [],
  },
  assignment_review: {
    id: "assignment_review",
    role: "teacher",
    scope: "assignment",
    inputs: [notes],
    tools: [
      step("score_analysis"),
      step("exam_review", ["score_analysis"]),
      // Taken only when a rule finds a question the class got wrong, with the wrong choices on record.
      optional("wrong_answer_analysis", ["exam_review"]),
      optional("variant_practice", ["wrong_answer_analysis"]),
    ],
    proposes: [],
  },
  exam_prep: {
    id: "exam_prep",
    role: "teacher",
    scope: "class",
    inputs: [topic, notes],
    tools: [
      step("exam_blueprint"),
      step("exam_paper_plan", ["exam_blueprint"]),
      step("exam_prep_plan", ["exam_blueprint", "exam_paper_plan"]),
      step("exam_stress", ["exam_prep_plan"]),
    ],
    proposes: [],
  },
  family_outreach: {
    id: "family_outreach",
    role: "teacher",
    scope: "class",
    inputs: [topic, notes],
    tools: [step("class_update"), step("group_notice", ["class_update"])],
    proposes: ["send_class_update"],
  },
  student_support: {
    id: "student_support",
    role: "teacher",
    scope: "student",
    inputs: [topic, notes],
    tools: [
      step("care_plan"),
      step("family_edu_advice", ["care_plan"]),
      step("parent_talk", ["care_plan", "family_edu_advice"]),
      step("home_visit_outline", ["care_plan"]),
    ],
    proposes: ["save_support_plan"],
  },
  compliance_pack: {
    id: "compliance_pack",
    role: "leader",
    scope: "school",
    inputs: [notes],
    tools: [
      step("privacy_notice"),
      step("guardian_consent", ["privacy_notice"]),
      step("privacy_impact_assessment", ["privacy_notice", "guardian_consent"]),
      step("minor_audit"),
    ],
    proposes: ["create_form_draft"],
  },
  ai_governance: {
    id: "ai_governance",
    role: "leader",
    scope: "school",
    inputs: [notes],
    tools: [
      step("ai_use_rules"),
      step("ai_labeling", ["ai_use_rules"]),
      step("anti_addiction", ["ai_use_rules"]),
      step("data_security"),
    ],
    proposes: [],
  },
  safety_readiness: {
    id: "safety_readiness",
    role: "leader",
    scope: "school",
    inputs: [scenario, notes],
    tools: [step("psych_crisis_plan"), step("emergency_plan"), step("disease_control", ["emergency_plan"])],
    proposes: [],
  },
  equity_report: {
    id: "equity_report",
    role: "leader",
    scope: "school",
    inputs: [requiredNotes],
    tools: [
      step("ai_divide"),
      step("mobile_students_report", ["ai_divide"]),
      step("rural_support", ["ai_divide"]),
      step("school_group_plan"),
    ],
    proposes: [],
  },
  family_support: {
    id: "family_support",
    role: "parent",
    scope: "child",
    inputs: [topic, notes],
    tools: [
      step("homework_coach"),
      step("parent_child_talk", ["homework_coach"]),
      step("sleep_eye_care"),
      // Taken only when what the parent typed is about exams.
      optional("exam_family_support", ["parent_child_talk"]),
    ],
    proposes: [],
  },
} as const satisfies Record<AgentId, AgentSpec>;

/** Every agent, in the order the hub lists them for a role. */
export const AGENT_IDS = Object.keys(AGENTS) as AgentId[];

/** The agent with this id; undefined for anything else, including names every object inherits. */
export function agentSpec(id: unknown): AgentSpec | undefined {
  return typeof id === "string" && Object.hasOwn(AGENTS, id) ? (AGENTS as Record<string, AgentSpec>)[id] : undefined;
}

export function agentsFor(role: Role): AgentSpec[] {
  return AGENT_IDS.map((id) => AGENTS[id] as AgentSpec).filter((agent) => agent.role === role);
}

/** The step of an agent that calls this tool. */
export function toolStep(agent: AgentSpec, tool: string): AgentToolSpec | undefined {
  return agent.tools.find((entry) => entry.tool === tool);
}

/** The most steps a run may take, counting a correction as a step. */
export const MAX_TOOL_STEPS = 8;
/** How many times one tool may be run again to correct a draft that failed a check. */
export const MAX_REPAIRS_PER_TOOL = 1;
/** How many corrections a run may make in all. */
export const MAX_REPAIRS_PER_RUN = 2;
/** How long a run may take before it is closed as timed out. */
export const MAX_RUN_MINUTES = 20;
/** How many runs one person may have unfinished at once. */
export const MAX_OPEN_RUNS = 3;
