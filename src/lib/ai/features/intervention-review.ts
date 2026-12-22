import { defineFeature } from "./define";
import { asCount, asNumber, asString, hasKeys, isObject, percent, str, strArray, strings } from "./shared";

/** One window of the record. A null says there is nothing recorded in the window. */
export interface PlanWindow {
  attendanceRate: number | null;
  completionRate: number | null;
  averagePct: number | null;
  /** School days recorded in the window. */
  schoolDays: number;
}

export interface InterventionReviewInput {
  tier: number;
  goal: string;
  strategy: string;
  /** The date the plan started, YYYY-MM-DD. */
  startedOn: string;
  before: PlanWindow;
  after: PlanWindow;
}

export type InterventionReviewStatus = "met" | "not_yet" | "unclear";

export interface InterventionReviewDraft {
  status: InterventionReviewStatus;
  changed: string[];
  note: string;
  questions: string[];
  caution: string;
}

export function isInterventionReviewDraft(value: unknown): value is InterventionReviewDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["status", "changed", "note", "questions", "caution"]) &&
    (value.status === "met" || value.status === "not_yet" || value.status === "unclear") &&
    strArray(value.changed) &&
    str(value.note) &&
    strArray(value.questions) &&
    str(value.caution)
  );
}

function share(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : null;
}

function windowOf(value: unknown): PlanWindow {
  const row = isObject(value) ? value : {};
  return {
    attendanceRate: share(row.attendanceRate),
    completionRate: share(row.completionRate),
    averagePct: share(row.averagePct),
    schoolDays: asCount(row.schoolDays),
  };
}

type Measure = "attendance" | "completion" | "average";

const MEASURES: { key: Measure; label: string; match: RegExp; read: (window: PlanWindow) => number | null }[] = [
  {
    key: "attendance",
    label: "attendance",
    match: /attend|absen|present|every day|school days/i,
    read: (window) => window.attendanceRate,
  },
  {
    key: "completion",
    label: "work completion",
    match: /work|assignment|homework|turn(ed)? in|submit|complet/i,
    read: (window) => window.completionRate,
  },
  {
    key: "average",
    label: "the average score",
    match: /score|grade|average|mark/i,
    read: (window) => window.averagePct,
  },
];

/**
 * Does the goal say the figure should go up? "Raise attendance above 90%"
 * does; "reduce the absence rate to 10%" does not, and a goal about reducing
 * something is not read as a floor to clear.
 */
function readsAsHigher(goal: string): boolean {
  return /\b(raise|increase|improve|above|at least|over|reach|up to)\b/i.test(goal) && !/\b(reduce|lower|decrease|below|under|fewer|less|down to)\b/i.test(goal);
}

/** The figure in the goal, as a share: "above 90%" reads as 0.9. */
function targetIn(goal: string): number | null {
  const match = goal.match(/(\d{1,3})\s*%/);
  if (!match) return null;
  const value = Number(match[1]);
  return value >= 0 && value <= 100 ? value / 100 : null;
}

function line(label: string, before: number | null, after: number | null, daysBefore: number, daysAfter: number): string {
  if (before === null || after === null) {
    return `${label}: no record in one of the two windows, so there is nothing to compare.`;
  }
  return `${label}: ${percent(before)} in the ${daysBefore} school days before the plan and ${percent(after)} in the ${daysAfter} school days since.`;
}

function demo(p: InterventionReviewInput): InterventionReviewDraft {
  const goal = asString(p.goal).trim();
  const before = windowOf(p.before);
  const after = windowOf(p.after);
  const measure = MEASURES.find((entry) => entry.match.test(goal)) ?? null;
  const target = targetIn(goal);

  const changed = [
    line("Attendance", before.attendanceRate, after.attendanceRate, before.schoolDays, after.schoolDays),
    line("Work completion", before.completionRate, after.completionRate, before.schoolDays, after.schoolDays),
    line("Average score", before.averagePct, after.averagePct, before.schoolDays, after.schoolDays),
  ];

  let status: InterventionReviewStatus = "unclear";
  let note: string;
  const afterValue = measure ? measure.read(after) : null;
  const beforeValue = measure ? measure.read(before) : null;

  if (!measure) {
    note =
      "This draft could not tell which figure the goal is about, so it reports what changed and leaves the status open. A person who knows the goal decides.";
  } else if (after.schoolDays < 10 || afterValue === null || beforeValue === null) {
    note =
      after.schoolDays < 10
        ? `Only ${after.schoolDays} school days have been recorded since the plan started, which is too few to compare with the ${before.schoolDays} days before it.`
        : `There is no ${measure.label} record in one of the two windows, so the draft cannot compare them.`;
  } else if (target === null) {
    note = `This draft read the goal as being about ${measure.label}. The goal has no figure in it, so the draft cannot say whether it is met; it reports what changed.`;
  } else if (!readsAsHigher(goal)) {
    note = `This draft read the goal as being about ${measure.label} and found the figure ${Math.round(target * 100)}% in it, but cannot tell whether the goal is for that figure to go up or down. It reports what changed and leaves the status open.`;
  } else {
    status = afterValue >= target ? "met" : "not_yet";
    note = `This draft read the goal as being about ${measure.label} and compared the record since the plan started with the ${Math.round(target * 100)}% in the goal.`;
  }

  const questions = [
    "What does the student say has changed since the plan started?",
    "Is the strategy being carried out as it is written, and by whom?",
    status === "not_yet"
      ? "What is getting in the way of the goal, from the student's and the family's point of view?"
      : "What would the team change in the plan, if anything?",
  ];

  return {
    status,
    changed,
    note,
    questions,
    caution:
      "This draft changes nothing and records no decision. It compares two windows of the record and nothing else, so it cannot say why anything changed. An educator decides whether the plan is working.",
  };
}

export const interventionReview = defineFeature("intervention_review", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["status", "changed", "note", "questions", "caution"],
    properties: {
      status: { type: "string", enum: ["met", "not_yet", "unclear"] },
      changed: strings,
      note: { type: "string" },
      questions: strings,
      caution: { type: "string" },
    },
  },
  instruction:
    "Draft a review of whether a student's support plan is working, by comparing the record in the 30 days before the plan with the record since it started. Say what changed in plain numbers, give a status of met, not yet met or unclear, and say what the draft could not tell. Do not name the student, do not state a cause for a change, do not praise or blame anyone, and do not recommend changing the plan: an educator decides that.",
  validate: isInterventionReviewDraft,
  demo,
  sample: {
    tier: 2,
    goal: "Raise attendance above 90% this term.",
    strategy: "Weekly family check-in and a study buddy in maths.",
    startedOn: "2026-12-01",
    before: { attendanceRate: 0.78, completionRate: 0.6, averagePct: 0.62, schoolDays: 21 },
    after: { attendanceRate: 0.92, completionRate: 0.71, averagePct: 0.64, schoolDays: 14 },
  },
});
