import { defineFeature } from "./define";
import { asNumber, asString, hasKeys, isObject, str } from "./shared";

export interface SupportPlanInput {
  gradeLevel: number | null;
  factors: { id: string; label: string; detail: string; weight: number }[];
}

export interface SupportPlanDraft {
  goal: string;
  strategy: string;
  /** How to tell whether the plan is working. */
  checkIn: string;
}

export function isSupportPlanDraft(value: unknown): value is SupportPlanDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["goal", "strategy", "checkIn"]) &&
    str(value.goal) &&
    str(value.strategy) &&
    str(value.checkIn)
  );
}

const PLAN_STEPS: Record<string, { goal: string; strategy: string }> = {
  attendance: {
    goal: "The student attends school on at least 90% of days over the next six weeks.",
    strategy:
      "Call home to ask what is getting in the way; agree one step the family and the school can each take; review in two weeks.",
  },
  completion: {
    goal: "All assigned work is turned in for three weeks.",
    strategy:
      "Check in at the start and end of each lesson; break missing work into smaller parts; tell the family which work is missing.",
  },
  scores: {
    goal: "The student's average on the next three checks is 70% or higher.",
    strategy:
      "Find the specific skill behind the missed items and reteach it in a small group; give quick feedback on one item each lesson.",
  },
  behavior: {
    goal: "The student has a calm start to each lesson for three weeks.",
    strategy:
      "Notice and name what the student does well; agree two clear expectations; check in privately each week.",
  },
};

function factorGroup(id: string): string {
  if (id.includes("absen") || id.includes("attendance")) return "attendance";
  if (id.includes("completion")) return "completion";
  if (id.includes("score")) return "scores";
  if (id.includes("behavior")) return "behavior";
  return "";
}

function demo(p: SupportPlanInput): SupportPlanDraft {
  const factors = Array.isArray(p.factors) ? p.factors : [];
  const weights = new Map<string, number>();
  for (const factor of factors) {
    const group = factorGroup(asString(factor.id));
    if (!group) continue;
    weights.set(group, (weights.get(group) ?? 0) + asNumber(factor.weight, 1));
  }
  const groups = [...weights.entries()].sort((a, b) => b[1] - a[1]).map(([group]) => group);

  if (groups.length === 0) {
    return {
      goal: "The student keeps making steady progress.",
      strategy: "Continue the regular classroom programme and check in at the end of the month.",
      checkIn: "Review attendance, work turned in and the latest check in four weeks.",
    };
  }
  return {
    goal: PLAN_STEPS[groups[0]].goal,
    strategy: groups
      .slice(0, 3)
      .map((group) => PLAN_STEPS[group].strategy)
      .join(" "),
    checkIn: "Review attendance, work turned in and the latest check in two weeks with the family.",
  };
}

export const supportPlan = defineFeature("support_plan", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["goal", "strategy", "checkIn"],
    properties: {
      goal: { type: "string" },
      strategy: { type: "string" },
      checkIn: { type: "string" },
    },
  },
  instruction:
    "Draft a support plan for an educator to review, from the listed early-warning factors. The factors show what the data says, not why; do not guess at causes. Write one measurable goal, a strategy that fits the factors, and how to check whether it is working. Do not mention tier placement or a diagnosis.",
  validate: isSupportPlanDraft,
  demo,
  sample: {
    gradeLevel: 5,
    factors: [
      { id: "chronic_absence", label: "Chronic absence", detail: "Missed 12% of school days.", weight: 3 },
      { id: "low_completion", label: "Work not turned in", detail: "3 of 8 assignments missing.", weight: 2 },
    ],
  },
});
