import { defineFeature } from "./define";
import { asCount, asNumber, asString, hasKeys, isObject, str, strArray, strings, times } from "./shared";

export interface SafetyCount {
  label: string;
  count: number;
}

export interface SafetyGradeCount {
  grade: number;
  count: number;
}

/** Counts only: no excerpt, no student name, no note a person wrote. */
export interface SafetyPatternsInput {
  periodDays: number;
  total: number;
  byCategory: SafetyCount[];
  bySeverity: SafetyCount[];
  byStatus: SafetyCount[];
  byGrade: SafetyGradeCount[];
  bySpace: SafetyCount[];
  /** High-severity alerts still open after more than one school day. */
  highOpenOverOneDay: number;
}

export interface SafetyPatternsDraft {
  overview: string;
  patterns: { pattern: string; detail: string }[];
  questions: string[];
  whatToCheck: string[];
  caution: string;
}

export function isSafetyPatternsDraft(value: unknown): value is SafetyPatternsDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["overview", "patterns", "questions", "whatToCheck", "caution"]) &&
    str(value.overview) &&
    Array.isArray(value.patterns) &&
    value.patterns.every(
      (entry) =>
        isObject(entry) && hasKeys(entry, ["pattern", "detail"]) && str(entry.pattern) && str(entry.detail),
    ) &&
    strArray(value.questions) &&
    strArray(value.whatToCheck) &&
    str(value.caution)
  );
}

function counts(value: unknown): SafetyCount[] {
  return Array.isArray(value)
    ? value
        .filter(isObject)
        .map((row) => ({ label: asString(row.label), count: asCount(row.count) }))
        .filter((row) => row.label !== "" && row.count > 0)
    : [];
}

function gradeCounts(value: unknown): SafetyGradeCount[] {
  return Array.isArray(value)
    ? value
        .filter(isObject)
        .map((row) => ({ grade: Math.round(asNumber(row.grade, 0)), count: asCount(row.count) }))
        .filter((row) => row.grade > 0 && row.count > 0)
    : [];
}

function countOf(rows: SafetyCount[], label: string): number {
  return rows.filter((row) => row.label === label).reduce((sum, row) => sum + row.count, 0);
}

function plain(label: string): string {
  return label.replace(/_/g, " ");
}

function demo(p: SafetyPatternsInput): SafetyPatternsDraft {
  const periodDays = asCount(p.periodDays) || 30;
  const total = asCount(p.total);
  const categories = counts(p.byCategory).sort((a, b) => b.count - a.count);
  const severities = counts(p.bySeverity);
  const statuses = counts(p.byStatus);
  const grades = gradeCounts(p.byGrade).sort((a, b) => b.count - a.count || a.grade - b.grade);
  const spaces = counts(p.bySpace).sort((a, b) => b.count - a.count);
  const overdue = asCount(p.highOpenOverOneDay);

  const high = countOf(severities, "high");
  const low = countOf(severities, "low");
  const open = countOf(statuses, "open");
  const acknowledged = countOf(statuses, "acknowledged");
  const resolved = countOf(statuses, "resolved");

  if (total === 0) {
    return {
      overview: `No safety alert was raised in the last ${periodDays} days.`,
      patterns: [
        {
          pattern: "Nothing to compare",
          detail: "With no alert in the period there is no pattern to describe. An earlier month with alerts is the only thing to compare with.",
        },
      ],
      questions: [
        "Was the safety check running for the whole period?",
        "When did the school last see an alert, and what was it?",
      ],
      whatToCheck: [
        "Whether every space was switched on and the safety check was running.",
        "Whether the period is unusually quiet compared with the months before it.",
      ],
      caution:
        "No alert in a period is not evidence that nothing happened. It says only that the check raised nothing.",
    };
  }

  const overview =
    `In the last ${periodDays} days the safety check raised ${times(total, "alert")}: ${high} high severity and ${low} low severity. ` +
    `${open} ${open === 1 ? "is" : "are"} open, ${acknowledged} acknowledged and ${resolved} resolved.`;

  const patterns: { pattern: string; detail: string }[] = [];
  // A pattern needs enough alerts to mean anything. With fewer than ten, the counts are read as they are
  // and the draft says so, rather than calling one category or one grade "most" on a handful.
  const enough = total >= 10;
  const concentrates = (count: number) => enough && count > total / 2;
  if (categories[0] && concentrates(categories[0].count)) {
    patterns.push({
      pattern: "One category carries most of the alerts",
      detail: `${plain(categories[0].label)} accounts for ${categories[0].count} of ${total} alerts. This is a count of the category only; what was written is not in this draft.`,
    });
  } else if (categories[0]) {
    patterns.push({
      pattern: "There are too few alerts to compare categories",
      detail: `${plain(categories[0].label)} has the most, ${categories[0].count} of ${total} alerts. With fewer than ten alerts, a difference between categories does not mean anything on its own.`,
    });
  }
  if (categories.length > 1) {
    patterns.push({
      pattern: "The alerts are spread across categories",
      detail: `${categories.length} categories appear: ${categories
        .slice(0, 5)
        .map((row) => `${plain(row.label)} (${row.count})`)
        .join(", ")}.`,
    });
  }
  if (high > 0) {
    patterns.push({
      pattern: "High-severity alerts are in the period",
      detail: `${high} of ${total} alerts are high severity, and ${overdue} of those have been open for more than one school day.`,
    });
  }
  if (open > 0) {
    patterns.push({
      pattern: "Some alerts are still open",
      detail: `${open} of ${total} alerts have not been acknowledged or resolved.`,
    });
  }
  if (grades[0] && concentrates(grades[0].count)) {
    patterns.push({
      pattern: "The alerts sit in particular grades",
      detail: `Grade ${grades[0].grade} has ${grades[0].count} of ${total} alerts${
        grades.length > 1 ? `; the next is grade ${grades[1].grade} with ${grades[1].count}` : ""
      }.`,
    });
  } else if (grades[0]) {
    patterns.push({
      pattern: "There are too few alerts to compare grades",
      detail: `Grade ${grades[0].grade} has the most, ${grades[0].count} of ${total} alerts. With fewer than ten alerts, a difference between grades does not mean anything on its own.`,
    });
  }
  if (spaces[0] && concentrates(spaces[0].count)) {
    patterns.push({
      pattern: "The alerts sit in particular spaces",
      detail: `The space "${spaces[0].label}" has ${spaces[0].count} of ${total} alerts. A space's topic and settings may be worth a look.`,
    });
  } else if (spaces[0]) {
    patterns.push({
      pattern: "There are too few alerts to compare spaces",
      detail: `The space "${spaces[0].label}" has the most, ${spaces[0].count} of ${total} alerts. With fewer than ten alerts, a difference between spaces does not mean anything on its own.`,
    });
  }

  const questions = [
    "What do the open alerts have in common that these counts cannot show?",
    overdue > 0
      ? "Who is looking at the high-severity alerts that have been open for more than a school day?"
      : "Is anyone waiting on a person before an alert can be closed?",
    spaces[0]
      ? `Does anything about the space "${spaces[0].label}" need to change, or is it simply the busiest space?`
      : "Do the alerts come from one space's settings, or from the topics being studied?",
  ];

  return {
    overview,
    patterns,
    questions,
    whatToCheck: [
      "Whether the alerts in one category come from one space's settings, or from the topic being studied.",
      "Whether the same category appears in earlier months.",
      "Whether each open alert has a person who owns it.",
    ],
    caution:
      "These are counts. No excerpt and no student name is in this draft, so it cannot say what a student wrote or meant, and it cannot say why an alert was raised. The safeguarding team reads the alerts themselves.",
  };
}

export const safetyPatterns = defineFeature("safety_patterns", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["overview", "patterns", "questions", "whatToCheck", "caution"],
    properties: {
      overview: { type: "string" },
      patterns: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["pattern", "detail"],
          properties: { pattern: { type: "string" }, detail: { type: "string" } },
        },
      },
      questions: strings,
      whatToCheck: strings,
      caution: { type: "string" },
    },
  },
  instruction:
    "Describe the patterns in a school's safety alerts for the safeguarding team, from counts only. Give an overview, the patterns you can see in the counts, the questions the team should ask, and what to check. Do not quote an alert, do not name or describe a student, do not state a cause, and do not say what an alert means about a student. Where a count is small, say so rather than reading a trend into it.",
  validate: isSafetyPatternsDraft,
  demo,
  sample: {
    periodDays: 30,
    total: 4,
    byCategory: [
      { label: "self_harm", count: 1 },
      { label: "personal_information", count: 1 },
      { label: "distress", count: 1 },
      { label: "off_task", count: 1 },
    ],
    bySeverity: [
      { label: "high", count: 1 },
      { label: "low", count: 3 },
    ],
    byStatus: [
      { label: "open", count: 2 },
      { label: "acknowledged", count: 1 },
      { label: "resolved", count: 1 },
    ],
    byGrade: [
      { grade: 5, count: 2 },
      { grade: 6, count: 2 },
    ],
    bySpace: [{ label: "Fractions practice", count: 1 }],
    highOpenOverOneDay: 0,
  },
});
