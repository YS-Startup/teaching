import { assignmentReport } from "./assignment-report";
import { checkIn } from "./check-in";
import { childSummary } from "./child-summary";
import { differentiate } from "./differentiate";
import { feedbackCheck } from "./feedback-check";
import { sessionRecap } from "./session-recap";
import { sessionSummary } from "./session-summary";
import { supportPlan } from "./support-plan";
import * as assessment from "./assessment";
import * as classroom from "./classroom";
import * as family from "./family";
import * as leader from "./leader";
import * as parent from "./parent";
import * as planning from "./planning";
import * as student from "./student";

/**
 * Every AI feature a provider can run as a tool. Each area barrel lists the
 * features of one area; a feature file holds the tool's input and output
 * types, its JSON schema, what the model is asked to do, the check on the
 * model's answer, and the offline provider's answer.
 *
 * This module is pure: nothing here imports a provider or the runner.
 * `src/lib/ai/feature-tools.ts` runs one of these through the configured
 * provider.
 */
export const FEATURES = {
  session_summary: sessionSummary,
  assignment_report: assignmentReport,
  feedback_check: feedbackCheck,
  check_in: checkIn,
  child_summary: childSummary,
  differentiate: differentiate,
  support_plan: supportPlan,
  session_recap: sessionRecap,
  ...student,
  ...planning,
  ...assessment,
  ...classroom,
  ...family,
  ...parent,
  ...leader,
};

export type FeatureToolName = keyof typeof FEATURES;

/** What a feature is given. */
export type FeatureInput<K extends FeatureToolName> = Parameters<(typeof FEATURES)[K]["demo"]>[0];

/** What a feature returns. */
export type FeatureOutput<K extends FeatureToolName> = ReturnType<(typeof FEATURES)[K]["demo"]>;
