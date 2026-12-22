import type { Locale } from "@/lib/types";

/**
 * The stages a school system is divided into. Every system BrightPath
 * supports maps its grades onto these three; the names a system gives them
 * are its own.
 */
export type Stage = "primary" | "junior" | "senior";

/** What a question prints, for the estimate of how long it takes. */
export interface QuestionLoad {
  type: string;
  prompt: string;
  points: number;
  options?: string[];
}

/** The tool areas a system has content for, by the role they are for. Plain data, so a page can pass it to a client component. */
export interface SystemAreas {
  teacher: readonly string[];
  parent: readonly string[];
  leader: readonly string[];
}

/**
 * A school system: the facts about how a school system works that the tools
 * state by rule rather than leave a model to guess. Everything is plain data
 * and pure functions: no database, no model.
 *
 * The tools are written against this interface, not against any one country.
 * A school runs on one system, chosen in its policy; the areas of tools its
 * pages offer, the facts the tools state and the language their content is
 * written in all follow from it.
 */
export interface SchoolSystem {
  id: string;
  /** The system's name in each interface language. */
  name: Record<Locale, string>;
  /** The language the system's tools draft in: the prompts and offline answers a system ships with are written in it. */
  language: Locale;
  /** The stage a grade belongs to. */
  stageOf(gradeLevel: number): Stage;
  /** The stage's name in the system's language. */
  stageName(stage: Stage): string;
  /** How long one class period is, in minutes. */
  periodMinutes(stage: Stage): number;
  /** The subject's name in the system's language. A name the system does not hold is returned as it is. */
  subjectName(subject: string): string;
  /** The competencies the system's curriculum standards name for a subject and stage; empty when it names none. */
  competencies(subject: string, stage: Stage): string[];
  /** The limit on written homework, in minutes a day for all subjects together; null where none is set. */
  homeworkCapMinutes(gradeLevel: number): number | null;
  /** The homework limit in words, for a note beside a draft. */
  homeworkCapRule(gradeLevel: number): string;
  /** Hours of sleep a night the system asks schools to help students reach. */
  sleepHours(stage: Stage): number;
  /** What the system's rules say a student at a stage may do with a generative tool, in one sentence. */
  aiUseStageRule(stage: Stage): string;
  /** How long one question should take a student in the grade, in minutes. An estimate for planning, not a measurement. */
  estimateQuestionMinutes(question: QuestionLoad, gradeLevel: number): number;
  /**
   * The tool areas the system has content for, by the role they are for. The navigation, the hubs and the
   * area pages offer a school these areas; an endpoint is not gated by area.
   */
  areas: SystemAreas;
}
