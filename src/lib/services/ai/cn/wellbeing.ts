import { runFeature } from "@/lib/ai/feature-tools";
import type { User } from "@/lib/types";
import { AiFeatureError, audited } from "../core";
import { LIMITS, alertSummary, requireLeader, schoolFacts } from "./shared";

/**
 * 安全与健康: the drafts a school leader asks for when something has to be
 * planned for safety and health. Each one checks that the person is a
 * leader, gathers the school's own name and, where the draft needs them,
 * counts only — no student, no alert excerpt, no note. Nothing is saved,
 * published or sent.
 */

/** 突发事件应急预案 */
export async function draftEmergencyPlan(actor: User, input: { scenario: string; notes: string }) {
  requireLeader(actor, "起草突发事件应急预案");
  const school = schoolFacts(actor);
  const scenario = input.scenario.trim();
  if (scenario.length < 2) throw new AiFeatureError("invalid", "请选择或填写突发事件类型。");
  const result = await runFeature("cn_emergency_plan", {
    schoolName: school.name,
    scenario: scenario.slice(0, LIMITS.topic),
    notes: input.notes.trim().slice(0, LIMITS.notes),
  });
  return audited(actor, "cn_emergency_plan", result, scenario);
}

/** 食品安全与营养 */
export async function draftFoodSafety(actor: User, input: { menu: string }) {
  requireLeader(actor, "审阅食品安全与营养");
  const school = schoolFacts(actor);
  const menu = input.menu.trim();
  if (menu.length < 4) throw new AiFeatureError("invalid", "请填写菜单或具体问题，至少 4 个字。");
  const result = await runFeature("cn_food_safety", {
    schoolName: school.name,
    menu: menu.slice(0, LIMITS.text),
  });
  return audited(actor, "cn_food_safety", result, school.name);
}

/** 传染病防控 */
export async function draftDiseaseControl(actor: User, input: { scenario: string; notes: string }) {
  requireLeader(actor, "起草传染病防控方案");
  const school = schoolFacts(actor);
  const scenario = input.scenario.trim();
  if (scenario.length < 2) throw new AiFeatureError("invalid", "请填写疾病或具体情况，至少 2 个字。");
  const result = await runFeature("cn_disease_control", {
    schoolName: school.name,
    scenario: scenario.slice(0, LIMITS.topic),
    notes: input.notes.trim().slice(0, LIMITS.notes),
  });
  return audited(actor, "cn_disease_control", result, scenario);
}

/** 心理危机干预预案 */
export async function draftPsychCrisisPlan(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草心理危机干预预案");
  const school = schoolFacts(actor);
  const alerts = alertSummary(actor.schoolId, school.since);
  const result = await runFeature("cn_psych_crisis_plan", {
    schoolName: school.name,
    periodDays: school.periodDays,
    alerts,
    notes: input.notes.trim().slice(0, LIMITS.notes),
  });
  const output = audited(actor, "cn_psych_crisis_plan", result, school.name);
  return {
    ...output,
    figures: {
      alertTotal: alerts.total,
      alertHigh: alerts.high,
      alertUnresolved: alerts.unresolved,
    },
  };
}
