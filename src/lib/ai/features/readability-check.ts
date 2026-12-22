import {
  countSyllables,
  readabilityFigures,
  splitSentences,
  words,
  LONG_SENTENCE_WORDS,
  type ReadabilityFigures,
} from "@/lib/domain/readability";
import { defineFeature } from "./define";
import { asCount, asNumber, asString, hasKeys, isObject, percent, str, times } from "./shared";

export interface ReadabilityCheckInput {
  /** The text the teacher pasted. */
  text: string;
  subject: string;
  gradeLevel: number;
  /** The reading figures worked out by rule. */
  figures: ReadabilityFigures;
}

export interface HardSentence {
  sentence: string;
  why: string;
  /** The sentence written so that it is easier to read. */
  plainer: string;
}

export interface JargonTerm {
  term: string;
  plain: string;
}

export interface ReadabilityCheckDraft {
  summary: string;
  hardSentences: HardSentence[];
  jargon: JargonTerm[];
  teacherNote: string;
}

export function isReadabilityCheckDraft(value: unknown): value is ReadabilityCheckDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["summary", "hardSentences", "jargon", "teacherNote"]) &&
    str(value.summary) &&
    Array.isArray(value.hardSentences) &&
    value.hardSentences.every(
      (entry) =>
        isObject(entry) &&
        hasKeys(entry, ["sentence", "why", "plainer"]) &&
        str(entry.sentence) &&
        str(entry.why) &&
        str(entry.plainer),
    ) &&
    Array.isArray(value.jargon) &&
    value.jargon.every(
      (entry) =>
        isObject(entry) && hasKeys(entry, ["term", "plain"]) && str(entry.term) && str(entry.plain),
    ) &&
    str(value.teacherNote)
  );
}

/** Where a long sentence can be cut. Each rule is tried in turn; the first that fits is used. */
const SPLITS: { pattern: RegExp; start: string }[] = [
  { pattern: /, and /, start: "" },
  { pattern: /, but /, start: "But " },
  { pattern: /, so /, start: "So " },
  { pattern: /; /, start: "" },
  { pattern: / because /, start: "This is because " },
  { pattern: / but /, start: "But " },
  { pattern: / and /, start: "" },
];

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Cut a sentence once at a joining word. Null when no rule fits. */
function splitOnce(sentence: string): [string, string] | null {
  for (const { pattern, start } of SPLITS) {
    const match = pattern.exec(sentence);
    if (!match) continue;
    const left = sentence.slice(0, match.index).trim().replace(/[,;:]$/, "");
    const right = sentence.slice(match.index + match[0].length).trim();
    if (!left || !right) continue;
    // A sentence starts with a capital after a one-word prefix ("But", "So") or none. After a
    // multi-word prefix such as "This is because", the next word is part of that phrase, not a new sentence.
    const begins = start === "" || !start.trim().includes(" ");
    return [`${left}.`, `${start}${begins ? capitalise(right) : right}`];
  }
  return null;
}

/**
 * A shorter version of a long sentence, made only by cutting it at joining
 * words until no part is longer than the limit. Null when no rule fits, so
 * the offline provider does not pretend to have rewritten it.
 */
function plainerVersion(sentence: string): string | null {
  let parts = [sentence];
  let cut = false;
  for (let pass = 0; pass < 3 && parts.some((part) => words(part).length > LONG_SENTENCE_WORDS); pass++) {
    const next: string[] = [];
    for (const part of parts) {
      // A part that already begins "This is because …" is not cut again at its own "because".
      const split =
        words(part).length > LONG_SENTENCE_WORDS && !part.startsWith("This is because ") ? splitOnce(part) : null;
      if (split) {
        next.push(split[0], split[1]);
        cut = true;
      } else {
        next.push(part);
      }
    }
    parts = next;
  }
  return cut ? parts.join(" ") : null;
}

/** Words of three or more syllables, each once, in the order they appear. */
function longWords(sentence: string): string[] {
  const found: string[] = [];
  for (const word of words(sentence)) {
    const cleaned = word.replace(/[^\p{L}]/gu, "");
    if (cleaned.length > 3 && countSyllables(cleaned) >= 3 && !found.some((entry) => entry.toLowerCase() === cleaned.toLowerCase())) {
      found.push(cleaned);
    }
  }
  return found;
}

/** Formal words and phrases, each with the plain word a writer would use instead. */
const JARGON: { pattern: RegExp; plain: string }[] = [
  { pattern: /\b(utili[sz]e[sd]?)\b/i, plain: "use" },
  { pattern: /\b(approximately)\b/i, plain: "about" },
  { pattern: /\b(demonstrat(?:e|es|ed|ing))\b/i, plain: "show" },
  { pattern: /\b(comprehend(?:s|ed|ing)?)\b/i, plain: "understand" },
  { pattern: /\b(sufficient)\b/i, plain: "enough" },
  { pattern: /\b(numerous)\b/i, plain: "many" },
  { pattern: /\b(obtain(?:s|ed|ing)?)\b/i, plain: "get" },
  { pattern: /\b(assist(?:s|ed|ing)?)\b/i, plain: "help" },
  { pattern: /\b(requir(?:e|es|ed|ing))\b/i, plain: "need" },
  { pattern: /\b(determin(?:e|es|ed|ing))\b/i, plain: "find out" },
  { pattern: /\b(indicat(?:e|es|ed|ing))\b/i, plain: "show" },
  { pattern: /\b(additional)\b/i, plain: "more" },
  { pattern: /\b(consequently)\b/i, plain: "so" },
  { pattern: /\b(nevertheless)\b/i, plain: "even so" },
  { pattern: /\b(furthermore)\b/i, plain: "also" },
  { pattern: /\b(subsequently)\b/i, plain: "then" },
  { pattern: /\b(modif(?:y|ies|ied|ying))\b/i, plain: "change" },
  { pattern: /\b(commenc(?:e|es|ed|ing))\b/i, plain: "start" },
  { pattern: /\b(terminat(?:e|es|ed|ing))\b/i, plain: "end" },
  { pattern: /\b(component(?:s)?)\b/i, plain: "part" },
  { pattern: /\b(constitut(?:e|es|ed|ing))\b/i, plain: "make up" },
  { pattern: /\b(facilitat(?:e|es|ed|ing))\b/i, plain: "help" },
  { pattern: /\b(implement(?:s|ed|ing)?)\b/i, plain: "put in place" },
  { pattern: /\b(investigat(?:e|es|ed|ing))\b/i, plain: "look into" },
  { pattern: /\b(observ(?:e|es|ed|ing))\b/i, plain: "watch" },
  { pattern: /\b(identif(?:y|ies|ied|ying))\b/i, plain: "find" },
  { pattern: /\b(analy[sz](?:e|es|ed|ing))\b/i, plain: "look at closely" },
  { pattern: /\b(evaluat(?:e|es|ed|ing))\b/i, plain: "judge" },
  { pattern: /\b(summari[sz](?:e|es|ed|ing))\b/i, plain: "sum up" },
  { pattern: /\b(hypothes[ei]s)\b/i, plain: "an idea you can test" },
  { pattern: /\b(methodology)\b/i, plain: "method" },
  { pattern: /\b(prior to)\b/i, plain: "before" },
  { pattern: /\b(in order to)\b/i, plain: "to" },
  { pattern: /\b(as a result of)\b/i, plain: "because of" },
  { pattern: /\b(with regard to)\b/i, plain: "about" },
  { pattern: /\b(in the event that)\b/i, plain: "if" },
  { pattern: /\b(a large number of)\b/i, plain: "many" },
  { pattern: /\b(a small number of)\b/i, plain: "a few" },
  { pattern: /\b(in close proximity to)\b/i, plain: "near" },
  { pattern: /\b(at the present time)\b/i, plain: "now" },
  { pattern: /\b(due to the fact that)\b/i, plain: "because" },
  { pattern: /\b(despite the fact that)\b/i, plain: "although" },
  { pattern: /\b(ascertain(?:s|ed|ing)?)\b/i, plain: "find out" },
  { pattern: /\b(endeavou?r(?:s|ed|ing)?)\b/i, plain: "try" },
  { pattern: /\b(illustrat(?:e|es|ed|ing))\b/i, plain: "show" },
  { pattern: /\b(enumerat(?:e|es|ed|ing))\b/i, plain: "list" },
];

function jargonIn(text: string): JargonTerm[] {
  const found: JargonTerm[] = [];
  for (const { pattern, plain } of JARGON) {
    const match = pattern.exec(text);
    if (!match) continue;
    const term = match[1];
    if (found.some((entry) => entry.term.toLowerCase() === term.toLowerCase())) continue;
    found.push({ term, plain });
  }
  return found.slice(0, 8);
}

function figuresOf(payload: unknown, text: string): ReadabilityFigures {
  if (isObject(payload) && typeof payload.sentences === "number" && typeof payload.words === "number") {
    return {
      sentences: asCount(payload.sentences),
      words: asCount(payload.words),
      meanSentenceLength: asNumber(payload.meanSentenceLength, 0),
      longSentenceShare: asNumber(payload.longSentenceShare, 0),
      gradeEstimate: asNumber(payload.gradeEstimate, 0),
    };
  }
  return readabilityFigures(text);
}

function demo(p: ReadabilityCheckInput): ReadabilityCheckDraft {
  const text = asString(p.text).trim();
  const figures = figuresOf(p.figures, text);
  const grade = typeof p.gradeLevel === "number" && Number.isFinite(p.gradeLevel) ? p.gradeLevel : 0;
  const sentences = splitSentences(text);

  const long = sentences.filter((sentence) => words(sentence).length > LONG_SENTENCE_WORDS);
  const hardSentences: HardSentence[] = [];
  for (const sentence of [...long].sort((a, b) => words(b).length - words(a).length).slice(0, 5)) {
    const plainer = plainerVersion(sentence);
    if (!plainer) continue;
    const heavy = longWords(sentence).slice(0, 3);
    hardSentences.push({
      sentence,
      why: `${times(words(sentence).length, "word")}${heavy.length ? `, with long words such as ${heavy.join(", ")}` : ""}`,
      plainer,
    });
  }

  const summary =
    figures.sentences === 0 || figures.words === 0
      ? "There is no text to measure."
      : [
          `This text has ${times(figures.sentences, "sentence")} and ${times(figures.words, "word")}, so a sentence is ${figures.meanSentenceLength} words on average.`,
          `${percent(figures.longSentenceShare)} of the sentences (${times(long.length, "sentence")}) run past ${LONG_SENTENCE_WORDS} words.`,
          `The Flesch–Kincaid estimate is grade ${figures.gradeEstimate}. That is an estimate from a formula, not a placement: it counts sentence length and syllables, and it cannot tell how hard the ideas are.`,
          grade > 0 ? `The class is in grade ${grade}.` : "",
        ]
          .filter(Boolean)
          .join(" ");

  const teacherNote = [
    "The grade level is an estimate, not a placement: read the text yourself before you change it.",
    `The offline provider shortens a long sentence only by cutting it at a joining word; it does not choose simpler words, so it lists ${hardSentences.length} of the ${long.length} long sentences.`,
    "It finds jargon only from a short list of formal words and phrases.",
    "The Claude provider rewrites the sentences and finds more jargon.",
  ].join(" ");

  return { summary, hardSentences, jargon: jargonIn(text), teacherNote };
}

const SAMPLE_TEXT =
  "Plants make their own food. They use sunlight, water and air. The process is called photosynthesis, and it takes place in the leaves, which are adapted to catch as much light as possible. Animals cannot make food in this way, so they depend on plants, and plants depend on the sun.";

export const readabilityCheck = defineFeature("readability_check", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["summary", "hardSentences", "jargon", "teacherNote"],
    properties: {
      summary: { type: "string" },
      hardSentences: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["sentence", "why", "plainer"],
          properties: {
            sentence: { type: "string" },
            why: { type: "string" },
            plainer: { type: "string" },
          },
        },
      },
      jargon: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["term", "plain"],
          properties: {
            term: { type: "string" },
            plain: { type: "string" },
          },
        },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Explain the reading difficulty of the text, using the figures worked out by rule. In summary, say what the figures mean in plain words, and say that the grade level is an estimate, not a placement. List up to five of the hardest sentences, each with why it is hard and a plainer version that keeps the meaning. List jargon in the text with a plain word for each. Do not change the facts of the text, and do not write anything about any student. Write in English. In teacherNote, say that the grade level is an estimate and what the teacher should check before changing the text.",
  validate: isReadabilityCheckDraft,
  demo,
  sample: {
    text: SAMPLE_TEXT,
    subject: "Science",
    gradeLevel: 5,
    // The service works these out by rule from the text; the sample uses the same rule.
    figures: readabilityFigures(SAMPLE_TEXT),
  },
});
