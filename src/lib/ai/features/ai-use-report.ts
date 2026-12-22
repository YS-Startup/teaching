import { defineFeature } from "./define";
import { asCount, asNumber, asString, hasKeys, isObject, str, strArray, strings, times } from "./shared";

/** Study-partner use by one grade. */
export interface AiUseByGrade {
  grade: number;
  sessions: number;
  minutes: number;
  students: number;
}

/** AI actions recorded in the audit log for one feature. */
export interface AiUseAction {
  feature: string;
  count: number;
  ok: number;
  fallback: number;
}

/** Safety alerts of one category and severity. */
export interface AiUseAlert {
  category: string;
  severity: string;
  count: number;
}

export interface AiUsePolicy {
  aiEnabled: boolean;
  tutorGrades: number[];
  sessionLimitMinutes: number;
  retentionDays: number;
  hasApprovedStatement: boolean;
}

/** Counts and settings only: no student name, no alert excerpt. */
export interface AiUseReportInput {
  periodDays: number;
  sessions: number;
  minutes: number;
  students: number;
  byGrade: AiUseByGrade[];
  actions: AiUseAction[];
  alerts: AiUseAlert[];
  policy: AiUsePolicy;
  approvedTools: number;
}

export interface AiUseReportDraft {
  title: string;
  sections: { heading: string; body: string }[];
  whatToReview: string[];
}

export function isAiUseReportDraft(value: unknown): value is AiUseReportDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "sections", "whatToReview"]) &&
    str(value.title) &&
    Array.isArray(value.sections) &&
    value.sections.every(
      (section) =>
        isObject(section) && hasKeys(section, ["heading", "body"]) && str(section.heading) && str(section.body),
    ) &&
    strArray(value.whatToReview)
  );
}

function objectRows(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isObject) : [];
}

function gradeRows(value: unknown): AiUseByGrade[] {
  return objectRows(value).map((row) => ({
    grade: Math.round(asNumber(row.grade, 0)),
    sessions: asCount(row.sessions),
    minutes: asCount(row.minutes),
    students: asCount(row.students),
  }));
}

function actionRows(value: unknown): AiUseAction[] {
  return objectRows(value).map((row) => ({
    feature: asString(row.feature),
    count: asCount(row.count),
    ok: asCount(row.ok),
    fallback: asCount(row.fallback),
  }));
}

function alertRows(value: unknown): AiUseAlert[] {
  return objectRows(value).map((row) => ({
    category: asString(row.category),
    severity: asString(row.severity),
    count: asCount(row.count),
  }));
}

function policyOf(value: unknown): AiUsePolicy {
  const row = isObject(value) ? value : {};
  return {
    aiEnabled: row.aiEnabled === true,
    tutorGrades: Array.isArray(row.tutorGrades)
      ? row.tutorGrades.map((grade) => Math.round(asNumber(grade, 0))).filter((grade) => grade > 0)
      : [],
    sessionLimitMinutes: asCount(row.sessionLimitMinutes),
    retentionDays: asCount(row.retentionDays),
    hasApprovedStatement: row.hasApprovedStatement === true,
  };
}

/** "a, b and c" */
function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function demo(p: AiUseReportInput): AiUseReportDraft {
  const periodDays = asCount(p.periodDays) || 30;
  const sessions = asCount(p.sessions);
  const minutes = asCount(p.minutes);
  const students = asCount(p.students);
  const grades = gradeRows(p.byGrade)
    .filter((row) => row.grade > 0 && row.sessions > 0)
    .sort((a, b) => a.grade - b.grade);
  const actions = actionRows(p.actions)
    .filter((row) => row.feature !== "" && row.count > 0)
    .sort((a, b) => b.count - a.count);
  const alerts = alertRows(p.alerts).filter((row) => row.count > 0);
  const policy = policyOf(p.policy);
  const approvedTools = asCount(p.approvedTools);

  const actionCount = actions.reduce((sum, row) => sum + row.count, 0);
  const fallbackCount = actions.reduce((sum, row) => sum + row.fallback, 0);
  const alertCount = alerts.reduce((sum, row) => sum + row.count, 0);
  const highAlerts = alerts.filter((row) => row.severity === "high").reduce((sum, row) => sum + row.count, 0);
  const lowAlerts = alerts.filter((row) => row.severity === "low").reduce((sum, row) => sum + row.count, 0);

  const useBody = [
    `In the last ${periodDays} days, ${times(sessions, "study-partner session")} ${
      sessions === 1 ? "was" : "were"
    } started by ${times(students, "student")}, for ${times(minutes, "minute")} in all.`,
    grades.length > 0
      ? `By grade: ${list(
          grades.map((row) => `grade ${row.grade}, ${times(row.sessions, "session")} and ${times(row.minutes, "minute")} from ${times(row.students, "student")}`),
        )}.`
      : "No grade recorded a session in the period.",
  ].join(" ");

  const auditBody =
    actionCount === 0
      ? "The audit log holds no AI action for the period."
      : [
          `The audit log holds ${times(actionCount, "AI action")}: ${list(
            actions.slice(0, 6).map((row) => `${row.feature} (${row.count})`),
          )}.`,
          fallbackCount > 0
            ? `${times(fallbackCount, "action")} ${fallbackCount === 1 ? "was" : "were"} answered by the offline provider after the configured provider failed.`
            : "Every action was answered by the configured provider.",
        ].join(" ");

  const alertBody =
    alertCount === 0
      ? "The safety check raised no alert in the period."
      : [
          `The safety check raised ${times(alertCount, "alert")}: ${highAlerts} high severity and ${lowAlerts} low severity.`,
          `By category: ${list(
            alerts
              .slice()
              .sort((a, b) => b.count - a.count)
              .map((row) => `${row.category.replace(/_/g, " ")} (${row.count} ${row.severity})`),
          )}.`,
        ].join(" ");

  const policyBody = [
    policy.aiEnabled
      ? `AI is switched on for ${policy.tutorGrades.length > 0 ? `grades ${list(policy.tutorGrades.map((grade) => String(grade)))}` : "no grade listed"}.`
      : "AI is switched off in the school's policy.",
    policy.sessionLimitMinutes > 0
      ? `A session is limited to ${times(policy.sessionLimitMinutes, "minute")}, and transcripts are kept for ${times(policy.retentionDays, "day")}.`
      : "The policy sets no session limit.",
    policy.hasApprovedStatement
      ? "The school has published an approved-use statement for families."
      : "The school has not yet published an approved-use statement for families.",
  ].join(" ");

  const whatToReview: string[] = [];
  if (fallbackCount > 0) {
    whatToReview.push(
      `${times(fallbackCount, "action")} fell back to the offline provider; check why the configured provider failed.`,
    );
  }
  if (highAlerts > 0) {
    whatToReview.push("The period holds a high-severity alert. The safeguarding team decides what it means.");
  }
  if (!policy.hasApprovedStatement) {
    whatToReview.push("There is no approved-use statement, so families have nothing to read about AI use.");
  }
  if (!policy.aiEnabled && sessions > 0) {
    whatToReview.push("The policy has AI switched off, and sessions were still recorded; check the settings.");
  }
  if (actionCount === 0 && sessions > 0) {
    whatToReview.push("Sessions were recorded but the audit log holds no action; check that logging is working.");
  }
  whatToReview.push("Check every figure against the audit log and the dashboard before this goes to the board.");

  return {
    title: `AI use report: the last ${periodDays} days`,
    sections: [
      { heading: "How the study partner was used", body: useBody },
      { heading: "What the audit log shows", body: auditBody },
      { heading: "Safety alerts", body: alertBody },
      { heading: "How the policy is set", body: policyBody },
      {
        heading: "The tool inventory",
        body:
          approvedTools > 0
            ? `The school has approved ${times(approvedTools, "tool")} on its inventory.`
            : "The school has no approved tool on its inventory.",
      },
    ],
    whatToReview,
  };
}

export const aiUseReport = defineFeature("ai_use_report", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "sections", "whatToReview"],
    properties: {
      title: { type: "string" },
      sections: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["heading", "body"],
          properties: { heading: { type: "string" }, body: { type: "string" } },
        },
      },
      whatToReview: strings,
    },
  },
  instruction:
    "Write a one-page report for a school board on how the school's AI tools were used in the period: how the study partner was used, what the audit log shows, what safety alerts arose, how the policy is set, and what a person should review before it is published. Use only the counts and settings given. Do not name a student, do not quote an alert, do not state a cause and do not claim that the school's use of AI is good or bad.",
  validate: isAiUseReportDraft,
  demo,
  sample: {
    periodDays: 30,
    sessions: 12,
    minutes: 165,
    students: 8,
    byGrade: [
      { grade: 5, sessions: 5, minutes: 62, students: 3 },
      { grade: 6, sessions: 4, minutes: 58, students: 3 },
      { grade: 7, sessions: 3, minutes: 45, students: 2 },
    ],
    actions: [
      { feature: "tutor", count: 40, ok: 40, fallback: 0 },
      { feature: "session_summary", count: 6, ok: 5, fallback: 1 },
      { feature: "exit_ticket", count: 4, ok: 4, fallback: 0 },
    ],
    alerts: [
      { category: "self_harm", severity: "high", count: 1 },
      { category: "distress", severity: "low", count: 1 },
      { category: "off_task", severity: "low", count: 2 },
    ],
    policy: {
      aiEnabled: true,
      tutorGrades: [4, 5, 6, 7],
      sessionLimitMinutes: 20,
      retentionDays: 365,
      hasApprovedStatement: true,
    },
    approvedTools: 1,
  },
});
