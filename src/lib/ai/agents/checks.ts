import { TOOL_FEATURE_NAMES, type FeatureToolName } from "../features";
import { DRAFT_NOTE } from "../features/tool";

/**
 * The checks an agent runs on each draft before it shows it. They are rules,
 * not opinions: a figure the draft states must add up, a draft must say it is
 * a draft. A check that fails is shown to the person as something to look at;
 * one that can be put right by running the tool again is marked `repairable`.
 *
 * The interface words for a check are `agents.check.<id>` in the three
 * dictionaries. The correction note a repair sends to the model is in the
 * language of the school's system, like the drafts themselves.
 */

export interface AgentCheck {
  id: string;
  ok: boolean;
  /** The figures the message is about. */
  vars?: Record<string, string | number>;
  /** A failed check the agent may try to put right by running the tool again. */
  repairable: boolean;
}

const pass = (id: string): AgentCheck => ({ id, ok: true, repairable: false });
const fail = (id: string, vars?: Record<string, string | number>, repairable = false): AgentCheck => ({
  id,
  ok: false,
  vars,
  repairable,
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function number(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function records(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function sum(values: unknown[]): number {
  return values.reduce<number>((total, value) => total + (number(value) ?? 0), 0);
}

/** The marks a paper is designed for. The tools of this area say so in their instructions. */
const PAPER_MARKS = 100;

/**
 * The checks for one draft. `figures` are the values the tool's service
 * worked out by rule and returned beside the draft.
 */
export function checkDraft(
  tool: FeatureToolName,
  data: unknown,
  figures: Record<string, unknown> | undefined,
): AgentCheck[] {
  const checks: AgentCheck[] = [];
  const draft = isRecord(data) ? data : {};

  // Every tool of the hundred ends with a note saying what to check and that the draft is AI-written.
  if (TOOL_FEATURE_NAMES.includes(tool)) {
    const note = draft.checkNote;
    checks.push(typeof note === "string" && note.includes(DRAFT_NOTE) ? pass("draft_note") : fail("draft_note"));
  }

  switch (tool) {
    case "lesson_design": {
      // The service adds up the minutes of the steps; the period's length is worked out by rule.
      const period = number(figures?.periodMinutes);
      const steps = number(figures?.stepMinutes);
      if (period !== null && steps !== null) {
        checks.push(
          steps === period
            ? pass("lesson_minutes")
            : fail("lesson_minutes", { minutes: steps, period }, true),
        );
      }
      break;
    }
    case "exam_blueprint": {
      const total = sum(records(draft.rows).map((row) => row.points));
      if (records(draft.rows).length > 0) {
        checks.push(total === PAPER_MARKS ? pass("blueprint_total") : fail("blueprint_total", { total }, true));
      }
      break;
    }
    case "exam_paper_plan": {
      const sections = records(draft.sections);
      if (sections.length > 0) {
        const minutes = sum(sections.map((row) => row.minutes));
        const exam = number(figures?.examMinutes);
        if (exam !== null) {
          checks.push(minutes === exam ? pass("paper_minutes") : fail("paper_minutes", { minutes, exam }, true));
        }
        const marks = sections.reduce<number>(
          (total, row) => total + (number(row.count) ?? 0) * (number(row.pointsEach) ?? 0),
          0,
        );
        checks.push(marks === PAPER_MARKS ? pass("paper_marks") : fail("paper_marks", { total: marks }, true));
      }
      break;
    }
    case "class_update": {
      const body = isRecord(draft.body) ? draft.body : {};
      const written = (["en", "es", "zh"] as const).every((locale) => (body[locale] ?? "").toString().trim() !== "");
      checks.push(written ? pass("update_languages") : fail("update_languages"));
      break;
    }
    default:
      break;
  }
  return checks;
}

export function failedChecks(checks: readonly AgentCheck[]): AgentCheck[] {
  return checks.filter((check) => !check.ok);
}

export function repairableFailures(checks: readonly AgentCheck[]): AgentCheck[] {
  return checks.filter((check) => !check.ok && check.repairable);
}

/**
 * What a failed check says to the model, in the language of the school's
 * system. The figures are the ones the rule computed, so a correction asks
 * for arithmetic and not for an opinion.
 */
export function checkProblem(check: AgentCheck): string {
  const vars = check.vars ?? {};
  switch (check.id) {
    case "draft_note":
      return "草稿没有带上“AI 草稿，使用前请核对”的说明。";
    case "lesson_minutes":
      return `各环节时间合计为 ${vars.minutes} 分钟，与课时长度 ${vars.period} 分钟不一致。请调整各环节的分钟数，使合计等于 ${vars.period} 分钟。`;
    case "blueprint_total":
      return `各行分值合计为 ${vars.total} 分。请调整各行分值，使合计等于 100 分。`;
    case "paper_minutes":
      return `各部分建议用时合计为 ${vars.minutes} 分钟，与考试时长 ${vars.exam} 分钟不一致。请调整各部分的分钟数，使合计等于 ${vars.exam} 分钟。`;
    case "paper_marks":
      return `各部分题量乘以每题分值的合计为 ${vars.total} 分。请调整题量或每题分值，使合计等于 100 分。`;
    case "update_languages":
      return "近况没有同时用三种语言写好。";
    case "names_removed":
      return "草稿中出现了一名学生或全部学生的姓名，已去掉。草稿中不要写学生的全名。";
    default:
      return "";
  }
}

/**
 * What the agent tells the model when it runs a tool again to correct a
 * draft: the failed checks that can be put right, in the language of the
 * school's system.
 */
export function repairNote(failures: readonly AgentCheck[]): string {
  return failures.map(checkProblem).filter(Boolean).join("");
}
