import { FEATURES, type FeatureInput, type FeatureOutput, type FeatureToolName } from "./features";
import { run, type ToolOutput } from "./run";

/**
 * The AI features added after the first release, and the runner for every
 * feature. A feature is defined once, in `src/lib/ai/features`: its input and
 * output types, its JSON schema, what the model is asked to do, the check on
 * the model's answer, and the offline provider's answer. This module runs one
 * through the configured provider.
 *
 * Every feature takes structured facts gathered by a service, and returns a
 * structured draft for a person to review. Nothing here reads the database or
 * decides who may see what: the service layer does that.
 *
 * What each feature is given is the minimum it needs: first names, counts and
 * the text the person is already looking at. No email addresses, full names,
 * dates of birth, addresses, attendance records or grades beyond the figures
 * a feature's input type names.
 */

// The schemas have their own module, so a provider can read one without a
// cycle through this file. They are re-exported here with the tools.
export { FEATURE_SCHEMAS } from "./schemas";
export type { FeatureInput, FeatureOutput, FeatureToolName } from "./features";

export type { SessionSummary, SessionSummaryInput } from "./features/session-summary";
export { isSessionSummary } from "./features/session-summary";
export type { AssignmentReport, AssignmentReportInput } from "./features/assignment-report";
export { isAssignmentReport } from "./features/assignment-report";
export type { FeedbackCheck, FeedbackCheckInput } from "./features/feedback-check";
export { isFeedbackCheck, isFeedbackFlag } from "./features/feedback-check";
export type { CheckInDraft, CheckInFact, CheckInInput } from "./features/check-in";
export { isCheckInDraft } from "./features/check-in";
export type { ChildSummary, ChildSummaryInput } from "./features/child-summary";
export { isChildSummary } from "./features/child-summary";
export type { DifferentiatedText, DifferentiateInput } from "./features/differentiate";
export { isDifferentiatedText } from "./features/differentiate";
export type { SupportPlanDraft, SupportPlanInput } from "./features/support-plan";
export { isSupportPlanDraft } from "./features/support-plan";
export type { SessionRecap, SessionRecapInput } from "./features/session-recap";
export { isSessionRecap } from "./features/session-recap";

/**
 * Run one feature with the configured provider. The provider's answer is
 * checked by the feature's own validator; when a configured provider fails,
 * the offline provider answers instead, so the person still gets a draft.
 */
export function runFeature<K extends FeatureToolName>(
  name: K,
  input: FeatureInput<K>,
): Promise<ToolOutput<FeatureOutput<K>>> {
  const feature = FEATURES[name];
  return run(
    name,
    { ...(input as unknown as Record<string, unknown>) },
    feature.validate as (value: unknown) => value is FeatureOutput<K>,
  );
}

/* ------------------------------------------------- the first eight features */

export function draftSessionSummary(input: FeatureInput<"session_summary">) {
  return runFeature("session_summary", input);
}

export function draftAssignmentReport(input: FeatureInput<"assignment_report">) {
  return runFeature("assignment_report", input);
}

export function checkFeedback(input: FeatureInput<"feedback_check">) {
  return runFeature("feedback_check", input);
}

export function draftCheckIn(input: FeatureInput<"check_in">) {
  return runFeature("check_in", input);
}

export function draftChildSummary(input: FeatureInput<"child_summary">) {
  return runFeature("child_summary", input);
}

export function differentiateText(input: FeatureInput<"differentiate">) {
  return runFeature("differentiate", input);
}

export function draftSupportPlan(input: FeatureInput<"support_plan">) {
  return runFeature("support_plan", input);
}

export function draftSessionRecap(input: FeatureInput<"session_recap">) {
  return runFeature("session_recap", input);
}
