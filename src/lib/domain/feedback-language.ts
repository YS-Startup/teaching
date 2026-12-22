/**
 * Deterministic checks on the language of feedback before a teacher releases
 * it. Pure functions: no database, no model. The rules look for wording that
 * describes the student instead of the work, labels them, compares them with
 * other students, or states an absolute the evidence is unlikely to support.
 *
 * The patterns are English. Feedback written in another language passes
 * through unchecked; with the Claude provider the model check still runs.
 */

export type FeedbackFlagKind =
  | "deficit_language"
  | "label"
  | "comparison"
  | "absolute"
  | "tone"
  | "clarity";

export interface FeedbackFlag {
  kind: FeedbackFlagKind;
  /** The wording that triggered the flag, quoted from the comment. */
  phrase: string;
  why: string;
  suggestion: string;
}

interface Rule {
  kind: FeedbackFlagKind;
  pattern: RegExp;
  why: string;
  suggestion: string;
  /**
   * What the rule-based revision does with the wording: swap it for plainer
   * wording, or put it in square brackets for the teacher to rewrite.
   */
  fix: "swap" | "rewrite";
}

const RULES: Rule[] = [
  {
    kind: "deficit_language",
    pattern: /\b(lazy|careless|sloppy|stupid|dumb|unmotivated|inconsiderate)\b/i,
    why: "Describes the student rather than the work.",
    suggestion: "Name what the work shows, for example “This part is missing.”",
    fix: "rewrite",
  },
  {
    kind: "deficit_language",
    pattern: /\b(no effort|lack of effort|didn'?t try|did not try|doesn'?t try|can'?t be bothered|refuses to)\b/i,
    why: "Assumes what the student intended.",
    suggestion: "Describe what was turned in, and ask what got in the way.",
    fix: "rewrite",
  },
  {
    kind: "deficit_language",
    pattern: /\bfailed to\b/i,
    why: "Reads as a verdict on the student.",
    suggestion: "Use “has not yet” and name the step.",
    fix: "swap",
  },
  {
    kind: "label",
    pattern:
      /\b(?:you are|you'?re|he is|she is|they are|this student is)\s+(?:a |an )?(?:slow|poor|weak|bad|problem|disruptive|average|below[- ]average)\b/i,
    why: "Labels the student instead of describing a skill.",
    suggestion: "Name the skill and the next step.",
    fix: "rewrite",
  },
  {
    kind: "comparison",
    pattern:
      /\b(?:compared (?:to|with)|unlike (?:the )?other|the rest of the class|other students|classmates|peers|below average|above average)\b/i,
    why: "Compares the student with other students.",
    suggestion: "Compare the work with the rubric, not with other students.",
    fix: "rewrite",
  },
  {
    kind: "absolute",
    pattern: /\b(always|never|every time|constantly)\b/i,
    why: "An absolute that one piece of work is unlikely to support.",
    suggestion: "Say what happened this time.",
    fix: "swap",
  },
  {
    kind: "tone",
    pattern: /\b(should have|ought to have|need to try harder|not good enough)\b/i,
    why: "Reads as a reprimand rather than a next step.",
    suggestion: "Say what the next step is.",
    fix: "rewrite",
  },
];

/** Past participles of the verbs that most often follow "failed to" in feedback. */
const PARTICIPLES: Record<string, string> = {
  show: "shown",
  turn: "turned",
  hand: "handed",
  complete: "completed",
  finish: "finished",
  explain: "explained",
  use: "used",
  check: "checked",
  simplify: "simplified",
  find: "found",
  answer: "answered",
  write: "written",
  bring: "brought",
  read: "read",
  submit: "submitted",
  follow: "followed",
  include: "included",
  label: "labelled",
};

/** The wording that has a plain replacement. Every rule marked "swap" is covered here. */
const SWAPS: [RegExp, (match: string, verb?: string) => string][] = [
  [
    /\bfailed to (\w+)\b/gi,
    (_match, verb = "") => {
      const participle = PARTICIPLES[verb.toLowerCase()];
      // "did not yet <verb>" is correct for every base form, so it is the fallback.
      return participle ? `has not yet ${participle}` : `did not yet ${verb}`;
    },
  ],
  [/\balways\b/gi, () => "often"],
  [/\bnever\b/gi, () => "rarely"],
  [/\bevery time\b/gi, () => "this time"],
  [/\bconstantly\b/gi, () => "often"],
];

/** One flag per rule that matches, with the first wording that triggered it. */
export function findFeedbackFlags(text: string): FeedbackFlag[] {
  const flags: FeedbackFlag[] = [];
  for (const rule of RULES) {
    const match = rule.pattern.exec(text);
    if (!match) continue;
    flags.push({
      kind: rule.kind,
      phrase: match[0],
      why: rule.why,
      suggestion: rule.suggestion,
    });
  }
  return flags;
}

/**
 * A rule-based revision for the teacher to read, never released on its own.
 * Wording with a plain replacement is swapped. Wording without one is put in
 * square brackets, so nothing flagged is left unmarked and the teacher's own
 * words stay visible to rewrite.
 */
export function reviseFeedback(text: string): string {
  // Wording already in square brackets is left as it is, so that revising a
  // revision marks nothing twice.
  const parts = text.split(/(\[[^\]]*\])/g);
  const out = parts
    .map((part, index) => (index % 2 === 1 ? part : revisePlainWording(part)))
    .join("");
  return out
    // Two rules that fire on neighbouring words mark one span, not two.
    .replace(/\]\s+\[/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;!?])/g, "$1")
    .trim();
}

function revisePlainWording(text: string): string {
  let out = text;
  for (const [pattern, replacement] of SWAPS) {
    out = out.replace(pattern, replacement);
  }
  for (const rule of RULES) {
    if (rule.fix !== "rewrite") continue;
    out = out.replace(new RegExp(rule.pattern.source, "gi"), (match) => `[${match}]`);
  }
  return out;
}
