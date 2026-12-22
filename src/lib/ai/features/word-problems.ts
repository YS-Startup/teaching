import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str, strArray } from "./shared";

export interface WordProblemsInput {
  topic: string;
  subject: string;
  gradeLevel: number;
  /** The real-life context the teacher wants, such as cooking, sport or travel. May be empty. */
  notes: string;
}

export interface WordProblem {
  prompt: string;
  answer: string;
  steps: string[];
}

export interface WordProblemsDraft {
  title: string;
  problems: WordProblem[];
  teacherNote: string;
}

export function isWordProblemsDraft(value: unknown): value is WordProblemsDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "problems", "teacherNote"]) &&
    str(value.title) &&
    Array.isArray(value.problems) &&
    value.problems.every(
      (problem) =>
        isObject(problem) &&
        hasKeys(problem, ["prompt", "answer", "steps"]) &&
        str(problem.prompt) &&
        str(problem.answer) &&
        strArray(problem.steps),
    ) &&
    str(value.teacherNote)
  );
}

/** The people, things and containers a setting gives the problems. */
interface Setting {
  name: string;
  who: string;
  group: string;
  groups: string;
  items: string;
  people: string;
  pack: string;
  packs: string;
}

const COOKING: Setting = {
  name: "cooking",
  who: "A baker",
  group: "tray",
  groups: "trays",
  items: "buns",
  people: "bakers",
  pack: "box",
  packs: "boxes",
};

const SPORT: Setting = {
  name: "sport",
  who: "A coach",
  group: "bag",
  groups: "bags",
  items: "balls",
  people: "players",
  pack: "pack",
  packs: "packs",
};

const TRAVEL: Setting = {
  name: "travel",
  who: "A bus driver",
  group: "crate",
  groups: "crates",
  items: "water bottles",
  people: "passengers",
  pack: "case",
  packs: "cases",
};

const GENERAL: Setting = {
  name: "everyday",
  who: "A teacher",
  group: "box",
  groups: "boxes",
  items: "pencils",
  people: "students",
  pack: "pack",
  packs: "packs",
};

const SETTINGS: { match: RegExp; setting: Setting }[] = [
  { match: /cook|bak|kitchen|recipe|food|cafeteria|lunch/, setting: COOKING },
  { match: /sport|coach|team|game|football|soccer|basketball|athlet|field/, setting: SPORT },
  { match: /travel|trip|bus|train|journey|flight|drive|road/, setting: TRAVEL },
];

const FRACTION_PROBLEMS: ((s: Setting) => WordProblem)[] = [
  (s) => ({
    prompt: `${s.who} uses 1/3 of a ${s.group} of ${s.items} in the morning and 1/6 of the same ${s.group} in the afternoon. How much of the ${s.group} has been used?`,
    answer: `1/2 of the ${s.group}`,
    steps: [
      "Rewrite 1/3 as 2/6, so that both fractions are in sixths.",
      "Add the numerators: 2/6 + 1/6 = 3/6.",
      "Simplify: 3/6 = 1/2.",
    ],
  }),
  (s) => ({
    prompt: `${s.who} has 3/4 of a ${s.group} of ${s.items} left and uses 1/8 of the ${s.group}. How much of the ${s.group} is left?`,
    answer: `5/8 of the ${s.group}`,
    steps: ["Rewrite 3/4 as 6/8.", "Subtract: 6/8 - 1/8 = 5/8."],
  }),
  (s) => ({
    prompt: `${s.who} gives 1/2 of a ${s.group} of ${s.items} to the morning shift and 1/4 of the ${s.group} to the afternoon shift. How much of the ${s.group} has been given away?`,
    answer: `3/4 of the ${s.group}`,
    steps: ["Rewrite 1/2 as 2/4.", "Add: 2/4 + 1/4 = 3/4."],
  }),
  (s) => ({
    prompt: `${s.who} fills 2/3 of a ${s.group} of ${s.items} in the morning and 1/6 of the same ${s.group} in the afternoon. How much of the ${s.group} is still empty?`,
    answer: `1/6 of the ${s.group}`,
    steps: [
      "Rewrite 2/3 as 4/6.",
      "Add: 4/6 + 1/6 = 5/6 is filled.",
      "Subtract from the whole: 1 - 5/6 = 1/6.",
    ],
  }),
];

const EQUATION_PROBLEMS: ((s: Setting) => WordProblem)[] = [
  (s) => ({
    prompt: `${s.who} buys x ${s.packs} of ${s.items} at $12 each and pays $8 for delivery. The total is $68. Write and solve an equation for x.`,
    answer: "x = 5",
    steps: [
      "Write the equation: 12x + 8 = 68.",
      "Subtract 8 from both sides: 12x = 60.",
      "Divide both sides by 12: x = 5.",
    ],
  }),
  (s) => ({
    prompt: `${s.who} fills x ${s.groups} of ${s.items} with 12 ${s.items} in each, and has 7 ${s.items} left over. There are 55 ${s.items} in all. Write and solve an equation for x.`,
    answer: "x = 4",
    steps: [
      "Write the equation: 12x + 7 = 55.",
      "Subtract 7 from both sides: 12x = 48.",
      "Divide both sides by 12: x = 4.",
    ],
  }),
  (s) => ({
    prompt: `${s.who} shares 96 ${s.items} equally among 8 ${s.people}. Each gets x ${s.items}. Write and solve an equation for x.`,
    answer: "x = 12",
    steps: ["Write the equation: 8x = 96.", "Divide both sides by 8: x = 12."],
  }),
  (s) => ({
    prompt: `${s.who} sets out ${s.items} at 15 a minute for x minutes, and 90 are set out in all. Write and solve an equation for x.`,
    answer: "x = 6",
    steps: ["Write the equation: 15x = 90.", "Divide both sides by 15: x = 6."],
  }),
];

const GENERAL_PROBLEMS: ((s: Setting) => WordProblem)[] = [
  (s) => ({
    prompt: `${s.who} fills 4 ${s.groups} of ${s.items} with 12 ${s.items} in each, and has 7 ${s.items} left over. How many ${s.items} are there altogether?`,
    answer: `55 ${s.items}`,
    steps: ["Multiply: 4 × 12 = 48.", "Add the 7 left over: 48 + 7 = 55."],
  }),
  (s) => ({
    prompt: `${s.who} shares 96 ${s.items} equally among 8 ${s.people}. How many ${s.items} does each get?`,
    answer: `12 ${s.items} each`,
    steps: ["Divide: 96 ÷ 8 = 12."],
  }),
  (s) => ({
    prompt: `${s.who} has 150 ${s.items}, uses 38 in the morning and 47 in the afternoon. How many ${s.items} are left?`,
    answer: `65 ${s.items}`,
    steps: ["Subtract: 150 - 38 = 112.", "Subtract again: 112 - 47 = 65."],
  }),
  (s) => ({
    prompt: `${s.who} buys 3 ${s.packs} with 24 ${s.items} in each, and gives 9 ${s.items} away. How many ${s.items} are left?`,
    answer: `63 ${s.items}`,
    steps: ["Multiply: 3 × 24 = 72.", "Subtract: 72 - 9 = 63."],
  }),
];

const SKILLS: { match: RegExp; name: string; build: ((s: Setting) => WordProblem)[] }[] = [
  { match: /fraction|denominator|numerator/, name: "fraction", build: FRACTION_PROBLEMS },
  { match: /linear equation|equation|solve for x|algebra|variable/, name: "equation", build: EQUATION_PROBLEMS },
];

function demo(p: WordProblemsInput): WordProblemsDraft {
  const topic = asString(p.topic, "the topic").trim() || "the topic";
  const notes = asString(p.notes).trim();
  const haystack = `${topic} ${notes}`.toLowerCase();
  const found = SETTINGS.find((entry) => entry.match.test(haystack));
  const setting = found ? found.setting : GENERAL;
  const skill = SKILLS.find((entry) => entry.match.test(topic.toLowerCase()));
  const build = skill ? skill.build : GENERAL_PROBLEMS;

  const teacherNote = [
    "Check the arithmetic in every problem before you use it.",
    found
      ? `The offline provider wrote these for a ${setting.name} setting, with ${skill ? skill.name : "whole-number"} numbers.`
      : `The offline provider found no context in the topic or the notes, so the setting is an everyday one, with ${skill ? skill.name : "whole-number"} numbers.`,
    "It cannot use the rest of your notes; the Claude provider writes problems for the exact topic and context.",
  ].join(" ");

  return {
    title: `Word problems: ${topic}`,
    problems: build.map((problem) => problem(setting)),
    teacherNote,
  };
}

export const wordProblems = defineFeature("word_problems", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "problems", "teacherNote"],
    properties: {
      title: { type: "string" },
      problems: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["prompt", "answer", "steps"],
          properties: {
            prompt: { type: "string" },
            answer: { type: "string" },
            steps: { type: "array", items: { type: "string" } },
          },
        },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Write four word problems on this topic, set in the real-life context the teacher names in the notes (for example cooking, sport or travel). Each problem has one answer and the steps that reach it. The arithmetic must be correct: work each problem yourself and make sure the steps lead to the answer. Use no names of people. Write in English. In teacherNote, say that the teacher must check the arithmetic before using the problems.",
  validate: isWordProblemsDraft,
  demo,
  sample: {
    topic: "adding fractions with unlike denominators",
    subject: "Math",
    gradeLevel: 5,
    notes: "Use a cooking context.",
  },
});
