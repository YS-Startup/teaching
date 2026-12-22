import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";

/** What the leader typed into the add-tool form. */
export interface ToolFamilySummaryInput {
  name: string;
  purpose: string;
  dataShared: string;
}

export interface ToolFamilySummaryDraft {
  purpose: string;
  dataShared: string;
  note: string;
}

export function isToolFamilySummaryDraft(value: unknown): value is ToolFamilySummaryDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["purpose", "dataShared", "note"]) &&
    str(value.purpose) &&
    str(value.dataShared) &&
    str(value.note)
  );
}

/**
 * Formal wording and the plain word that means the same thing. Each rule
 * replaces words with words: nothing here adds a fact. A verb keeps its form,
 * so "assists" becomes "helps" and "assist" becomes "help".
 */
const PLAIN_RULES: [RegExp, string][] = [
  [/\butilizes\b/gi, "uses"],
  [/\butilize\b/gi, "use"],
  [/\butilized\b/gi, "used"],
  [/\butilization\b/gi, "use"],
  [/\bin order to\b/gi, "to"],
  [/\bprior to\b/gi, "before"],
  [/\bsubsequent to\b/gi, "after"],
  [/\bpertaining to\b/gi, "about"],
  [/\bwith regard to\b/gi, "about"],
  [/\bapproximately\b/gi, "about"],
  [/\badditionally\b/gi, "also"],
  [/\bfacilitates\b/gi, "helps"],
  [/\bfacilitate\b/gi, "help"],
  [/\bassists\b/gi, "helps"],
  [/\bassist\b/gi, "help"],
  [/\bgenerates\b/gi, "makes"],
  [/\bgenerate\b/gi, "make"],
  [/\bcommences\b/gi, "starts"],
  [/\bcommence\b/gi, "start"],
  [/\bendeavou?rs\b/gi, "tries"],
  [/\bendeavou?r\b/gi, "try"],
  [/\bpupils?\b/gi, "students"],
  [/\bpersonally identifiable information\b/gi, "information that identifies a student"],
  [/\bPII\b/g, "information that identifies a student"],
  [/\buser data\b/gi, "the information a person types in"],
  [/\bdata\b/gi, "information"],
];

const LONG_SENTENCE_WORDS = 26;

/** A sentence that starts with a capital keeps it. */
function sameCase(matched: string, replacement: string): string {
  return /^[A-Z]/.test(matched) ? replacement.charAt(0).toUpperCase() + replacement.slice(1) : replacement;
}

/**
 * Rewrite a text in plainer words: swap formal wording, split a long sentence
 * at a conjunction, and make sure it ends in a full stop. Deterministic, with
 * no clock and no randomness, and it returns what it changed so a person can
 * check it.
 */
export function toPlainLanguage(text: string): { text: string; changes: string[] } {
  const original = text.trim();
  if (original === "") return { text: "", changes: [] };

  const changes: string[] = [];
  let out = original;
  for (const [pattern, replacement] of PLAIN_RULES) {
    const found = out.match(pattern);
    if (!found) continue;
    out = out.replace(pattern, (matched: string) => sameCase(matched, replacement));
    changes.push(`Replaced “${found[0]}” with “${sameCase(found[0], replacement)}”.`);
  }

  let split = 0;
  out = out
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => {
      if (sentence.split(/\s+/).length <= LONG_SENTENCE_WORDS) return sentence;
      const shorter = sentence.replace(/,\s+(and|but|so)\s+/, (_match, word: string) =>
        word === "and" ? ". " : `. ${word.charAt(0).toUpperCase()}${word.slice(1)} `,
      );
      if (shorter !== sentence) split += 1;
      return shorter;
    })
    .join(" ");
  if (split > 0) {
    changes.push(`Split ${split} long ${split === 1 ? "sentence" : "sentences"} into shorter ones.`);
  }

  out = out.replace(/[ \t]{2,}/g, " ").trim();
  if (!/[.!?]$/.test(out)) {
    out = `${out}.`;
    changes.push("Added a full stop at the end.");
  }
  return { text: out, changes };
}

function demo(p: ToolFamilySummaryInput): ToolFamilySummaryDraft {
  const purpose = toPlainLanguage(asString(p.purpose));
  const data = toPlainLanguage(asString(p.dataShared));
  const hasData = asString(p.dataShared).trim() !== "";

  const note = [
    "This draft only rewords what you wrote. It adds no fact, so check that it still says what you meant.",
    purpose.changes.length === 0 && data.changes.length === 0
      ? "Nothing needed changing; the wording was already plain."
      : "",
    hasData ? "" : "You have not written what this tool receives, so that line stays empty.",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    purpose: purpose.text,
    // An empty line stays empty: the draft must not invent what a tool receives.
    dataShared: hasData ? data.text : "",
    note,
  };
}

export const toolFamilySummary = defineFeature("tool_family_summary", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["purpose", "dataShared", "note"],
    properties: {
      purpose: { type: "string" },
      dataShared: { type: "string" },
      note: { type: "string" },
    },
  },
  instruction:
    "Rewrite a tool's purpose and the data it receives in plain words for a family reading the school's list of approved tools. Keep every fact the leader wrote and add none: do not invent what the tool does, what it receives, who makes it or how long it keeps anything. Use short sentences and everyday words. If the leader has not written what the tool receives, leave that line empty and say so in the note.",
  validate: isToolFamilySummaryDraft,
  demo,
  sample: {
    name: "Homework Hint Bot",
    purpose: "Utilizes student data in order to generate practice questions pertaining to a topic the teacher has set.",
    dataShared: "The question, the grade level and the student's first name.",
  },
});
