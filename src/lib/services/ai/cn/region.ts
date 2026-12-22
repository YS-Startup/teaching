import { runFeature } from "@/lib/ai/feature-tools";
import type { User } from "@/lib/types";
import { AiFeatureError, audited } from "../core";
import { LIMITS, consentSummary, requireLeader, schoolFacts, schoolUsage } from "./shared";

/**
 * 区域与公平: the drafts a school leader asks for about the school's place
 * in its district — the group it leads, the rural schools it supports, who
 * its own tools reach, and the children who move or stay behind. Each one
 * checks that the person is a leader, and sends the school's own name and,
 * where the draft needs them, counts only. Nothing is saved or sent.
 */

/** What the platform holds about whether a student is a migrant child or left behind: nothing. */
const PLATFORM_HAS_NO_MIGRANT_DATA = "平台不保存学生是否为随迁子女或留守儿童的信息，也没有可以推断这一身份的数据。";

/** 集团化办学帮扶 */
export async function draftSchoolGroupPlan(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草集团化办学帮扶计划");
  const school = schoolFacts(actor);
  const notes = input.notes.trim();
  if (notes.length < 4) throw new AiFeatureError("invalid", "请填写集团内学校的情况，至少 4 个字。");
  const result = await runFeature("cn_school_group_plan", {
    schoolName: school.name,
    notes: notes.slice(0, LIMITS.notes),
  });
  return audited(actor, "cn_school_group_plan", result, school.name);
}

/** 乡村教育支持 */
export async function draftRuralSupport(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草乡村教育支持方案");
  const school = schoolFacts(actor);
  const notes = input.notes.trim();
  if (notes.length < 4) throw new AiFeatureError("invalid", "请填写乡村学校和支持工作的情况，至少 4 个字。");
  const result = await runFeature("cn_rural_support", {
    schoolName: school.name,
    notes: notes.slice(0, LIMITS.notes),
  });
  return audited(actor, "cn_rural_support", result, school.name);
}

/** 数字鸿沟评估 */
export async function draftAiDivide(actor: User, input: { notes: string }) {
  requireLeader(actor, "评估数字鸿沟");
  const school = schoolFacts(actor);
  const usage = schoolUsage(actor.schoolId, school.since);
  const consent = consentSummary(actor.schoolId);
  const result = await runFeature("cn_ai_divide", {
    schoolName: school.name,
    periodDays: school.periodDays,
    usage,
    consent,
    notes: input.notes.trim().slice(0, LIMITS.notes),
  });
  const output = audited(actor, "cn_ai_divide", result, school.name);
  return {
    ...output,
    figures: {
      sessions: usage.sessions,
      students: usage.students,
      minutes: usage.minutes,
      studentsInSchool: consent.students,
      granted: consent.granted,
      revoked: consent.revoked,
      none: consent.none,
    },
  };
}

/** 随迁子女与留守儿童专项 */
export async function draftMigrantReport(actor: User, input: { notes: string }) {
  requireLeader(actor, "起草随迁子女与留守儿童专项报告");
  const school = schoolFacts(actor);
  const notes = input.notes.trim();
  if (notes.length < 4) throw new AiFeatureError("invalid", "请填写学校掌握的情况，至少 4 个字。");
  const result = await runFeature("cn_migrant_report", {
    schoolName: school.name,
    platformNote: PLATFORM_HAS_NO_MIGRANT_DATA,
    notes: notes.slice(0, LIMITS.notes),
  });
  return audited(actor, "cn_migrant_report", result, school.name);
}
