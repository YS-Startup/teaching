import { defineFeature } from "./define";
import { asCount, asNumber, asString, hasKeys, isObject, percent, str, strArray, strings } from "./shared";

/**
 * One program group, by counts and rates only. `flagged` is the number of
 * students on watch or concern; `reviewedNoAction` is how many of those have a
 * review recorded that decided no action.
 */
export interface EquityGroupFacts {
  group: string;
  students: number;
  flagged: number;
  chronicAbsenceRate: number;
  watchOrConcernRate: number;
  reviewedNoAction: number;
  flaggedReviewedNoActionRate: number;
}

export interface EquityQuestionsInput {
  groups: EquityGroupFacts[];
}

export interface EquityQuestionsDraft {
  /** Each one states a number and the group it belongs to. */
  observations: string[];
  questions: string[];
  whatToCheck: string[];
  caution: string;
}

export function isEquityQuestionsDraft(value: unknown): value is EquityQuestionsDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["observations", "questions", "whatToCheck", "caution"]) &&
    strArray(value.observations) &&
    strArray(value.questions) &&
    strArray(value.whatToCheck) &&
    str(value.caution)
  );
}

function rate(value: unknown): number {
  const number = asNumber(value, 0);
  return Math.min(1, Math.max(0, number));
}

function groups(value: unknown): EquityGroupFacts[] {
  return Array.isArray(value)
    ? value.filter(isObject).map((row) => ({
        group: asString(row.group),
        students: asCount(row.students),
        flagged: asCount(row.flagged),
        chronicAbsenceRate: rate(row.chronicAbsenceRate),
        watchOrConcernRate: rate(row.watchOrConcernRate),
        reviewedNoAction: asCount(row.reviewedNoAction),
        flaggedReviewedNoActionRate: rate(row.flaggedReviewedNoActionRate),
      }))
    : [];
}

function demo(p: EquityQuestionsInput): EquityQuestionsDraft {
  const rows = groups(p.groups).filter((row) => row.group !== "");
  const all = rows.find((row) => row.group.toLowerCase() === "all students") ?? null;

  const observations = rows.map(
    (row) =>
      `${row.group}: ${row.students} students; ${percent(row.chronicAbsenceRate)} chronically absent; ` +
      `${percent(row.watchOrConcernRate)} on watch or concern; ${row.reviewedNoAction} of ${row.flagged} flagged students ` +
      "reviewed with no action.",
  );

  // A difference is stated as two numbers, each with its group. Nothing says
  // why the numbers differ, and nothing calls a group better or worse.
  const questions: string[] = [];
  for (const row of rows) {
    if (!all || row === all) continue;
    const absenceGap = Math.abs(row.chronicAbsenceRate - all.chronicAbsenceRate);
    const flagGap = Math.abs(row.watchOrConcernRate - all.watchOrConcernRate);
    const reviewGap = Math.abs(row.flaggedReviewedNoActionRate - all.flaggedReviewedNoActionRate);
    if (absenceGap < 0.05 && flagGap < 0.05 && reviewGap < 0.1) continue;
    const parts: string[] = [];
    if (absenceGap >= 0.05) {
      parts.push(`chronic absence is ${percent(row.chronicAbsenceRate)} for ${row.group} and ${percent(all.chronicAbsenceRate)} for all students`);
    }
    if (flagGap >= 0.05) {
      parts.push(`watch or concern is ${percent(row.watchOrConcernRate)} for ${row.group} and ${percent(all.watchOrConcernRate)} for all students`);
    }
    if (reviewGap >= 0.1) {
      parts.push(
        `a review with no action is ${percent(row.flaggedReviewedNoActionRate)} of flagged students in ${row.group} and ${percent(all.flaggedReviewedNoActionRate)} of all flagged students`,
      );
    }
    observations.push(`For comparison: ${parts.join("; ")}.`);
    questions.push(`What would the team need to check to understand the difference between ${row.group} and all students?`);
  }

  if (rows.length === 0) {
    observations.push("No group counts were given, so there is nothing to observe.");
  }

  questions.push(
    "Is every group counted the same way, and is any group missing from these counts?",
    "Are flags in every group reviewed with the same steps, and is the reason recorded in the same words?",
    "What do students and families say that these counts cannot show?",
  );

  return {
    observations,
    questions,
    whatToCheck: [
      "Whether the groups are made up of the same grades and classes. The counts do not show this.",
      "Whether the attendance and review records are complete for every group. The counts do not show missing records.",
      "How many students each group has. A rate on a small group moves a great deal when one or two students change.",
    ],
    caution:
      "These are counts from the record. They do not explain why the numbers differ, and nothing here says that any group is doing better or worse. A team that knows the students should read them before acting.",
  };
}

export const equityQuestions = defineFeature("equity_questions", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["observations", "questions", "whatToCheck", "caution"],
    properties: {
      observations: strings,
      questions: strings,
      whatToCheck: strings,
      caution: { type: "string" },
    },
  },
  instruction:
    "Draft the questions a school team should ask about differences between program groups, from counts and rates only. Every observation states a number and the group it belongs to. Do not state a cause, do not judge a group, do not call a group better or worse, and do not say what a difference means about the students in a group. Where two groups differ, state both numbers and ask what the team would need to check.",
  validate: isEquityQuestionsDraft,
  demo,
  sample: {
    groups: [
      {
        group: "All students",
        students: 24,
        flagged: 9,
        chronicAbsenceRate: 0.125,
        watchOrConcernRate: 0.375,
        reviewedNoAction: 1,
        flaggedReviewedNoActionRate: 0.111,
      },
      {
        group: "English learners",
        students: 6,
        flagged: 3,
        chronicAbsenceRate: 0.167,
        watchOrConcernRate: 0.5,
        reviewedNoAction: 1,
        flaggedReviewedNoActionRate: 0.333,
      },
      {
        group: "Free or reduced-price meals",
        students: 7,
        flagged: 4,
        chronicAbsenceRate: 0.286,
        watchOrConcernRate: 0.571,
        reviewedNoAction: 1,
        flaggedReviewedNoActionRate: 0.25,
      },
      {
        group: "Special education",
        students: 3,
        flagged: 2,
        chronicAbsenceRate: 0.333,
        watchOrConcernRate: 0.667,
        reviewedNoAction: 0,
        flaggedReviewedNoActionRate: 0,
      },
    ],
  },
});
