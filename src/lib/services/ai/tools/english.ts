import { runFeature } from "@/lib/ai/feature-tools";
import {
  answersOutsideOptions,
  countWords,
  isEnglishSubject,
  levelOf,
  readingRange,
  recordingSeconds,
  recordingSpeed,
  writingRange,
} from "@/lib/ai/features/english/common";
import type { User } from "@/lib/types";
import { audited } from "../core";
import { ownClass, requireTeacher, topicInput, type ToolTopic, systemOf } from "./shared";

/**
 * The English teaching tools, for one of the teacher's own classes. Shown
 * to the teacher; nothing is saved or published. What each draft is given
 * is the topic, the notes, the class's subject, grade and stage, and the
 * lengths worked out by rule from the stage. No student's name is gathered.
 */

interface EnglishRequest {
  classId: string;
  topic: string;
  notes: string;
}

/**
 * The facts a topic tool is given for an English class. The system's subject
 * table reads a class stored as "ELA" as the language arts, so an English or
 * ELA class is sent under the system's name for English, with the English
 * core competencies. Any other class is sent as it is, and the draft says
 * that it is not an English class.
 */
function englishTopic(teacher: User, input: EnglishRequest): ToolTopic & { isEnglish: boolean } {
  requireTeacher(teacher, "起草英语教学材料");
  const cls = ownClass(teacher, input.classId);
  const system = systemOf(teacher.schoolId);
  const englishName = system.subjectName("English");
  const english = isEnglishSubject(cls.subject, englishName);
  return {
    ...topicInput(
      english ? { ...cls, subjectZh: englishName, competencies: system.competencies("English", cls.stage) } : cls,
      input,
    ),
    isEnglish: english,
  };
}

/**
 * 听力材料: a listening script, questions and recording notes for a topic.
 * The length of the script and how long it takes to read are worked out by
 * rule from the script that comes back, so the teacher sees the length the
 * notes are about.
 */
export async function draftListeningScript(teacher: User, input: EnglishRequest) {
  const facts = englishTopic(teacher, input);
  const level = levelOf(facts.stageId);
  const wordsPerMinute = recordingSpeed(level);
  const result = await runFeature("listening_script", { ...facts, wordsPerMinute });
  const output = audited(teacher, "listening_script", result, facts.topic);
  const scriptWords = countWords(result.data.script);
  // Whatever provider answered, a question whose answer is not one of its options is shown beside the draft, not passed over.
  const offOptions = answersOutsideOptions(result.data.questions);
  return {
    ...output,
    figures: {
      scriptWords,
      readingSeconds: recordingSeconds(scriptWords, level),
      wordsPerMinute,
      questionCount: result.data.questions.length,
      ...(offOptions.length ? { answersOutsideOptions: offOptions.length } : {}),
    },
  };
}

/**
 * 听说任务: a pair speaking task for a topic, with roles, sentence frames,
 * a rubric and the errors to listen for.
 */
export async function draftSpeakingTask(teacher: User, input: EnglishRequest) {
  const facts = englishTopic(teacher, input);
  const result = await runFeature("speaking_task", facts);
  return audited(teacher, "speaking_task", result, facts.topic);
}

/**
 * 阅读理解材料: a passage, questions with answers and explanations, and a
 * glossary. The length the stage calls for is worked out by rule, sent with
 * the request and returned beside the draft with the length of the passage
 * that came back.
 */
export async function draftReadingMaterial(teacher: User, input: EnglishRequest) {
  const facts = englishTopic(teacher, input);
  const range = readingRange(levelOf(facts.stageId));
  const result = await runFeature("reading_material", { ...facts, minWords: range.min, maxWords: range.max });
  const output = audited(teacher, "reading_material", result, facts.topic);
  const passageWords = countWords(result.data.passage);
  return {
    ...output,
    figures: {
      passageWords,
      minWords: range.min,
      maxWords: range.max,
      withinRange: passageWords >= range.min && passageWords <= range.max,
      questionCount: result.data.questions.length,
    },
  };
}

/**
 * 语法专项: a grammar point explained in Chinese, with examples, practice
 * and the errors to expect.
 */
export async function draftGrammarFocus(teacher: User, input: EnglishRequest) {
  const facts = englishTopic(teacher, input);
  const result = await runFeature("grammar_focus", facts);
  return audited(teacher, "grammar_focus", result, facts.topic);
}

/**
 * 书面表达指导: the analysis, outline, expressions, rubric and model text
 * for one kind of writing. The length the tool suggests for the stage is
 * worked out by rule, sent with the request and returned beside the draft
 * with the length of the model that came back.
 */
export async function draftWritingGuide(teacher: User, input: EnglishRequest) {
  const facts = englishTopic(teacher, input);
  const range = writingRange(levelOf(facts.stageId));
  const result = await runFeature("writing_guide", { ...facts, minWords: range.min, maxWords: range.max });
  const output = audited(teacher, "writing_guide", result, facts.topic);
  const modelWords = countWords(result.data.model);
  return {
    ...output,
    figures: {
      modelWords,
      minWords: range.min,
      maxWords: range.max,
      withinRange: modelWords >= range.min && modelWords <= range.max,
    },
  };
}

/**
 * 词汇助记: a short word list for a topic, with a memory aid, an example
 * and a collocation for each word, and how to go over the list.
 */
export async function draftVocabMemory(teacher: User, input: EnglishRequest) {
  const facts = englishTopic(teacher, input);
  const result = await runFeature("vocab_memory", facts);
  return audited(teacher, "vocab_memory", result, facts.topic);
}
