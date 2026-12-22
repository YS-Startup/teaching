import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";

export interface RubricDraftInput {
  /** The task title, in the teacher's words. */
  topic: string;
  subject: string;
  gradeLevel: number;
  /** What the task asks students to do. May be empty. */
  notes: string;
}

export interface RubricCriterion {
  criterion: string;
  lookFor: string;
  /** A suggested number of points, which the teacher may change. */
  points: number;
}

export interface RubricDraft {
  title: string;
  criteria: RubricCriterion[];
  teacherNote: string;
}

function isPoints(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

export function isRubricDraft(value: unknown): value is RubricDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "criteria", "teacherNote"]) &&
    str(value.title) &&
    Array.isArray(value.criteria) &&
    value.criteria.every(
      (criterion) =>
        isObject(criterion) &&
        hasKeys(criterion, ["criterion", "lookFor", "points"]) &&
        str(criterion.criterion) &&
        str(criterion.lookFor) &&
        isPoints(criterion.points),
    ) &&
    str(value.teacherNote)
  );
}

interface TaskType {
  name: string;
  /** Words in the task's title or description that show this kind of task. */
  match: RegExp;
  /** Words in the class's subject that show this kind of task. */
  subject?: RegExp;
  criteria: RubricCriterion[];
}

const WRITING: RubricCriterion[] = [
  {
    criterion: "A clear main idea",
    lookFor: "The piece says what it is about, and every part goes back to it.",
    points: 4,
  },
  {
    criterion: "Reasons and evidence",
    lookFor: "Each reason is backed by a detail, an example or a quotation from the text.",
    points: 4,
  },
  {
    criterion: "Structure",
    lookFor: "The paragraphs are in an order that makes sense, with a beginning, a middle and an end.",
    points: 3,
  },
  {
    criterion: "Language and conventions",
    lookFor: "Sentences are complete, words are chosen for the reader, and spelling and punctuation are checked.",
    points: 3,
  },
];

const PROBLEM_SOLVING: RubricCriterion[] = [
  {
    criterion: "Understanding the problem",
    lookFor: "The work shows what is being asked and what is given, in words or in a drawing.",
    points: 3,
  },
  {
    criterion: "A method that works",
    lookFor: "The steps are in a sensible order and would reach the answer on a new problem of the same kind.",
    points: 5,
  },
  {
    criterion: "Working shown",
    lookFor: "Each step is written down, so a reader can follow the reasoning without guessing.",
    points: 4,
  },
  {
    criterion: "Answer and check",
    lookFor: "The answer is stated with its unit, and it has been checked, for example by estimating or by putting it back.",
    points: 3,
  },
];

const PROJECT: RubricCriterion[] = [
  {
    criterion: "A question or a goal",
    lookFor: "The project starts from a question or a goal that can be answered or met.",
    points: 3,
  },
  {
    criterion: "Research and evidence",
    lookFor: "The information comes from sources the student can name, and the evidence is recorded.",
    points: 4,
  },
  {
    criterion: "The product",
    lookFor: "What was made or built does what it was meant to do, and the student can explain how.",
    points: 5,
  },
  {
    criterion: "Reflection",
    lookFor: "The student says what worked, what did not, and what they would do differently next time.",
    points: 3,
  },
];

const PRESENTATION: RubricCriterion[] = [
  {
    criterion: "A clear message",
    lookFor: "The audience can tell, in the first minute, what the presentation is about and why it matters.",
    points: 4,
  },
  {
    criterion: "Evidence and examples",
    lookFor: "Claims are supported with examples, data or a demonstration.",
    points: 4,
  },
  {
    criterion: "Delivery",
    lookFor: "The speaker faces the audience, speaks at a pace others can follow, and does not read straight from the screen.",
    points: 3,
  },
  {
    criterion: "Handling questions",
    lookFor: "The speaker answers questions directly, and says so when they do not know.",
    points: 3,
  },
];

const TASK_TYPES: TaskType[] = [
  { name: "presentation", match: /present|speech|talk|slide|debate|seminar/, criteria: PRESENTATION },
  { name: "project", match: /project|model|investigation|experiment|design|build|fair/, criteria: PROJECT },
  { name: "writing", match: /essay|write|writing|paragraph|story|composition|letter|report|journal/, criteria: WRITING },
  {
    name: "problem-solving",
    match: /problem|solve|equation|calculat|fraction|proof|show your working/,
    // The subject is matched on its own, so that a subject such as History,
    // which holds the word "story", does not make every task a writing task.
    subject: /\bmath/,
    criteria: PROBLEM_SOLVING,
  },
];

function generalCriteria(topic: string): RubricCriterion[] {
  return [
    {
      criterion: `Understanding of ${topic}`,
      lookFor: "The work shows what the topic means, not only what it is called.",
      points: 4,
    },
    {
      criterion: "Evidence and reasoning",
      lookFor: "Claims are backed by examples, working or sources, and the reasoning is explained.",
      points: 4,
    },
    {
      criterion: "Clear communication",
      lookFor: "A reader who was not in the lesson can follow the work without asking what was meant.",
      points: 3,
    },
    {
      criterion: "Care and completeness",
      lookFor: "The task is finished, the details are checked, and the work is handed in as it was asked for.",
      points: 3,
    },
  ];
}

function demo(p: RubricDraftInput): RubricDraft {
  const topic = asString(p.topic, "the task").trim() || "the task";
  const notes = asString(p.notes).trim();
  const haystack = `${topic} ${notes}`.toLowerCase();
  const subject = asString(p.subject).toLowerCase();
  const type = TASK_TYPES.find((entry) => entry.match.test(haystack) || (entry.subject?.test(subject) ?? false));
  const criteria = type ? type.criteria : generalCriteria(topic);
  const total = criteria.reduce((sum, criterion) => sum + criterion.points, 0);

  const teacherNote = [
    "Check the criteria against the task you actually set; the points are a suggestion.",
    type
      ? `The offline provider took these from its bank for a ${type.name} task.`
      : "The offline provider has no bank for this kind of task, so these criteria are general.",
    `They add up to ${total} points.`,
    "It used the topic and the notes only to choose the kind of task; it has not read them for the wording of the task, and the Claude provider writes criteria for the exact task.",
  ].join(" ");

  return { title: `Rubric: ${topic}`, criteria, teacherNote };
}

export const rubricDraft = defineFeature("rubric_draft", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "criteria", "teacherNote"],
    properties: {
      title: { type: "string" },
      criteria: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["criterion", "lookFor", "points"],
          properties: {
            criterion: { type: "string" },
            lookFor: { type: "string" },
            points: { type: "integer" },
          },
        },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Draft a marking rubric for one classroom task, from the task's title and description. Write three or four criteria. For each, say what to look for in the student's work and suggest a number of points. The criteria must be about the task, must be things a reader can see in the work, and must not assume anything about any student. Write in English. In teacherNote, say what the teacher should check before using it, and state the total points.",
  validate: isRubricDraft,
  demo,
  sample: {
    topic: "A paragraph about a place that matters to you",
    subject: "English",
    gradeLevel: 5,
    notes: "Students write one paragraph of six to eight sentences and read it to a partner.",
  },
});
