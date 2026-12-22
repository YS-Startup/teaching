import { runFeature } from "@/lib/ai/feature-tools";
import type { User } from "@/lib/types";
import { AiFeatureError, audited } from "../core";
import { ownClass, requireTeacher, topicInput } from "./shared";

/**
 * The homeroom teacher's tools: the class meeting, the flag-raising speech,
 * the class rules, the home visit, and the lessons in anti-bullying, mental
 * health, safety, labour, aesthetics and traditional culture that the 2022
 * curriculum standards ask for.
 *
 * Seven of the ten work on a topic the teacher types and take nothing from
 * the database. The other three work on one of the teacher's own classes and
 * add the class's subject, grade, stage and core competencies, worked out by
 * rule. Every one returns a draft for the teacher to check: nothing is
 * saved, published or sent.
 */

/** How long the notes of a topic-only tool may be. */
const NOTES_LIMIT = 2000;

interface TopicOnly {
  topic: string;
  notes: string;
}

/** The topic and notes a teacher typed, trimmed and capped, with the topic required. */
function typed(input: TopicOnly): TopicOnly {
  const topic = input.topic.trim().slice(0, 200);
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的主题。");
  return { topic, notes: input.notes.trim().slice(0, NOTES_LIMIT) };
}

/** 主题班会设计: a class meeting for a topic the teacher names. */
export async function draftClassMeeting(teacher: User, input: TopicOnly) {
  requireTeacher(teacher, "起草主题班会设计");
  const { topic, notes } = typed(input);
  const result = await runFeature("cn_class_meeting", { topic, notes });
  return audited(teacher, "cn_class_meeting", result, topic);
}

/** 国旗下讲话: a short speech for the flag-raising ceremony, with its length worked out. */
export async function draftFlagSpeech(teacher: User, input: TopicOnly) {
  requireTeacher(teacher, "起草国旗下讲话");
  const { topic, notes } = typed(input);
  const result = await runFeature("cn_flag_speech", { topic, notes });
  return audited(teacher, "cn_flag_speech", result, topic);
}

/** 班级公约: the rules a class agrees on, with what follows when one is broken. */
export async function draftClassRules(teacher: User, input: TopicOnly) {
  requireTeacher(teacher, "起草班级公约");
  const { topic, notes } = typed(input);
  const result = await runFeature("cn_class_rules", { topic, notes });
  return audited(teacher, "cn_class_rules", result, topic);
}

/** 家访提纲: what to ask and say when visiting a family at home. */
export async function draftHomeVisitOutline(teacher: User, input: TopicOnly) {
  requireTeacher(teacher, "起草家访提纲");
  const { topic, notes } = typed(input);
  const result = await runFeature("cn_home_visit_outline", { topic, notes });
  return audited(teacher, "cn_home_visit_outline", result, topic);
}

/** 防欺凌教育: a lesson on bullying, with where a student can get help. */
export async function draftBullyingLesson(teacher: User, input: TopicOnly) {
  requireTeacher(teacher, "起草防欺凌教育课");
  const { topic, notes } = typed(input);
  const result = await runFeature("cn_bullying_lesson", { topic, notes });
  return audited(teacher, "cn_bullying_lesson", result, topic);
}

/** 心理健康教育课: a lesson in mental health education. It never diagnoses. */
export async function draftMentalHealthLesson(teacher: User, input: TopicOnly) {
  requireTeacher(teacher, "起草心理健康教育课");
  const { topic, notes } = typed(input);
  const result = await runFeature("cn_mental_health_lesson", { topic, notes });
  return audited(teacher, "cn_mental_health_lesson", result, topic);
}

/** 安全教育课: a lesson on one kind of safety. */
export async function draftSafetyLesson(teacher: User, input: TopicOnly) {
  requireTeacher(teacher, "起草安全教育课");
  const { topic, notes } = typed(input);
  const result = await runFeature("cn_safety_lesson", { topic, notes });
  return audited(teacher, "cn_safety_lesson", result, topic);
}

/** 劳动教育任务: labour tasks for one of the teacher's classes, with their safety notes. */
export async function draftLaborEducation(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草劳动教育任务");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_labor_education", topicInput(cls, input));
  return audited(teacher, "cn_labor_education", result, `${cls.name}：${input.topic.trim().slice(0, 200)}`);
}

/** 美育活动: an activity in aesthetic education for one of the teacher's classes. */
export async function draftAestheticActivity(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草美育活动");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_aesthetic_activity", topicInput(cls, input));
  return audited(teacher, "cn_aesthetic_activity", result, `${cls.name}：${input.topic.trim().slice(0, 200)}`);
}

/** 中华优秀传统文化教育: a theme of traditional culture for one of the teacher's classes. */
export async function draftCultureEducation(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草传统文化教育活动");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_culture_education", topicInput(cls, input));
  return audited(teacher, "cn_culture_education", result, `${cls.name}：${input.topic.trim().slice(0, 200)}`);
}
