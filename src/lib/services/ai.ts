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
export * from "./ai/cn/shared";
export * from "./ai/cn/prep";
export * from "./ai/cn/homework";
export * from "./ai/cn/chinese";
export * from "./ai/cn/english";
export * from "./ai/cn/compliance";
export * from "./ai/cn/parent";
export * from "./ai/cn/stem";
export * from "./ai/cn/exam";
export * from "./ai/cn/research";
export * from "./ai/cn/homeroom";
export * from "./ai/cn/family";
export * from "./ai/cn/wellbeing";
export * from "./ai/cn/region";
