import { runFeature } from "@/lib/ai/feature-tools";
import type { User } from "@/lib/types";
import { AiFeatureError, audited } from "../core";
import { requireTeacher } from "./shared";

/**
 * The documents of a school's teaching-research group and of a
 * teacher's professional life: the minutes of a collective preparation
 * meeting, the record of a lesson observed, a small research topic, a title
 * statement, the professional-ethics self-check and the AI literacy
 * self-assessment.
 *
 * All six work from a topic and the notes the teacher typed, and from nothing
 * else: no class, no student, nothing from the database. The drafts are shown
 * to the teacher; nothing is saved, published or sent.
 */

/** How long a piece of text from a request may be in this area. */
const LIMITS = { topic: 200, notes: 2000 } as const;

interface ResearchInput {
  topic: string;
  notes: string;
}

/** The topic and the notes, trimmed and capped; `record` names what the notes must hold when they are required. */
function researchInput(input: ResearchInput, record?: string): ResearchInput {
  const topic = input.topic.trim().slice(0, LIMITS.topic);
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的主题。");
  const notes = input.notes.trim().slice(0, LIMITS.notes);
  if (record && !notes) throw new AiFeatureError("invalid", `请填写${record}。`);
  return { topic, notes };
}

/** 集体备课纪要: the minutes of a collective preparation meeting, from the record of the discussion. */
export async function draftCollectivePrep(teacher: User, input: ResearchInput) {
  requireTeacher(teacher, "起草集体备课纪要");
  const { topic, notes } = researchInput(input);
  const result = await runFeature("collective_prep", { topic, notes });
  return audited(teacher, "collective_prep", result, topic);
}

/** 听评课记录: the record of a lesson observed, from the observer's notes. */
export async function draftLessonObservation(teacher: User, input: ResearchInput) {
  requireTeacher(teacher, "起草听评课记录");
  const { topic, notes } = researchInput(input);
  const result = await runFeature("lesson_observation", { topic, notes });
  return audited(teacher, "lesson_observation", result, topic);
}

/** 小课题研究方案: the plan for a small classroom research topic, from the background the teacher typed. */
export async function draftResearchTopic(teacher: User, input: ResearchInput) {
  requireTeacher(teacher, "起草小课题研究方案");
  const { topic, notes } = researchInput(input, "课题背景");
  const result = await runFeature("research_topic", { topic, notes });
  return audited(teacher, "research_topic", result, topic);
}

/** 职称述职报告: the statement for a title or post, from the teacher's own facts. */
export async function draftTitleStatement(teacher: User, input: ResearchInput) {
  requireTeacher(teacher, "起草职称述职报告");
  const { topic, notes } = researchInput(input, "本人工作的事实");
  const result = await runFeature("title_statement", { topic, notes });
  return audited(teacher, "title_statement", result, topic);
}

/** 师德师风自查: the professional-ethics self-check, from what the teacher says they do. */
export async function draftEthicsPrompt(teacher: User, input: ResearchInput) {
  requireTeacher(teacher, "起草师德师风自查清单");
  const { topic, notes } = researchInput(input, "对照师德要求的实际情况");
  const result = await runFeature("ethics_prompt", { topic, notes });
  return audited(teacher, "ethics_prompt", result, topic);
}

/** 教师AI素养自评: the AI literacy self-assessment, from how the teacher uses digital and AI tools now. */
export async function draftTeacherAiLiteracy(teacher: User, input: ResearchInput) {
  requireTeacher(teacher, "起草 AI 素养自评");
  const { topic, notes } = researchInput(input, "目前使用数字工具和人工智能工具的情况");
  const result = await runFeature("teacher_ai_literacy", { topic, notes });
  return audited(teacher, "teacher_ai_literacy", result, topic);
}
