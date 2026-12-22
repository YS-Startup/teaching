/**
 * Use-case functions for the AI features, by area. Each one checks who may
 * ask, gathers the smallest set of facts the feature needs, runs the feature,
 * and writes the audit row. Pages and API routes call these; nothing here is
 * reachable without a signed-in user and a relationship to the student.
 */
export * from "./ai/core";
export * from "./ai/tutor";
export * from "./ai/student";
export * from "./ai/teacher-planning";
export * from "./ai/teacher-assessment";
export * from "./ai/teacher-classroom";
export * from "./ai/teacher-family";
export * from "./ai/parent";
export * from "./ai/leader";
export * from "./ai/tools/shared";
export * from "./ai/tools/prep";
export * from "./ai/tools/homework";
export * from "./ai/tools/chinese";
export * from "./ai/tools/english";
export * from "./ai/tools/compliance";
export * from "./ai/tools/family-education";
export * from "./ai/tools/stem";
export * from "./ai/tools/exam";
export * from "./ai/tools/research";
export * from "./ai/tools/homeroom";
export * from "./ai/tools/home-school";
export * from "./ai/tools/wellbeing";
export * from "./ai/tools/region";
