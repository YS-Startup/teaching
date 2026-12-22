import { runFeature } from "@/lib/ai/feature-tools";
import type { User } from "@/lib/types";
import { audited } from "../core";
import { ownClass, questionInput, requireTeacher, topicInput } from "./shared";

/**
 * The maths and science tools of the China features, for one of the teacher's
 * own classes. Every one returns a draft for the teacher to check: nothing is
 * saved, published or sent, and no student's name reaches a provider.
 */

/** What the audit log records: the topic or question, clipped so a long paste does not fill the row. */
function summaryOf(text: string): string {
  const one = text.replace(/\s+/g, " ").trim();
  return one.length > 60 ? `${one.slice(0, 60)}…` : one;
}

/** 一题多解: several solutions to one question, with the methods they use. */
export async function draftMathSolutions(
  teacher: User,
  input: { classId: string; question: string; wrongAnswers: string; notes: string },
) {
  requireTeacher(teacher, "起草一题多解");
  const cls = ownClass(teacher, input.classId);
  const facts = questionInput(cls, input);
  const result = await runFeature("cn_math_solutions", facts);
  return audited(teacher, "cn_math_solutions", result, summaryOf(facts.question));
}

/** 数学建模与综合实践: a modelling project on a topic, with its steps, product and criteria. */
export async function draftMathModeling(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草数学建模活动");
  const cls = ownClass(teacher, input.classId);
  const facts = topicInput(cls, input);
  const result = await runFeature("cn_math_modeling", facts);
  return audited(teacher, "cn_math_modeling", result, summaryOf(facts.topic));
}

/** 知识结构梳理: the outline of a topic, how its concepts relate, examples and confusable pairs. */
export async function draftConceptMap(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "梳理知识结构");
  const cls = ownClass(teacher, input.classId);
  const facts = topicInput(cls, input);
  const result = await runFeature("cn_concept_map", facts);
  return audited(teacher, "cn_concept_map", result, summaryOf(facts.topic));
}

/** 公式定理卡片: one card per formula or theorem of a topic, with its conditions and an example. */
export async function draftFormulaCards(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "制作公式定理卡片");
  const cls = ownClass(teacher, input.classId);
  const facts = topicInput(cls, input);
  const result = await runFeature("cn_formula_cards", facts);
  return audited(teacher, "cn_formula_cards", result, summaryOf(facts.topic));
}

/** 生活中的科学: everyday phenomena of a topic, with the principle, the application and an opener. */
export async function draftSciencePhenomenon(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草生活中的科学素材");
  const cls = ownClass(teacher, input.classId);
  const facts = topicInput(cls, input);
  const result = await runFeature("cn_science_phenomenon", facts);
  return audited(teacher, "cn_science_phenomenon", result, summaryOf(facts.topic));
}

/** 计算题规范与验算: the layout of the working for one question, where marks are lost and how to check. */
export async function draftCalculationFormat(
  teacher: User,
  input: { classId: string; question: string; wrongAnswers: string; notes: string },
) {
  requireTeacher(teacher, "起草计算题规范");
  const cls = ownClass(teacher, input.classId);
  const facts = questionInput(cls, input);
  const result = await runFeature("cn_calculation_format", facts);
  return audited(teacher, "cn_calculation_format", result, summaryOf(facts.question));
}

/** 题型归纳: the kinds of question a topic is asked in, with a template, an example and a variation. */
export async function draftQuestionTypes(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "归纳题型");
  const cls = ownClass(teacher, input.classId);
  const facts = topicInput(cls, input);
  const result = await runFeature("cn_question_types", facts);
  return audited(teacher, "cn_question_types", result, summaryOf(facts.topic));
}
