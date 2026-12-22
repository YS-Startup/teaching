import { runFeature } from "@/lib/ai/feature-tools";
import { periodMinutes as periodMinutesOf, type Stage } from "@/lib/domain/china";
import type { User } from "@/lib/types";
import { audited } from "../core";
import { ownClass, requireTeacher, topicInput } from "./shared";

/**
 * 课标对齐: what the curriculum standards ask of a topic, for one of the
 * teacher's classes. Shown to the teacher; nothing is saved or published.
 */
export async function draftStandardAlignment(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草课标对齐说明");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_standard_alignment", topicInput(cls, input));
  return audited(teacher, "cn_standard_alignment", result, cls.subject);
}

/** 大单元整体设计: the plan for a unit on a theme. Nothing is saved or published. */
export async function draftUnitDesign(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草大单元整体设计");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_unit_design", topicInput(cls, input));
  return audited(teacher, "cn_unit_design", result, cls.subject);
}

/**
 * 课时教学设计: one lesson, timed. The length of the period is worked out
 * by rule from the stage and returned beside the draft, so the teacher sees
 * the figure the timed steps add up to. Nothing is saved or published.
 */
export async function draftLessonDesign(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草课时教学设计");
  const cls = ownClass(teacher, input.classId);
  const periodMinutes = periodMinutesOf(cls.stage);
  const result = await runFeature("cn_lesson_design", { ...topicInput(cls, input), periodMinutes });
  // The steps are the model's; their total is worked out here, so a draft whose steps do not add
  // up to the period says so beside the figure.
  const stepMinutes = result.data.steps.reduce((sum, step) => sum + (Number.isFinite(step.minutes) ? step.minutes : 0), 0);
  const data =
    stepMinutes === periodMinutes
      ? result.data
      : {
          ...result.data,
          checkNote: `${result.data.checkNote}各环节时间合计为 ${stepMinutes} 分钟，与课时长度 ${periodMinutes} 分钟不一致，请调整后再使用。`,
        };
  const output = audited(teacher, "cn_lesson_design", result, cls.subject);
  return { ...output, data, figures: { periodMinutes, stepMinutes } };
}

/** 学习目标与评价标准: objectives with the competency, the criteria and the check. Nothing is saved or published. */
export async function draftLearningObjectives(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草学习目标与评价标准");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_learning_objectives", topicInput(cls, input));
  return audited(teacher, "cn_learning_objectives", result, cls.subject);
}

/** 重难点突破: the key points, the difficulties and the errors to expect. Nothing is saved or published. */
export async function draftKeyPoints(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草重难点突破方案");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_key_points", topicInput(cls, input));
  return audited(teacher, "cn_key_points", result, cls.subject);
}

/** 情境与驱动任务: the situation, the driving questions and the task chain. Nothing is saved or published. */
export async function draftSituationalTask(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草情境与驱动任务");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_situational_task", topicInput(cls, input));
  return audited(teacher, "cn_situational_task", result, cls.subject);
}

/** How many periods a cross-subject topic takes in a stage, by rule: two in primary, three in junior secondary, four in senior. */
function crossSubjectPeriods(stage: Stage): number {
  return stage === "primary" ? 2 : stage === "junior" ? 3 : 4;
}

/**
 * 跨学科主题学习: a theme carried by other subjects beside the class's own.
 * The number of periods is worked out by rule from the stage and returned
 * beside the draft. Nothing is saved or published.
 */
export async function draftInterdisciplinary(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草跨学科主题学习方案");
  const cls = ownClass(teacher, input.classId);
  const periods = crossSubjectPeriods(cls.stage);
  const result = await runFeature("cn_interdisciplinary", { ...topicInput(cls, input), periods });
  const output = audited(teacher, "cn_interdisciplinary", result, cls.subject);
  return { ...output, figures: { periods } };
}

/** 实验探究设计: an inquiry a class can run, with its safety notes. Nothing is saved or published. */
export async function draftInquiryLab(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草实验探究设计");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_inquiry_lab", topicInput(cls, input));
  return audited(teacher, "cn_inquiry_lab", result, cls.subject);
}

/** 教学反思: a reflection on a lesson, from the teacher's notes of what happened. Nothing is saved or published. */
export async function draftLessonReflection(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草教学反思");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_lesson_reflection", topicInput(cls, input));
  return audited(teacher, "cn_lesson_reflection", result, cls.subject);
}
