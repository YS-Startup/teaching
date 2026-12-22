import { runFeature } from "@/lib/ai/feature-tools";
import { sleepHours, stageOf } from "@/lib/domain/china";
import type { User } from "@/lib/types";
import { audited } from "../core";
import { ownChild, requireParent } from "./shared";

/**
 * 家庭作业辅导: how a parent can help with homework without doing it for
 * the child. Shown to the family at once, labelled as written by AI and not
 * a teacher's report, because it restates only what the family can already
 * see. Nothing is saved.
 */
export async function draftHomeworkCoach(parent: User, input: { studentId: string; notes: string }) {
  requireParent(parent);
  const child = ownChild(parent, input.studentId);
  const result = await runFeature("cn_homework_coach", {
    childFirstName: child.firstName,
    gradeLevel: child.gradeLevel,
    stage: child.stage,
    capMinutes: child.capMinutes,
    work: child.work,
    feedback: child.feedback,
    notes: input.notes.trim().slice(0, 1000),
  });
  return audited(parent, "cn_homework_coach", result, child.firstName);
}

/**
 * 电子产品使用约定: a family agreement on screens. Shown to the family at
 * once, labelled as written by AI and not a teacher's report. Nothing is
 * saved.
 */
export async function draftScreenTimePact(parent: User, input: { studentId: string; notes: string }) {
  requireParent(parent);
  const child = ownChild(parent, input.studentId);
  const result = await runFeature("cn_screen_time_pact", {
    childFirstName: child.firstName,
    gradeLevel: child.gradeLevel,
    stage: child.stage,
    notes: input.notes.trim().slice(0, 1000),
  });
  return audited(parent, "cn_screen_time_pact", result, child.firstName);
}

/**
 * 睡眠与护眼: a daily routine for the child. The hours of sleep come from
 * the Ministry's sleep-management notice by rule and are returned beside the
 * draft, so the bedtime in the draft is arithmetic a person can check.
 */
export async function draftSleepEyeCare(parent: User, input: { studentId: string; notes: string }) {
  requireParent(parent);
  const child = ownChild(parent, input.studentId);
  const hours = sleepHours(stageOf(Math.max(1, child.gradeLevel)));
  const result = await runFeature("cn_sleep_eye_care", {
    childFirstName: child.firstName,
    gradeLevel: child.gradeLevel,
    stage: child.stage,
    sleepHours: hours,
    notes: input.notes.trim().slice(0, 1000),
  });
  const output = audited(parent, "cn_sleep_eye_care", result, child.firstName);
  return { ...output, figures: { sleepHours: hours } };
}

/**
 * 亲子沟通: what to say to the child about the topic the parent typed.
 * Shown to the family at once, labelled as written by AI and not a teacher's
 * report. Nothing is saved.
 */
export async function draftParentChildTalk(parent: User, input: { studentId: string; topic: string; notes: string }) {
  requireParent(parent);
  const child = ownChild(parent, input.studentId);
  const result = await runFeature("cn_parent_child_talk", {
    childFirstName: child.firstName,
    gradeLevel: child.gradeLevel,
    stage: child.stage,
    topic: input.topic.trim(),
    notes: input.notes.trim().slice(0, 1000),
  });
  return audited(parent, "cn_parent_child_talk", result, child.firstName);
}

/**
 * 备考期家庭支持: how a family can carry the child through exam season.
 * Shown to the family at once, labelled as written by AI and not a teacher's
 * report. Nothing is saved.
 */
export async function draftExamFamilySupport(parent: User, input: { studentId: string; notes: string }) {
  requireParent(parent);
  const child = ownChild(parent, input.studentId);
  const result = await runFeature("cn_exam_family_support", {
    childFirstName: child.firstName,
    gradeLevel: child.gradeLevel,
    stage: child.stage,
    notes: input.notes.trim().slice(0, 1000),
  });
  return audited(parent, "cn_exam_family_support", result, child.firstName);
}

/**
 * 监护人责任清单: the duties of a guardian under the Family Education
 * Promotion Law, named in words. Shown to the family at once, labelled as
 * written by AI and not a teacher's report. Nothing is saved.
 */
export async function draftFamilyEduDuties(parent: User, input: { studentId: string; notes: string }) {
  requireParent(parent);
  const child = ownChild(parent, input.studentId);
  const result = await runFeature("cn_family_edu_duties", {
    childFirstName: child.firstName,
    gradeLevel: child.gradeLevel,
    stage: child.stage,
    notes: input.notes.trim().slice(0, 1000),
  });
  return audited(parent, "cn_family_edu_duties", result, child.firstName);
}
