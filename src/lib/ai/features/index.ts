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
import * as toolsPrep from "./prep";
import * as toolsHomework from "./homework";
import * as toolsChinese from "./chinese";
import * as toolsStem from "./stem";
import * as toolsEnglish from "./english";
import * as toolsExam from "./exam";
import * as toolsResearch from "./research";
import * as toolsHomeroom from "./homeroom";
import * as toolsHomeSchool from "./home-school";
import * as toolsFamilyEducation from "./family-education";
import * as toolsCompliance from "./compliance";
import * as toolsWellbeing from "./wellbeing";
import * as toolsRegion from "./region";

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
  ...toolsPrep,
  ...toolsHomework,
  ...toolsChinese,
  ...toolsStem,
  ...toolsEnglish,
  ...toolsExam,
  ...toolsResearch,
  ...toolsHomeroom,
  ...toolsHomeSchool,
  ...toolsFamilyEducation,
  ...toolsCompliance,
  ...toolsWellbeing,
  ...toolsRegion,
};

export type FeatureToolName = keyof typeof FEATURES;

/** What a feature is given. */
export type FeatureInput<K extends FeatureToolName> = Parameters<(typeof FEATURES)[K]["demo"]>[0];

/** What a feature returns. */
export type FeatureOutput<K extends FeatureToolName> = ReturnType<(typeof FEATURES)[K]["demo"]>;

/** The names of the tools of the hundred, by area. A studio descriptor must describe each one. */
export const TOOL_FEATURE_NAMES: string[] = [
  ...Object.keys(toolsPrep),
  ...Object.keys(toolsHomework),
  ...Object.keys(toolsChinese),
  ...Object.keys(toolsStem),
  ...Object.keys(toolsEnglish),
  ...Object.keys(toolsExam),
  ...Object.keys(toolsResearch),
  ...Object.keys(toolsHomeroom),
  ...Object.keys(toolsHomeSchool),
  ...Object.keys(toolsFamilyEducation),
  ...Object.keys(toolsCompliance),
  ...Object.keys(toolsWellbeing),
  ...Object.keys(toolsRegion),
];
