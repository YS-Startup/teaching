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
