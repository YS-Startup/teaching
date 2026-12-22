import { defineFeature } from "./define";
import { asCount, asNumber, asString, hasKeys, isObject, percent, str, strArray, strings, times } from "./shared";

/** How many students sit at one early-warning level. */
export interface EwLevelCount {
  level: string;
  count: number;
}

/** How many flagged students carry one factor, by the factor's label. */
export interface EwFactorCount {
  factor: string;
  count: number;
}

/** The same counts for one grade. */
export interface EwGradeCount {
  grade: number;
  students: number;
  watch: number;
  concern: number;
}

/**
 * Counts only: no student name, no alert excerpt, no cause. `withActivePlan`,
 * `reviewed` and `notReviewed` count flagged students.
 */
export interface EwBriefingInput {
  students: number;
  byLevel: EwLevelCount[];
  byFactor: EwFactorCount[];
  withActivePlan: number;
  reviewed: number;
  notReviewed: number;
  byGrade: EwGradeCount[];
}

export interface EwBriefingDraft {
  headline: string;
  picture: string;
  /** What a person should compare with the last meeting. */
  changes: string[];
  /** What the record is missing. */
  gaps: string[];
  questions: string[];
}

export function isEwBriefingDraft(value: unknown): value is EwBriefingDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["headline", "picture", "changes", "gaps", "questions"]) &&
    str(value.headline) &&
    str(value.picture) &&
    strArray(value.changes) &&
    strArray(value.gaps) &&
    strArray(value.questions)
  );
}

function levelCounts(value: unknown): EwLevelCount[] {
  return Array.isArray(value)
    ? value.filter(isObject).map((row) => ({ level: asString(row.level), count: asCount(row.count) }))
    : [];
}

function factorCounts(value: unknown): EwFactorCount[] {
  return Array.isArray(value)
    ? value.filter(isObject).map((row) => ({ factor: asString(row.factor), count: asCount(row.count) }))
    : [];
}

function gradeCounts(value: unknown): EwGradeCount[] {
  return Array.isArray(value)
    ? value
        .filter(isObject)
        .map((row) => ({
          grade: Math.round(asNumber(row.grade, 0)),
          students: asCount(row.students),
          watch: asCount(row.watch),
          concern: asCount(row.concern),
        }))
    : [];
}

/** "a, b and c" */
function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function demo(p: EwBriefingInput): EwBriefingDraft {
  const students = asCount(p.students);
  const levels = new Map(levelCounts(p.byLevel).map((row) => [row.level, row.count]));
  const watch = levels.get("watch") ?? 0;
  const concern = levels.get("concern") ?? 0;
  const flagged = watch + concern;
  const withPlan = Math.min(asCount(p.withActivePlan), flagged);
  const reviewed = Math.min(asCount(p.reviewed), flagged);
  const notReviewed = Math.min(asCount(p.notReviewed), Math.max(0, flagged - reviewed));
  const factors = factorCounts(p.byFactor)
    .filter((row) => row.factor !== "" && row.count > 0)
    .sort((a, b) => b.count - a.count);
  const grades = gradeCounts(p.byGrade)
    .filter((row) => row.grade > 0)
    .sort((a, b) => b.watch + b.concern - (a.watch + a.concern) || a.grade - b.grade);

  const headline =
    flagged === 0
      ? "No student is flagged in today's counts."
      : `${flagged} of ${students} students are flagged: ${concern} at concern and ${watch} on watch.`;

  const flaggedGrades = grades.filter((row) => row.watch + row.concern > 0);
  const picture = [
    flagged === 0
      ? `All ${students} students are on track today.`
      : `Of ${students} students, ${concern} are at concern and ${watch} are on watch.`,
    factors.length > 0
      ? `The factors carrying the most flags are ${list(
          factors.slice(0, 3).map((row) => `${row.factor} (${times(row.count, "student")})`),
        )}.`
      : "No factor is recorded against a flagged student.",
    `${withPlan} of ${flagged} flagged students have an active support plan, and ${reviewed} have a review recorded.`,
    flaggedGrades.length > 0
      ? `By grade: ${list(
          flaggedGrades
            .slice(0, 4)
            .map((row) => `grade ${row.grade} has ${row.watch + row.concern} of ${row.students} flagged`),
        )}.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const withoutPlan = Math.max(0, flagged - withPlan);
  const gaps: string[] = [];
  if (notReviewed > 0) {
    gaps.push(`${times(notReviewed, "flagged student")} ${notReviewed === 1 ? "has" : "have"} no review recorded.`);
  }
  if (withoutPlan > 0) {
    gaps.push(`${times(withoutPlan, "flagged student")} ${withoutPlan === 1 ? "has" : "have"} no active support plan.`);
  }
  if (gaps.length === 0) {
    gaps.push(
      flagged === 0
        ? "Nothing is flagged, so there is no review or plan to be missing."
        : "Every flagged student has a review recorded and an active support plan.",
    );
  }

  const questions = [
    notReviewed > 0
      ? "Which flagged students without a review will the team look at first, and who will look?"
      : "Is every flag still worth the team's time this week?",
    factors[0] && factors[0].count >= 3
      ? `What is already being done about ${factors[0].factor}, which is flagged for ${times(factors[0].count, "student")}?`
      : "Which factor would the team want to understand better?",
    "What do students and families say that these counts cannot show?",
  ];

  return {
    headline,
    picture,
    changes: [
      "This draft has today's counts only, so it cannot say what has changed since the last meeting.",
      "Put the last briefing beside this one and compare three figures: students at each level, students with an active plan, and students with no review.",
    ],
    gaps,
    questions,
  };
}

export const ewBriefing = defineFeature("ew_briefing", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["headline", "picture", "changes", "gaps", "questions"],
    properties: {
      headline: { type: "string" },
      picture: { type: "string" },
      changes: strings,
      gaps: strings,
      questions: strings,
    },
  },
  instruction:
    "Draft a short briefing for a school's weekly early-warning team meeting, from counts only. Write a headline that says how many students are flagged, a picture in a few sentences, what a person should compare with the last meeting, the gaps in the record and three questions for the team. Use only the counts given. Do not name a student, do not state a cause, do not say what a factor means about a student or a group, and do not claim that anything has improved or got worse: the payload holds one day's counts and no earlier ones.",
  validate: isEwBriefingDraft,
  demo,
  sample: {
    students: 24,
    byLevel: [
      { level: "on_track", count: 15 },
      { level: "watch", count: 6 },
      { level: "concern", count: 3 },
    ],
    byFactor: [
      { factor: "Chronic absence", count: 3 },
      { factor: "Work not turned in", count: 4 },
      { factor: "Scores below 70%", count: 5 },
    ],
    withActivePlan: 2,
    reviewed: 4,
    notReviewed: 5,
    byGrade: [
      { grade: 4, students: 6, watch: 2, concern: 1 },
      { grade: 5, students: 6, watch: 1, concern: 0 },
      { grade: 6, students: 6, watch: 2, concern: 1 },
      { grade: 7, students: 6, watch: 1, concern: 1 },
    ],
  },
});
