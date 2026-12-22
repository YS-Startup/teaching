import type { RubricCriterion } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str, strArray, strings } from "./shared";

/**
 * A question in the shape a quiz uses, with every field present, so that the
 * same schema and the same validator describe a practice question whatever
 * wrote it. A short answer has no options and a correct index of -1; a
 * multiple-choice question has no accepted answers.
 */
export interface PracticeQuestion {
  id: string;
  type: "multiple_choice" | "short_answer";
  prompt: string;
  points: number;
  /** The options of a multiple-choice question. Empty for a short answer. */
  options: string[];
  /** The index of the right option. -1 for a short answer. */
  correctIndex: number;
  /** The accepted answers of a short answer. Empty for multiple choice. */
  acceptedAnswers: string[];
  hint: string;
  explanation: string;
}

/** A set of questions with an answer key and a rubric, ready for a teacher to edit and publish. */
export interface PracticeDraft {
  title: string;
  description: string;
  questions: PracticeQuestion[];
  rubric: RubricCriterion[];
  teacherNote: string;
}

const QUESTION_KEYS = [
  "id",
  "type",
  "prompt",
  "points",
  "options",
  "correctIndex",
  "acceptedAnswers",
  "hint",
  "explanation",
];

export function isPracticeQuestion(value: unknown): value is PracticeQuestion {
  if (!isObject(value) || !hasKeys(value, QUESTION_KEYS)) return false;
  if (value.type !== "multiple_choice" && value.type !== "short_answer") return false;
  if (!str(value.id) || !str(value.prompt) || !str(value.hint) || !str(value.explanation)) return false;
  if (typeof value.points !== "number" || !Number.isFinite(value.points) || value.points <= 0) return false;
  if (!strArray(value.options) || !strArray(value.acceptedAnswers)) return false;
  if (typeof value.correctIndex !== "number" || !Number.isInteger(value.correctIndex)) return false;
  // A multiple-choice question that cannot be published is not a question:
  // it needs two options and a right one among them.
  if (value.type === "multiple_choice") {
    return value.options.length >= 2 && value.correctIndex >= 0 && value.correctIndex < value.options.length;
  }
  return true;
}

export function isRubricCriterion(value: unknown): value is RubricCriterion {
  return (
    isObject(value) &&
    hasKeys(value, ["id", "criterion", "lookFor"]) &&
    str(value.id) &&
    str(value.criterion) &&
    str(value.lookFor)
  );
}

export function isPracticeDraft(value: unknown): value is PracticeDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "description", "questions", "rubric", "teacherNote"]) &&
    str(value.title) &&
    str(value.description) &&
    Array.isArray(value.questions) &&
    value.questions.every(isPracticeQuestion) &&
    Array.isArray(value.rubric) &&
    value.rubric.every(isRubricCriterion) &&
    str(value.teacherNote)
  );
}

export const QUESTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: QUESTION_KEYS,
  properties: {
    id: { type: "string" },
    type: { type: "string", enum: ["multiple_choice", "short_answer"] },
    prompt: { type: "string" },
    points: { type: "number" },
    options: strings,
    correctIndex: { type: "number" },
    acceptedAnswers: strings,
    hint: { type: "string" },
    explanation: { type: "string" },
  },
} as const;

export const RUBRIC_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["id", "criterion", "lookFor"],
  properties: {
    id: { type: "string" },
    criterion: { type: "string" },
    lookFor: { type: "string" },
  },
} as const;

/**
 * Read a question from an untyped payload, such as the one the offline
 * provider is handed. Never throws: a field that is not there is empty.
 */
export function readPracticeQuestion(value: unknown, fallbackId: string): PracticeQuestion {
  const question = isObject(value) ? value : {};
  return {
    id: asString(question.id) || fallbackId,
    type: question.type === "short_answer" ? "short_answer" : "multiple_choice",
    prompt: asString(question.prompt),
    points:
      typeof question.points === "number" && Number.isFinite(question.points) && question.points > 0
        ? question.points
        : 1,
    options: Array.isArray(question.options) ? question.options.map((option) => asString(option)) : [],
    correctIndex: typeof question.correctIndex === "number" ? question.correctIndex : -1,
    acceptedAnswers: Array.isArray(question.acceptedAnswers)
      ? question.acceptedAnswers.map((answer) => asString(answer))
      : [],
    hint: asString(question.hint),
    explanation: asString(question.explanation),
  };
}

/** Read a rubric from an untyped payload. Never throws. */
export function readRubric(value: unknown): RubricCriterion[] {
  return (Array.isArray(value) ? value : []).filter(isObject).map((criterion) => ({
    id: asString(criterion.id),
    criterion: asString(criterion.criterion),
    lookFor: asString(criterion.lookFor),
  }));
}

/* --------------------------------------------------- the offline provider */

type BankQuestion = Omit<PracticeQuestion, "id">;

interface BankEntry {
  id: string;
  /** Matches the prompt of the question this one is a second form of. */
  match: RegExp;
  question: BankQuestion;
}

function mc(
  prompt: string,
  options: string[],
  correctIndex: number,
  hint: string,
  explanation: string,
  points = 1,
): BankQuestion {
  return { type: "multiple_choice", prompt, points, options, correctIndex, acceptedAnswers: [], hint, explanation };
}

function sa(prompt: string, acceptedAnswers: string[], hint: string, explanation: string, points = 2): BankQuestion {
  return { type: "short_answer", prompt, points, options: [], correctIndex: -1, acceptedAnswers, hint, explanation };
}

/**
 * A second form of the questions a teacher is most likely to have: the same
 * skill, with different numbers, wording or context, and its own answer key.
 * The offline provider can only vary a question it has an entry for here; it
 * says so when it has none.
 */
export const PRACTICE_BANK: BankEntry[] = [
  // Fractions: adding
  {
    id: "frac-add-quarters",
    match: /1\/2 ?\+ ?1\/4/,
    question: mc("What is 1/4 + 3/8?", ["4/12", "5/8", "1/2", "3/8"], 1, "Rewrite 1/4 as eighths.", "1/4 = 2/8, and 2/8 + 3/8 = 5/8."),
  },
  {
    id: "frac-add-thirds",
    match: /1\/3 ?\+ ?1\/6/,
    question: mc("What is 1/2 + 1/6?", ["2/8", "1/3", "2/3", "5/6"], 2, "Rewrite 1/2 as sixths.", "1/2 = 3/6, and 3/6 + 1/6 = 4/6 = 2/3."),
  },
  {
    id: "frac-common-denominator",
    match: /common denominator|least common/,
    question: mc("Which is the least common denominator of 1/4 and 1/6?", ["6", "12", "10", "24"], 1, "List the multiples of 4 and of 6. What is the smallest number in both lists?", "12 is the smallest number that both 4 and 6 divide into."),
  },
  // Fractions: subtracting
  {
    id: "frac-subtract",
    match: /subtract|\d+\/\d+ ?[-−] ?\d+\/\d+/,
    question: sa("What is 5/6 − 1/6? Write your answer as a fraction.", ["4/6", "2/3"], "The denominators match, so subtract the numerators.", "5/6 − 1/6 = 4/6 = 2/3."),
  },
  // Fractions: equivalence and simplest form
  {
    id: "frac-equiv-thirds",
    match: /equivalent to 2\/3/,
    question: mc("Which fraction is equivalent to 3/5?", ["6/5", "3/10", "9/5", "6/10"], 3, "Multiply the numerator and the denominator by the same number.", "3/5 × 2/2 = 6/10."),
  },
  {
    id: "frac-equiv-quarters",
    match: /equivalent to 3\/4/,
    question: mc("Which fraction is equivalent to 2/5?", ["4/10", "2/10", "4/5", "10/4"], 0, "Multiply both parts by 2.", "2/5 × 2/2 = 4/10."),
  },
  {
    id: "frac-equiv-general",
    match: /equivalent/,
    question: mc("Which fraction is equivalent to 1/4?", ["2/4", "1/8", "2/8", "4/1"], 2, "Multiply the numerator and the denominator by the same number.", "1/4 × 2/2 = 2/8."),
  },
  {
    id: "frac-simplest",
    match: /simplest form/,
    question: sa("Write 6/12 in simplest form.", ["1/2"], "What number divides both 6 and 12?", "6/12 = 1/2."),
  },
  // Fractions: word problems
  {
    id: "frac-word-slices",
    match: /pizza|slices/,
    question: mc("A pie is cut into 8 slices. 5 are eaten. What fraction is left?", ["5/8", "1/2", "3/8", "8/3"], 2, "First find how many slices were eaten.", "8 − 5 = 3 slices left, so 3/8."),
  },
  {
    id: "frac-word-ribbon",
    match: /ribbon/,
    question: sa("A rope is 1 metre long. Jo cuts off 1/3 metre, then 1/6 metre. How much is left? Write your answer as a fraction.", ["1/2"], "Add the two pieces cut off: 1/3 + 1/6.", "1/3 + 1/6 = 1/2, so 1 − 1/2 = 1/2."),
  },
  {
    id: "frac-word-double",
    match: /double/,
    question: sa("A recipe needs 3/4 cup of milk. How much is needed for a double batch? Write your answer as a fraction.", ["3/2", "1 1/2", "1 and 1/2"], "Double means add the amount to itself: 3/4 + 3/4.", "3/4 + 3/4 = 6/4 = 3/2, which is 1 1/2."),
  },
  {
    id: "frac-compare",
    match: /greater/,
    question: mc("Which is greater: 3/5 or 1/2?", ["1/2", "3/5", "They are equal", "Cannot tell"], 1, "Rewrite 1/2 as tenths, or compare both to 0.5.", "3/5 = 0.6 and 1/2 = 0.5, so 3/5 is greater."),
  },
  // Science: ecosystems
  {
    id: "eco-sun",
    match: /energy directly from the sun|make their own food/,
    question: mc("Which organism in a pond food chain gets its energy directly from the Sun?", ["A fish", "A water plant", "A heron", "A water snail"], 1, "Think about which organism makes its own food.", "Water plants make food using sunlight, so they are producers."),
  },
  {
    id: "eco-producers-gone",
    match: /producers disappear|if the producers/,
    question: mc("What would happen to the consumers in a food chain if all the plants died?", ["Nothing would change", "They would start making their own food", "They would have less food and their numbers would fall", "Only the decomposers would be affected"], 2, "Where does the energy for every other level come from?", "Consumers depend on the energy plants capture, so their numbers would fall."),
  },
  {
    id: "eco-decomposer",
    match: /decomposer/,
    question: mc("What do decomposers do in an ecosystem?", ["Make food from sunlight", "Hunt other animals", "Keep the water clean", "Break down dead plants and animals"], 3, "Think about what happens to dead leaves and wood.", "Decomposers such as fungi and bacteria break down dead material."),
  },
  {
    id: "eco-endangered",
    match: /endangered/,
    question: mc("Which word describes a species that is at risk of disappearing?", ["invasive", "extinct", "endangered", "a producer"], 2, "The word is about a species that is still here but in danger.", "A species at risk of extinction is endangered; extinct means it is already gone."),
  },
  {
    id: "eco-herbivore",
    match: /eats plants|herbivore/,
    question: mc("An animal that eats only plants is a…", ["carnivore", "herbivore", "decomposer", "producer"], 1, "Think of the Latin word for plants.", "Herbivores eat plants."),
  },
  {
    id: "eco-habitat",
    match: /place where an organism lives|habitat/,
    question: sa("What do we call the place where an organism lives?", ["habitat", "a habitat"], "It starts with the letter h.", "A habitat is where an organism lives."),
  },
  // Reading and writing
  {
    id: "ela-main-idea",
    match: /main idea of a paragraph/,
    question: mc("Which choice best tells what a whole paragraph is about?", ["The first sentence", "A detail the author likes", "The longest sentence", "The main idea"], 3, "Ask which choice covers every sentence, not just one.", "The main idea is the point the whole paragraph supports."),
  },
  {
    id: "ela-supporting-detail",
    match: /supports the main idea/,
    question: mc("Which detail best supports the main idea “Regular exercise helps memory”?", ["The gym has a new floor", "Students who exercised before a memory test remembered more words", "Exercise can be tiring", "The test was on Friday"], 1, "Look for the detail that connects exercise to memory.", "The memory-test result is evidence that exercise helps memory."),
  },
  {
    id: "ela-where-stated",
    match: /non-?fiction article/,
    question: mc("Where does a writer often state the main idea of an article?", ["Only in the last word", "In the page number", "In the title, heading or first paragraph", "Nowhere"], 2, "Writers often state the point before the details.", "Titles, headings and opening paragraphs often state the main idea."),
  },
  {
    id: "ela-summary-own-words",
    match: /summary should|good summary/,
    question: mc("Why should a summary be in your own words?", ["It makes the summary longer", "It shows you understood the main points", "It lets you add new facts", "It is not important"], 1, "Think about what a reader needs from a summary.", "Writing in your own words shows that you understood the main points."),
  },
  {
    id: "ela-summary-length",
    match: /three-sentence summary|how long is/,
    question: mc("What should a three-sentence summary leave out?", ["The main points", "Your own words", "Details that do not support the main idea", "The title"], 2, "A summary keeps the main points and drops the rest.", "A summary leaves out details that do not support the main idea."),
  },
  {
    id: "ela-omit",
    match: /leave out details|omit/,
    question: mc("Which word means “to leave something out”?", ["include", "omit", "repeat", "expand"], 1, "It starts with the letter o.", "To omit is to leave out."),
  },
  {
    id: "ela-story-main-idea",
    match: /main idea of a story/,
    question: mc("A story is about a cat that learns to open a door. What is its main idea?", ["Cats have fur", "The door is brown", "It rained on Tuesday", "The cat learns a new skill through practice"], 3, "Pick the choice that covers the whole story.", "The story is mostly about the cat learning to open the door."),
  },
  {
    id: "ela-detail",
    match: /detail that supports/,
    question: mc("Which of these is a detail that supports a main idea?", ["The page number", "A fact or example that shows the idea is true", "The title only", "A random sentence"], 1, "Which choice helps show the idea is true?", "Supporting details are facts or examples."),
  },
  // Algebra
  {
    id: "alg-two-step",
    match: /2x ?\+ ?3 ?= ?11/,
    question: mc("Solve 3x + 2 = 14.", ["6", "4", "12", "16"], 1, "Undo the + 2 first, then divide by 3.", "3x = 12, so x = 4."),
  },
  {
    id: "alg-solution",
    match: /x ?= ?5 as its solution/,
    question: mc("Which equation has x = 3 as its solution?", ["2x = 9", "x + 5 = 8", "x − 3 = 6", "4x = 16"], 1, "Substitute 3 for x in each equation.", "3 + 5 = 8."),
  },
  {
    id: "alg-one-step",
    match: /3x ?= ?21/,
    question: sa("Solve 4x = 28. Write just the number.", ["7"], "Divide both sides by 4.", "28 ÷ 4 = 7."),
  },
  {
    id: "alg-first-step",
    match: /first step to solve/,
    question: mc("What is the first step to solve 5x − 3 = 12?", ["Divide by 12", "Subtract 5", "Add 3 to both sides", "Multiply by 3"], 2, "Undo the operation that is farthest from x.", "Adding 3 to both sides gives 5x = 15."),
  },
  {
    id: "alg-two-step-b",
    match: /5x ?[-−] ?4 ?= ?21/,
    question: mc("Solve 4x − 1 = 15.", ["3.5", "16", "4", "14"], 2, "Add 1 to both sides, then divide by 4.", "4x = 16, so x = 4."),
  },
  {
    id: "alg-fraction",
    match: /x\/2 ?\+ ?1 ?= ?4/,
    question: sa("Solve x/3 + 2 = 5. Write just the number.", ["9"], "Subtract 2, then multiply by 3.", "x/3 = 3, so x = 9."),
  },
  // Ratios
  {
    id: "ratio-simplest",
    match: /6:8|ratio/,
    question: mc("What is 10:15 in simplest form?", ["10:15", "5:3", "2:3", "3:2"], 2, "Divide both numbers by their greatest common factor.", "10:15 ÷ 5 = 2:3."),
  },
  {
    id: "ratio-rate",
    match: /120 km|speed|per hour/,
    question: sa("A train travels 180 km in 3 hours. What is its speed in km per hour? Write just the number.", ["60"], "Divide the distance by the time.", "180 ÷ 3 = 60."),
  },
  // Social studies
  {
    id: "ss-primary-source",
    match: /primary source is/,
    question: mc("Which of these is a primary source?", ["A textbook written fifty years later", "A letter written by someone who was there", "A movie about the event", "An encyclopedia entry"], 1, "Think about who made the record and when.", "A primary source is created by a witness or participant."),
  },
  {
    id: "ss-point-of-view",
    match: /point of view/,
    question: mc("Why does it matter who wrote a source?", ["It tells the page count", "It proves the source is false", "It is not important", "The author's point of view shapes what is included and left out"], 3, "What might an author notice or miss?", "Point of view shapes what is included and how it is described."),
  },
  {
    id: "ss-rivers",
    match: /rivers/,
    question: mc("What did rivers give early civilizations?", ["Warm weather all year", "No floods", "Water for crops and a way to travel", "Dry land"], 2, "Think about what a growing society needs.", "Rivers provide water, fertile soil and transport."),
  },
  {
    id: "ss-civilization",
    match: /civilization is/,
    question: mc("Which of these best describes a civilization?", ["A single village", "A mountain range", "A trading trip", "A complex society with cities, laws and a shared culture"], 3, "Which choice describes a developed society?", "Civilizations have cities, organised government and shared culture."),
  },
  // Multiplication
  {
    id: "mult-two-digit",
    match: /24 ?× ?3/,
    question: mc("What is 32 × 3?", ["92", "96", "35", "66"], 1, "Multiply the ones first, then the tens.", "30 × 3 = 90 and 2 × 3 = 6, so 96."),
  },
  {
    id: "mult-round",
    match: /15 ?× ?4/,
    question: sa("What is 25 × 4? Write just the number.", ["100"], "20 × 4 = 80 and 5 × 4 = 20.", "80 + 20 = 100."),
  },
];

function trim(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

const STANDARD_RUBRIC: RubricCriterion[] = [
  { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
  { id: "working", criterion: "Working shown", lookFor: "Shows each step, not only the result." },
  { id: "accuracy", criterion: "Accuracy", lookFor: "Computes or names correctly." },
];

const GENERAL_QUESTIONS: BankQuestion[] = [
  sa(
    "In your own words, explain the main idea of this work.",
    [],
    "Say what it is and how you would use it.",
    "Any answer that says what the idea is, in the student's own words.",
  ),
  sa(
    "Make up one question about this work and answer it, showing each step.",
    [],
    "Start from an example you have done in class.",
    "The student's own question, with the working shown.",
  ),
  sa(
    "Write one question about this work that you still find hard.",
    [],
    "There is no wrong answer here.",
    "Any question about the work.",
  ),
];

/**
 * A question that asks for the steps, for a gap the offline provider has no
 * new question for. It says nothing about how the class did: a wrong answer
 * a student gave is not put in front of the class.
 */
function stepsQuestion(prompt: string, explanation: string): BankQuestion {
  const where = trim(prompt, 140);
  return sa(
    `Show how you would answer “${where}”. Write each step.`,
    [],
    explanation ? trim(explanation, 200) : "Start by writing what the question is asking.",
    "The steps are shown, not only the result.",
  );
}

export interface ReteachPracticeInput {
  assignmentTitle: string;
  subject: string;
  gradeLevel: number;
  /** The questions below 70% correct, with the facts a teacher would use to reteach them. */
  weakQuestions: {
    prompt: string;
    /** Share of turned-in work that answered this correctly. */
    correctRate: number;
    /** The most common wrong answer, or "" when none is known. */
    commonWrong: string;
    /** The teacher's own explanation of the right answer, or "". */
    explanation: string;
  }[];
}

function demo(p: ReteachPracticeInput): PracticeDraft {
  const title = asString(p.assignmentTitle, "the assignment").trim() || "the assignment";
  const weak = (Array.isArray(p.weakQuestions) ? p.weakQuestions : []).filter(isObject).slice(0, 5);

  const used = new Set<string>();
  const questions: PracticeQuestion[] = [];
  const unbanked: string[] = [];
  let needsAnswerKey = false;
  for (const gap of weak) {
    const prompt = asString(gap.prompt).trim();
    if (!prompt) continue;
    const entry = PRACTICE_BANK.find((candidate) => candidate.match.test(prompt.toLowerCase()) && !used.has(candidate.id));
    if (entry) {
      used.add(entry.id);
      questions.push({ ...entry.question, id: `p${questions.length + 1}` });
      continue;
    }
    unbanked.push(prompt);
    const question = stepsQuestion(prompt, asString(gap.explanation));
    needsAnswerKey = true;
    questions.push({ ...question, id: `p${questions.length + 1}` });
  }

  // Three to five questions: top up with general ones when there are fewer gaps than that.
  let general = 0;
  while (questions.length < 3) {
    const question = GENERAL_QUESTIONS[general % GENERAL_QUESTIONS.length];
    general += 1;
    needsAnswerKey = true;
    questions.push({ ...question, id: `p${questions.length + 1}` });
  }

  const rubric = [...STANDARD_RUBRIC];
  if (unbanked.length > 0) {
    rubric.push({ id: "mistake", criterion: "Spotting a mistake", lookFor: "Says what went wrong and gives the right answer." });
  }

  const teacherNote = [
    "Check every answer before you publish.",
    unbanked.length > 0
      ? `The offline provider had no new question for ${unbanked.length === 1 ? "one of the gaps" : `${unbanked.length} of the gaps`}, so it asks for the steps instead.`
      : "",
    general > 0 ? `It added ${general === 1 ? "one general question" : `${general} general questions`} to make three.` : "",
    weak.length === 0 ? "No gaps were given, so every question is general." : "",
    needsAnswerKey ? "The questions it could not write an answer key for are left for you to mark." : "",
    "It cannot write a question for an exact gap; the Claude provider can.",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    title: `Reteach practice: ${title}`,
    description: `Short practice on the parts of ${title.toLowerCase()} that the class found hard. Show each step.`,
    questions,
    rubric,
    teacherNote,
  };
}

export const reteachPractice = defineFeature("reteach_practice", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "description", "questions", "rubric", "teacherNote"],
    properties: {
      title: { type: "string" },
      description: { type: "string" },
      questions: { type: "array", items: QUESTION_SCHEMA },
      rubric: { type: "array", items: RUBRIC_SCHEMA },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Draft a short practice set that reteaches the questions a class answered poorly. Write three to five questions in the same format as a quiz, each with a hint that points to the method and an explanation of the right answer, and a rubric of three or four criteria. A multiple-choice question has two to four options and a correctIndex that points to the right one, with acceptedAnswers empty. A short-answer question has options empty, correctIndex -1 and its acceptedAnswers. Use the teacher's explanation of each gap to decide what the question should practise. Write in English, the language of the assignment. Use no student's name, no score, no rate and no comparison between students; the practice set will be given to students, so it must say nothing about how the class did. Do not invent a fact that is not in the questions or the explanations. In teacherNote, say what the teacher should check before publishing.",
  validate: isPracticeDraft,
  demo,
  sample: {
    assignmentTitle: "Adding fractions with unlike denominators",
    subject: "Math",
    gradeLevel: 5,
    weakQuestions: [
      {
        prompt: "What is 1/3 + 1/6?",
        correctRate: 0.4,
        commonWrong: "2/9",
        explanation: "1/3 = 2/6, and 2/6 + 1/6 = 3/6 = 1/2.",
      },
      {
        prompt: "A recipe needs 2/3 cup of flour. How much is needed for a double batch? Write your answer as a fraction.",
        correctRate: 0.5,
        commonWrong: "4/6",
        explanation: "2/3 + 2/3 = 4/3, which is 1 1/3.",
      },
    ],
  },
});
