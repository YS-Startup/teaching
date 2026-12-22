import { runFeature } from "@/lib/ai/feature-tools";
import { LONG_SENTENCE } from "@/lib/ai/features/cn/chinese/essay-feedback";
import { MAX_CHARACTERS } from "@/lib/ai/features/cn/chinese/hanzi-teaching";
import type { FeedbackFlag } from "@/lib/domain/feedback-language";
import { findFeedbackFlagsZh, reviseFeedbackZh } from "@/lib/domain/feedback-language-zh";
import type { User } from "@/lib/types";
import { audited } from "../core";
import { ownClass, requireTeacher, textInput, topicInput } from "./shared";

/**
 * 语文: the nine tools of the Chinese-language area, for one of the
 * teacher's own classes. Each checks who may ask, hands the feature the
 * smallest set of facts it needs, and writes the audit row. Nothing is
 * saved, published or sent; no student's name reaches a provider.
 *
 * `cn_essay_feedback` is the one that speaks about a student's work. It
 * gives no mark, and the wording rules of `feedback-language-zh` run over
 * every line the model wrote, except the sentences quoted from the essay,
 * before the draft is returned, with the flags beside it for the teacher to
 * read.
 */

/** How many of the essay's long sentences the draft is given to comment on. */
const MAX_LONG_SENTENCES = 5;
const SENTENCE = /[^。！？!?\r\n]+[。！？!?]?/g;

/** What is countable in an essay, worked out by rule. */
function essayCounts(text: string) {
  const sentences = (text.match(SENTENCE) ?? [])
    .map((sentence) => sentence.trim().replace(/^[”’」』]+/, ""))
    .filter(Boolean);
  const longSentences = sentences.filter((sentence) => sentence.replace(/\s+/g, "").length > LONG_SENTENCE);
  return {
    paragraphs: text.split(/\r?\n/).filter((line) => line.trim()).length,
    sentences: sentences.length,
    characters: text.replace(/\s+/g, "").length,
    longSentenceCount: longSentences.length,
    longSentences: longSentences.slice(0, MAX_LONG_SENTENCES),
  };
}

/** The distinct characters of a text, in the order they first appear. */
function distinctCharacters(text: string): string[] {
  return [...new Set(text.match(/[一-鿿]/g) ?? [])];
}

/**
 * 古诗词教学: reading guidance, images, glosses, background, questions and
 * how to recite a poem, from its title or its lines.
 */
export async function draftPoetryTeaching(teacher: User, input: { classId: string; text: string; notes: string }) {
  requireTeacher(teacher, "起草古诗词教学设计");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_poetry_teaching", textInput(cls, input));
  return audited(teacher, "cn_poetry_teaching", result, cls.subject);
}

/** 文言文疏通: key words, particles, sentence translations, punctuation, the gist and questions. */
export async function draftClassicalText(teacher: User, input: { classId: string; text: string; notes: string }) {
  requireTeacher(teacher, "疏通文言文");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_classical_text", textInput(cls, input));
  return audited(teacher, "cn_classical_text", result, cls.subject);
}

/** 作文评分量表: the dimensions, their weights and three levels of performance, for a genre. */
export async function draftEssayRubric(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草作文评分量表");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_essay_rubric", topicInput(cls, input));
  return audited(teacher, "cn_essay_rubric", result, cls.subject);
}

/**
 * 作文批改建议: what a teacher can write on one student's essay. No score,
 * no grade, no comparison. The counts are worked out by rule here, sent
 * with the request and returned beside the draft; the wording rules run
 * over the draft before it is returned.
 */
export async function draftEssayFeedback(teacher: User, input: { classId: string; text: string; notes: string }) {
  requireTeacher(teacher, "起草作文批改建议");
  const cls = ownClass(teacher, input.classId);
  const facts = textInput(cls, input);
  const counts = essayCounts(facts.text);
  const result = await runFeature("cn_essay_feedback", { ...facts, ...counts });

  const flags: FeedbackFlag[] = [];
  const seen = new Set<string>();
  const check = (text: string): string => {
    const found = findFeedbackFlagsZh(text);
    for (const flag of found) {
      const id = `${flag.kind}:${flag.phrase}`;
      if (seen.has(id)) continue;
      seen.add(id);
      flags.push(flag);
    }
    return found.length > 0 ? reviseFeedbackZh(text) : text;
  };
  const data = {
    ...result.data,
    strengths: result.data.strengths.map(check),
    comments: result.data.comments.map((entry) => ({ ...entry, comment: check(entry.comment) })),
    summary: check(result.data.summary),
    revisions: result.data.revisions.map((entry) => ({ ...entry, aspect: check(entry.aspect), suggestion: check(entry.suggestion) })),
    sentences: result.data.sentences.map((entry) => ({ ...entry, problem: check(entry.problem), fix: check(entry.fix) })),
    checkNote: check(result.data.checkNote),
  };

  const output = audited(
    teacher,
    "cn_essay_feedback",
    result,
    cls.subject,
    [...new Set(flags.map((flag) => flag.kind))],
  );
  return {
    ...output,
    data,
    flags,
    figures: {
      paragraphs: counts.paragraphs,
      sentences: counts.sentences,
      characters: counts.characters,
      longSentences: counts.longSentenceCount,
    },
  };
}

/** 作文命题: a title, the material, the requirements, angles and what the marking will look for. */
export async function draftEssayPrompt(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草作文命题");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_essay_prompt", topicInput(cls, input));
  return audited(teacher, "cn_essay_prompt", result, cls.subject);
}

/**
 * 汉字书写指导: pinyin, radical, structure, the common mistake, how to
 * write it and words, for the characters of the text the teacher pasted.
 * The characters are extracted by rule here and returned beside the draft.
 */
export async function draftHanziTeaching(teacher: User, input: { classId: string; text: string; notes: string }) {
  requireTeacher(teacher, "起草汉字书写指导");
  const cls = ownClass(teacher, input.classId);
  const facts = textInput(cls, input);
  const characters = distinctCharacters(facts.text);
  const result = await runFeature("cn_hanzi_teaching", {
    ...facts,
    characters: characters.slice(0, MAX_CHARACTERS),
    characterCount: characters.length,
  });
  const output = audited(teacher, "cn_hanzi_teaching", result, cls.subject);
  return {
    ...output,
    figures: {
      characters: characters.length,
      workedOn: Math.min(characters.length, MAX_CHARACTERS),
    },
  };
}

/** 字词句基础: polyphonic characters, synonyms and antonyms, collocations, model sentences and pitfalls. */
export async function draftWordsReview(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草字词句基础练习");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_words_review", topicInput(cls, input));
  return audited(teacher, "cn_words_review", result, cls.subject);
}

/** 整本书阅读: guide questions, a staged reading plan, note-taking tasks, activities and assessment. */
export async function draftWholeBook(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草整本书阅读计划");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_whole_book", topicInput(cls, input));
  return audited(teacher, "cn_whole_book", result, cls.subject);
}

/** 口语交际: a speaking situation, topics, requirements, a rubric and the steps of the activity. */
export async function draftOralCommunication(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "起草口语交际活动");
  const cls = ownClass(teacher, input.classId);
  const result = await runFeature("cn_oral_communication", topicInput(cls, input));
  return audited(teacher, "cn_oral_communication", result, cls.subject);
}
