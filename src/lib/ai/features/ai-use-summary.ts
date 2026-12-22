import { defineFeature } from "./define";
import { asCount, asStringArray, hasKeys, isObject, str, strArray, strings, times } from "./shared";

export const AI_USE_CATEGORIES = ["none", "checking", "ideas", "drafting", "editing", "other"] as const;
export type AiUseCategory = (typeof AI_USE_CATEGORIES)[number];
export type AiUseCounts = Record<AiUseCategory, number>;

export interface AiUseSummaryInput {
  assignmentTitle: string;
  /** The class's statements, without names. At most 30, each cut to 200 characters. */
  statements: string[];
  /** How many statements fall in each category, counted by rule. */
  counts: AiUseCounts;
}

export interface AiUseTheme {
  theme: string;
  count: number;
  /** One statement that shows the theme, or "" when none is available. */
  example: string;
}

export interface AiUseSummaryDraft {
  overview: string;
  themes: AiUseTheme[];
  /** What the teacher could discuss with the class. The teacher decides what is said. */
  followUp: string[];
  teacherNote: string;
}

export function isAiUseTheme(value: unknown): value is AiUseTheme {
  return (
    isObject(value) &&
    hasKeys(value, ["theme", "count", "example"]) &&
    str(value.theme) &&
    typeof value.count === "number" &&
    Number.isFinite(value.count) &&
    value.count >= 0 &&
    str(value.example)
  );
}

export function isAiUseSummaryDraft(value: unknown): value is AiUseSummaryDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["overview", "themes", "followUp", "teacherNote"]) &&
    str(value.overview) &&
    Array.isArray(value.themes) &&
    value.themes.every(isAiUseTheme) &&
    strArray(value.followUp) &&
    str(value.teacherNote)
  );
}

const NONE =
  /\bnone\b|\bno ai\b|\bnot use|\bnever use|\b(did ?n'?t|did not|do ?n'?t|do not|without)\b[^.]{0,40}\b(ai|chatbot|bot|tool|partner|help)\b|\bon my own\b|\bby myself\b/;
const CHECKING = /\bcheck|\bspell|\bproofread|\bcorrect(ed|ing)? my\b|\blooked over\b/;
const IDEAS = /\bidea|\bask|\bexplain|\bwhat (is|does|are|do)\b|\bunderstand|\bhint|\bhelp(ed)? me (understand|learn|start)\b|\blook(ed)? up\b/;
const DRAFTING = /\bwrote\b|\bwrite\b|\bwriting\b|\bdraft|\bparagraph|\bsentence|\bessay|\bcompose|\bcomposition/;
const EDITING = /\bfix|\bimprov|\brewrite|\bedit|\bgrammar|\bcorrect(ed|ing)?\b|\bpolish/;

/**
 * Which kind of use one statement describes, by the words it uses. A fixed
 * rule, so that the counts the teacher sees are worked out the same way for
 * every student and no model is asked to judge a student's honesty.
 */
export function classifyAiUse(statement: string): AiUseCategory {
  const text = statement.toLowerCase();
  if (NONE.test(text)) return "none";
  if (CHECKING.test(text)) return "checking";
  if (IDEAS.test(text)) return "ideas";
  if (DRAFTING.test(text)) return "drafting";
  if (EDITING.test(text)) return "editing";
  return "other";
}

export const EMPTY_AI_USE_COUNTS: AiUseCounts = {
  none: 0,
  checking: 0,
  ideas: 0,
  drafting: 0,
  editing: 0,
  other: 0,
};

/** Read counts from an untyped payload. A missing or malformed count is zero. */
export function readAiUseCounts(value: unknown): AiUseCounts {
  const counts = isObject(value) ? value : {};
  return {
    none: asCount(counts.none),
    checking: asCount(counts.checking),
    ideas: asCount(counts.ideas),
    drafting: asCount(counts.drafting),
    editing: asCount(counts.editing),
    other: asCount(counts.other),
  };
}

const THEME_NAMES: Record<AiUseCategory, string> = {
  none: "No AI was used",
  checking: "Checking finished work",
  ideas: "Asking for ideas or explanations",
  drafting: "Drafting answers or text",
  editing: "Editing or fixing up",
  other: "Something else",
};

const THEME_PHRASES: Record<AiUseCategory, string> = {
  none: "say no AI was used",
  checking: "describe checking finished work",
  ideas: "describe asking for ideas or explanations",
  drafting: "describe drafting",
  editing: "describe editing",
  other: "do not fit the other groups",
};

function demo(p: AiUseSummaryInput): AiUseSummaryDraft {
  const statements = asStringArray(p.statements)
    .map((statement) => statement.trim())
    .filter(Boolean)
    .slice(0, 30);
  const counts = readAiUseCounts(p.counts);

  const examples = new Map<AiUseCategory, string>();
  for (const statement of statements) {
    const category = classifyAiUse(statement);
    if (!examples.has(category)) examples.set(category, statement);
  }

  const themes: AiUseTheme[] = [];
  const parts: string[] = [];
  for (const category of AI_USE_CATEGORIES) {
    const example = examples.get(category) ?? "";
    const count = counts[category] > 0 ? counts[category] : example ? 1 : 0;
    if (count === 0) continue;
    themes.push({ theme: THEME_NAMES[category], count, example: example.slice(0, 200) });
    parts.push(`${count} ${THEME_PHRASES[category]}`);
  }

  const total = Math.max(statements.length, AI_USE_CATEGORIES.reduce((sum, category) => sum + counts[category], 0));
  const overview =
    total === 0
      ? "No AI-use statements have been written for this assignment yet."
      : `Of the ${times(total, "statement")}, ${parts.join(", ")}.`;

  const followUp: string[] = [];
  if (counts.other > 0) followUp.push("Read out one or two of the statements that did not fit a group, without names, and ask the class what they mean.");
  if (counts.drafting > 0 || counts.editing > 0) {
    followUp.push("Agree with the class where drafting or editing with AI is allowed on this kind of work, and where it is not.");
  }
  if (counts.checking > 0) followUp.push("Ask what students do when a check suggests an answer they disagree with.");
  if (counts.ideas > 0) followUp.push("Ask how students tell an explanation they understand from one they have copied.");
  if (followUp.length === 0) {
    followUp.push("Name the difference between asking for a hint and asking for an answer, so that the class can keep deciding for themselves.");
  }

  const teacherNote =
    "The offline provider grouped the statements by the words they use and took the first statement of each group as the example. It did not read them for meaning. No student is named.";

  return { overview, themes, followUp, teacherNote };
}

export const aiUseSummary = defineFeature("ai_use_summary", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["overview", "themes", "followUp", "teacherNote"],
    properties: {
      overview: { type: "string" },
      themes: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["theme", "count", "example"],
          properties: {
            theme: { type: "string" },
            count: { type: "number" },
            example: { type: "string" },
          },
        },
      },
      followUp: strings,
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Summarise what a class said about how it used AI on one assignment. The statements are anonymous and the counts were worked out by rule; use the counts as the numbers and do not change them. Group the statements into a few themes by what the students describe, give each theme a short name and a count that adds up to the counts given, and quote one statement as the example. In overview, say in one or two sentences how the class used AI. In followUp, suggest two or three things the teacher could discuss with the class about the use of AI on this kind of work. Write in English. Name no student, guess who wrote which statement, and do not judge a statement as honest or dishonest. In teacherNote, say what the teacher should check before using the summary.",
  validate: isAiUseSummaryDraft,
  demo,
  sample: {
    assignmentTitle: "Ecosystem vocabulary",
    statements: [
      "None. I worked it out on my own.",
      "I asked the study partner what a producer is, then wrote the answers in my own words.",
      "I used a chatbot to check my spelling after I had finished the answers.",
      "No AI. I used the class notes.",
    ],
    counts: { none: 2, checking: 1, ideas: 1, drafting: 0, editing: 0, other: 0 },
  },
});
