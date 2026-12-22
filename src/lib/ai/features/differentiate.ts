import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str, strArray, strings } from "./shared";

export interface DifferentiateInput {
  title: string;
  text: string;
  subject: string;
  gradeLevel: number;
}

export interface DifferentiatedText {
  support: { text: string; glossary: { term: string; meaning: string }[] };
  core: { text: string };
  extension: { text: string; questions: string[] };
  teacherNote: string;
}

export function isDifferentiatedText(value: unknown): value is DifferentiatedText {
  return (
    isObject(value) &&
    hasKeys(value, ["support", "core", "extension", "teacherNote"]) &&
    isObject(value.support) &&
    hasKeys(value.support, ["text", "glossary"]) &&
    str(value.support.text) &&
    Array.isArray(value.support.glossary) &&
    value.support.glossary.every(
      (entry) => isObject(entry) && hasKeys(entry, ["term", "meaning"]) && str(entry.term) && str(entry.meaning),
    ) &&
    isObject(value.core) &&
    hasKeys(value.core, ["text"]) &&
    str(value.core.text) &&
    isObject(value.extension) &&
    hasKeys(value.extension, ["text", "questions"]) &&
    str(value.extension.text) &&
    strArray(value.extension.questions) &&
    str(value.teacherNote)
  );
}

const PLAIN_WORDS: [RegExp, string, string][] = [
  [/\bconsequently\b/gi, "so", "so; as a result"],
  [/\bnevertheless\b/gi, "still", "still; in spite of that"],
  [/\bdemonstrates\b/gi, "shows", "shows; proves"],
  [/\bapproximately\b/gi, "about", "about; close to"],
  [/\butilize\b/gi, "use", "use"],
  [/\butilizes\b/gi, "uses", "uses"],
  [/\bobtain\b/gi, "get", "get"],
  [/\bobtains\b/gi, "gets", "gets"],
  [/\brequire\b/gi, "need", "need"],
  [/\brequires\b/gi, "needs", "needs"],
  [/\btransform\b/gi, "change", "change"],
  [/\btransforms\b/gi, "changes", "changes"],
  [/\bsignificant\b/gi, "important", "important; large"],
  [/\bcomponent\b/gi, "part", "part"],
  [/\badditional\b/gi, "more", "more; extra"],
  [/\bassist\b/gi, "help", "help"],
  [/\bcommence\b/gi, "start", "start"],
  [/\bsubsequent to\b/gi, "after", "after"],
  [/\bprior to\b/gi, "before", "before"],
  [/\bin order to\b/gi, "to", "to"],
  [/\ba large number of\b/gi, "many", "many"],
];

/**
 * A full stop that ends an abbreviation rather than a sentence. Without this,
 * "The U.S. government" is read as two sentences and becomes "The U.S.
 * Government".
 */
const ABBREVIATION = String.raw`(?<!\bU\.S)(?<!\bU\.K)(?<!\bMr)(?<!\bMrs)(?<!\bMs)(?<!\bDr)(?<!\bSt)(?<!\bJr)(?<!\bSr)(?<!\be\.g)(?<!\bi\.e)`;

function splitLongSentence(sentence: string): string {
  const words = sentence.trim().split(/\s+/);
  if (words.length <= 14) return sentence.trim();
  // Break at the first joining word near the middle, so each part stays a sentence.
  // "that" is not a joiner: "wrote that all people are equal" would become
  // "wrote. That all people are equal", which says something else.
  const joiners = /^(and|but|so|because|which|while|although|however)$/i;
  for (let offset = 0; offset < words.length; offset += 1) {
    for (const index of [Math.floor(words.length / 2) + offset, Math.floor(words.length / 2) - offset]) {
      if (index <= 2 || index >= words.length - 2) continue;
      const word = words[index].replace(/^[^a-z]+|[^a-z]+$/gi, "");
      if (!joiners.test(word)) continue;
      const head = words.slice(0, index).join(" ").replace(/[,;]\s*$/, "");
      // "and" only joins; starting a sentence with it reads poorly, so it is dropped.
      const rest = words.slice(index).filter((word, position) => !(position === 0 && /^and$/i.test(word)));
      const tail = rest.join(" ");
      return `${head}. ${tail.charAt(0).toUpperCase()}${tail.slice(1)}`;
    }
  }
  return sentence.trim();
}

function demo(p: DifferentiateInput): DifferentiatedText {
  const original = asString(p.text).trim();
  const sentences = original.split(new RegExp(String.raw`(?<=[.!?])${ABBREVIATION}\s+`)).filter(Boolean);

  let support = sentences.map(splitLongSentence).join(" ");
  const glossary: { term: string; meaning: string; position: number }[] = [];
  for (const [pattern, plain, meaning] of PLAIN_WORDS) {
    if (!pattern.test(support)) continue;
    // A fresh expression, so the match is the first one and not wherever the last search stopped.
    const term = new RegExp(pattern.source, "i").exec(support)?.[0] ?? "";
    support = support.replace(pattern, plain);
    if (term && !glossary.some((entry) => entry.term.toLowerCase() === term.toLowerCase())) {
      glossary.push({ term, meaning, position: original.toLowerCase().indexOf(term.toLowerCase()) });
    }
  }
  // In the order the words appear in the passage, which is how a reader meets them.
  glossary.sort((a, b) => a.position - b.position);
  // A swapped word can start a sentence ("Consequently" became "so"): capitalise again.
  support = support.replace(
    new RegExp(String.raw`(^|${ABBREVIATION}[.!?]\s+)([a-z])`, "g"),
    (_match, before: string, letter: string) => before + letter.toUpperCase(),
  );

  return {
    // The reading order is only used to sort the list; it is not part of the answer.
    support: { text: support, glossary: glossary.map(({ term, meaning }) => ({ term, meaning })) },
    core: { text: original },
    extension: {
      text: original,
      questions: [
        "What is the main idea of this passage in one sentence?",
        "Which detail in the text best supports that idea?",
        "What is one question this text leaves unanswered?",
      ],
    },
    teacherNote:
      "The offline provider can only split long sentences and swap known formal words; the core and extension texts are unchanged. Read the supported version against the original before using it, and use the Claude provider for a full adaptation.",
  };
}

export const differentiate = defineFeature("differentiate", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["support", "core", "extension", "teacherNote"],
    properties: {
      support: {
        type: "object",
        additionalProperties: false,
        required: ["text", "glossary"],
        properties: {
          text: { type: "string" },
          glossary: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["term", "meaning"],
              properties: { term: { type: "string" }, meaning: { type: "string" } },
            },
          },
        },
      },
      core: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: { text: { type: "string" } },
      },
      extension: {
        type: "object",
        additionalProperties: false,
        required: ["text", "questions"],
        properties: { text: { type: "string" }, questions: strings },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Adapt a passage for a class at three levels. The support version uses shorter sentences and plainer words, keeps the meaning, and lists the harder words in a glossary. The core version keeps the text as written, with only light edits. The extension version keeps the text and adds questions that ask for evidence and reasoning. Do not add facts the passage does not contain. In teacherNote, say what changed and what the teacher should check.",
  validate: isDifferentiatedText,
  demo,
  sample: {
    title: "Passage",
    text: "The river ecosystem demonstrates how energy moves through a habitat. Producers utilize sunlight, and a large number of consumers obtain energy from them. Consequently, the population of each species requires a steady supply of food.",
    subject: "Science",
    gradeLevel: 5,
  },
});
