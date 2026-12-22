import { cnK12 } from "./cn-k12";
import type { SchoolSystem } from "./types";

export type { QuestionLoad, SchoolSystem, Stage, SystemAreas } from "./types";

/** Every school system BrightPath ships, by id. */
export const SCHOOL_SYSTEMS: Record<string, SchoolSystem> = { [cnK12.id]: cnK12 };

/** The system a school runs on when its policy names none, or names one that is not shipped. */
export const DEFAULT_SYSTEM_ID = cnK12.id;

export function isSystemId(value: unknown): value is string {
  // An own property only: "toString" and "constructor" are not school systems.
  return typeof value === "string" && Object.hasOwn(SCHOOL_SYSTEMS, value);
}

/** The system with this id, or the default when the id is unknown. */
export function getSystem(id: unknown): SchoolSystem {
  return isSystemId(id) ? SCHOOL_SYSTEMS[id] : SCHOOL_SYSTEMS[DEFAULT_SYSTEM_ID];
}

export function listSystems(): SchoolSystem[] {
  return Object.values(SCHOOL_SYSTEMS);
}
