import { getDb } from "@/lib/db/connection";
import { differentiateText, runFeature } from "@/lib/ai/feature-tools";
import { readabilityFigures } from "@/lib/domain/readability";
import type { User } from "@/lib/types";
import { AiFeatureError, audited } from "./core";


/**
 * Adapt a passage at three levels for one of the teacher's classes. The
 * result is shown beside the original; nothing is saved or published.
 */
export async function differentiatePassage(teacher: User, input: { classId: string; text: string }) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can differentiate a text.");
  }
  const cls = getDb()
    .prepare("SELECT subject, grade_level FROM classes WHERE id = ? AND teacher_id = ?")
    .get(input.classId, teacher.id) as { subject: string; grade_level: number } | undefined;
  if (!cls) throw new AiFeatureError("not_found", "Class not found.");
  const passage = input.text.trim();
  if (passage.length < 20) {
    throw new AiFeatureError("invalid", "Paste a passage of at least 20 characters.");
  }
  const result = await differentiateText({
    title: "Passage",
    text: passage,
    subject: cls.subject,
    gradeLevel: cls.grade_level,
  });
  return audited(teacher, "differentiate", result, cls.subject);
}

/** The teacher's own class, or a 404 that says nothing about other classes. */
function ownClass(teacher: User, classId: string): { subject: string; grade_level: number } {
  const cls = getDb()
    .prepare("SELECT subject, grade_level FROM classes WHERE id = ? AND teacher_id = ?")
    .get(classId, teacher.id) as { subject: string; grade_level: number } | undefined;
  if (!cls) throw new AiFeatureError("not_found", "Class not found.");
  return cls;
}

/**
 * Draft an exit ticket for one of the teacher's classes. The result is shown
 * to the teacher to check, print or copy; nothing is saved or published.
 */
export async function draftExitTicket(teacher: User, input: { classId: string; topic: string; notes: string }) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can draft an exit ticket.");
  }
  const cls = ownClass(teacher, input.classId);
  const topic = input.topic.trim();
  if (topic.length < 3) throw new AiFeatureError("invalid", "Write a topic of at least 3 characters.");
  const result = await runFeature("exit_ticket", {
    topic,
    subject: cls.subject,
    gradeLevel: cls.grade_level,
    notes: input.notes.trim().slice(0, 1000),
  });
  return audited(teacher, "exit_ticket", result, cls.subject);
}

/* ------------------------------------------- the other planning tools */

function requireTeacher(teacher: User, what: string): void {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", `Only a teacher can draft ${what}.`);
  }
}

/** What every topic tool sends: the topic, the class's subject and grade, and the notes, capped. */
function topicInput(
  cls: { subject: string; grade_level: number },
  input: { topic: string; notes: string },
): { topic: string; subject: string; gradeLevel: number; notes: string } {
  const topic = input.topic.trim();
  if (topic.length < 3) throw new AiFeatureError("invalid", "Write a topic of at least 3 characters.");
  return { topic, subject: cls.subject, gradeLevel: cls.grade_level, notes: input.notes.trim().slice(0, 1000) };
}

/** Draft a marking rubric for a task. Shown to the teacher; nothing is saved or published. */
export async function draftRubric(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "a rubric");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("rubric_draft", topicInput(cls, input));
  return audited(teacher, "rubric_draft", result, cls.subject);
}

/** Draft a bilingual word list for a topic. Shown to the teacher; nothing is saved or published. */
export async function draftVocabularyList(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "a word list");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("vocabulary_list", topicInput(cls, input));
  return audited(teacher, "vocabulary_list", result, cls.subject);
}

/** Draft the common misconceptions about a topic. Shown to the teacher; nothing is saved or published. */
export async function draftMisconceptions(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "a list of misconceptions");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("misconceptions", topicInput(cls, input));
  return audited(teacher, "misconceptions", result, cls.subject);
}

/** Draft one worked example on a topic. Shown to the teacher; nothing is saved or published. */
export async function draftWorkedExample(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "a worked example");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("worked_example", topicInput(cls, input));
  return audited(teacher, "worked_example", result, cls.subject);
}

/** Draft a short reading passage on a topic. Shown to the teacher; nothing is saved or published. */
export async function draftReadingPassage(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "a reading passage");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("reading_passage", topicInput(cls, input));
  return audited(teacher, "reading_passage", result, cls.subject);
}

/**
 * Explain the reading difficulty of a text the teacher pasted. The figures are
 * worked out by rule and sent with the text; they are also returned beside the
 * draft, so the teacher can see the numbers the explanation is about. Nothing
 * is saved or published.
 */
export async function checkReadability(teacher: User, input: { classId: string; text: string }) {
  requireTeacher(teacher, "a reading-level check");
  const cls = ownClass(teacher, input.classId);
  const text = input.text.trim();
  if (text.length < 20) throw new AiFeatureError("invalid", "Paste a text of at least 20 characters.");
  const figures = readabilityFigures(text);
  const result = await runFeature("readability_check", {
    text,
    subject: cls.subject,
    gradeLevel: cls.grade_level,
    figures,
  });
  return { ...audited(teacher, "readability_check", result, cls.subject), figures };
}

/** Draft word problems on a topic. Shown to the teacher; nothing is saved or published. */
export async function draftWordProblems(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "word problems");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("word_problems", topicInput(cls, input));
  return audited(teacher, "word_problems", result, cls.subject);
}

/** Draft discussion questions on a topic. Shown to the teacher; nothing is saved or published. */
export async function draftDiscussionQuestions(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "discussion questions");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("discussion_questions", topicInput(cls, input));
  return audited(teacher, "discussion_questions", result, cls.subject);
}
