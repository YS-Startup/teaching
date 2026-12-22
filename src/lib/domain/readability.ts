/**
 * Reading figures worked out by rule from a text: how many sentences and
 * words it has, how long its sentences are, how many of them run past 20
 * words, and a Flesch–Kincaid grade estimate.
 *
 * The estimate is a formula over sentence length and syllables. It is a rough
 * guide to how hard the sentences are to read, not a placement and not a
 * measure of how hard the ideas are, and it assumes English text.
 */

export interface ReadabilityFigures {
  sentences: number;
  words: number;
  /** Words divided by sentences, to one decimal place. */
  meanSentenceLength: number;
  /** The share of sentences with more than 20 words, from 0 to 1, to two decimal places. */
  longSentenceShare: number;
  /** The Flesch–Kincaid grade estimate, to one decimal place, never below 0. */
  gradeEstimate: number;
}

/** A sentence is counted as long when it has more words than this. */
export const LONG_SENTENCE_WORDS = 20;

/** The words of a text: whitespace-separated tokens that hold a letter or a digit. */
export function words(text: string): string[] {
  return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token));
}

/**
 * The sentences of a text. A sentence ends at a full stop, a question mark or
 * an exclamation mark that is followed by a space or the end of the text, so
 * a decimal point inside a number does not split it. An abbreviation such as
 * "Mr." is counted as the end of a sentence; that is part of why the figures
 * are an estimate.
 */
export function splitSentences(text: string): string[] {
  const parts = text.replace(/\s+/g, " ").trim().split(/([.!?]+)(?:\s+|$)/);
  const sentences: string[] = [];
  for (let index = 0; index < parts.length; index += 2) {
    const body = parts[index].trim();
    const end = parts[index + 1] ?? "";
    if (body) sentences.push(`${body}${end}`);
  }
  return sentences;
}

function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

/**
 * Syllables in one word, by a vowel-group count: the usual estimate, which is
 * wrong for some words. A word with no Latin letters (a number, or a word in
 * another script) counts as one syllable, so the estimate stays finite.
 */
export function countSyllables(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!cleaned) return 1;
  let count = (cleaned.match(/[aeiouy]+/g) ?? []).length;
  // A final "e" is silent, except in "-le" after a consonant ("table", "little").
  if (cleaned.endsWith("e") && !/[^aeiouy]le$/.test(cleaned)) count -= 1;
  // "-ed" is a syllable only after t or d ("wanted", "needed"); "baked" and
  // "played" end in the sound of the letter before it.
  if (cleaned.length > 3 && cleaned.endsWith("ed") && !/[td]ed$/.test(cleaned)) count -= 1;
  // "-es" is a syllable after a sibilant or a soft g or c ("boxes", "washes",
  // "pages", "places"); "bakes" and "gives" do not add one.
  if (cleaned.length > 3 && cleaned.endsWith("es") && !/[szxhgc]es$/.test(cleaned)) count -= 1;
  return Math.max(1, count);
}

/** The reading figures of a text. An empty text has zeroes. */
export function readabilityFigures(text: string): ReadabilityFigures {
  const sentences = splitSentences(text);
  const allWords = sentences.flatMap(words);
  if (sentences.length === 0 || allWords.length === 0) {
    return { sentences: 0, words: 0, meanSentenceLength: 0, longSentenceShare: 0, gradeEstimate: 0 };
  }
  const sentenceCount = sentences.length;
  const wordCount = allWords.length;
  const long = sentences.filter((sentence) => words(sentence).length > LONG_SENTENCE_WORDS).length;
  const syllables = allWords.reduce((total, word) => total + countSyllables(word), 0);
  const grade =
    0.39 * (wordCount / sentenceCount) + 11.8 * (syllables / wordCount) - 15.59;
  return {
    sentences: sentenceCount,
    words: wordCount,
    meanSentenceLength: round(wordCount / sentenceCount, 1),
    longSentenceShare: round(long / sentenceCount, 2),
    gradeEstimate: round(Math.max(0, grade), 1),
  };
}
