import type { SpaceGuardrails } from "@/lib/types";
import { defineFeature } from "./define";
import { asNumber, asString, hasKeys, isObject, str, strArray, strings } from "./shared";

/**
 * Reference problems for a study-partner space: the questions the study
 * partner coaches around, with the keywords that tell which question a
 * student is on, the hints and worked steps it may draw on, and the answer it
 * checks an attempt against. The teacher checks them and saves the space.
 */
export interface SpaceProblemsInput {
  title: string;
  topic: string;
  subject: string;
  gradeLevel: number;
  guardrails: SpaceGuardrails;
  /** The instructions the teacher has written so far. May be empty. */
  instructions: string;
}

export interface DraftProblem {
  id: string;
  prompt: string;
  keywords: string[];
  hints: string[];
  steps: string[];
  answer: string;
}

export interface SpaceProblemsDraft {
  problems: DraftProblem[];
  teacherNote: string;
}

export function isSpaceProblemsDraft(value: unknown): value is SpaceProblemsDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["problems", "teacherNote"]) &&
    Array.isArray(value.problems) &&
    // A draft with no problem, an empty question or an empty answer is not usable and is turned away here,
    // so that the offline draft answers instead of the teacher being told to draft again.
    value.problems.length >= 1 &&
    value.problems.length <= 20 &&
    value.problems.every(
      (problem) =>
        isObject(problem) &&
        hasKeys(problem, ["id", "prompt", "keywords", "hints", "steps", "answer"]) &&
        str(problem.id) &&
        problem.id.trim() !== "" &&
        str(problem.prompt) &&
        problem.prompt.trim() !== "" &&
        strArray(problem.keywords) &&
        problem.keywords.length <= 20 &&
        strArray(problem.hints) &&
        problem.hints.length <= 10 &&
        strArray(problem.steps) &&
        problem.steps.length <= 20 &&
        str(problem.answer) &&
        problem.answer.trim() !== "",
    ) &&
    str(value.teacherNote)
  );
}

/** A bank entry: three problems on one topic. */
interface Bank {
  match: RegExp;
  problems: Omit<DraftProblem, "id">[];
}

const BANKS: Bank[] = [
  {
    match: /fraction|denominator|numerator/,
    problems: [
      {
        prompt: "What is 3/4 + 1/8?",
        keywords: ["3/4 + 1/8", "3/4+1/8", "three quarters plus an eighth"],
        hints: ["Rewrite 3/4 so that it has a denominator of 8.", "How many eighths are in three quarters?"],
        steps: ["3/4 = 6/8, because 6/8 is the same amount as 3/4.", "6/8 + 1/8 = 7/8."],
        answer: "7/8",
      },
      {
        prompt: "What is 2/5 + 1/2?",
        keywords: ["2/5 + 1/2", "2/5+1/2", "two fifths plus a half"],
        hints: ["Find the least common denominator of 5 and 2.", "Rewrite both fractions with a denominator of 10."],
        steps: ["2/5 = 4/10 and 1/2 = 5/10.", "4/10 + 5/10 = 9/10."],
        answer: "9/10",
      },
      {
        prompt: "What is 5/6 − 1/3?",
        keywords: ["5/6 - 1/3", "5/6-1/3", "5/6 − 1/3", "five sixths minus a third"],
        hints: ["Rewrite 1/3 so that it has a denominator of 6.", "Once the denominators match, subtract the numerators."],
        steps: ["1/3 = 2/6.", "5/6 − 2/6 = 3/6, and 3/6 is the same amount as 1/2."],
        answer: "1/2",
      },
    ],
  },
  {
    match: /ecosystem|food chain|habitat|producer|consumer/,
    problems: [
      {
        prompt: "Which organisms in a food chain make their own food?",
        keywords: ["make their own food", "own food", "which organisms"],
        hints: ["Think about what green plants do in sunlight.", "There is a word for an organism that makes its own food."],
        steps: ["Plants use sunlight, water and air to make their own food.", "An organism that makes its own food is a producer."],
        answer: "producers",
      },
      {
        prompt: "What would happen to the animals in a food chain if all the plants died?",
        keywords: ["if all the plants", "plants died", "plants disappear", "plants die"],
        hints: ["Where does the energy for every animal come from?", "If the first level of the chain is gone, what is left to eat?"],
        steps: [
          "Animals get energy by eating plants, or by eating animals that eat plants.",
          "With no plants there is no energy for any animal, so their numbers would fall.",
        ],
        answer: "they would have no food",
      },
      {
        prompt: "What do we call an animal that eats only plants?",
        keywords: ["eats only plants", "only plants", "plant eater"],
        hints: ["Think of the Latin word for plant.", "A cow and a rabbit are both examples."],
        steps: ["An animal that eats only plants takes its energy straight from producers.", "An animal that eats only plants is a herbivore."],
        answer: "herbivore",
      },
    ],
  },
  {
    match: /main idea|reading|comprehension|non-?fiction/,
    problems: [
      {
        prompt: "What is the main idea of a text?",
        keywords: ["main idea", "what is the main idea", "mostly about"],
        hints: ["Ask which sentence covers every other sentence.", "A detail is small; the main idea is the whole point."],
        steps: ["Read each paragraph and say what it adds.", "The sentence that every other sentence supports is the main idea."],
        answer: "what the text is mostly about",
      },
      {
        prompt: "Where is a main idea often stated in a non-fiction article?",
        keywords: ["where is", "main idea stated", "first paragraph", "non-fiction"],
        hints: ["Think about what an author does before the details.", "Look at the title, the headings and the opening."],
        steps: ["Authors often state the point before the details.", "So the main idea is often in the title, a heading or the first paragraph."],
        answer: "in the title, heading or first paragraph",
      },
      {
        prompt: "How can you check that you have found the main idea?",
        keywords: ["check", "how do i know", "found the main idea", "make sure"],
        hints: ["Ask whether every other sentence supports your sentence.", "If a detail does not fit, your sentence may be too narrow."],
        steps: ["Write the main idea in one sentence.", "Check that every paragraph gives a detail that supports it."],
        answer: "every detail in the text supports it",
      },
    ],
  },
  {
    match: /linear equation|equation|solve for x/,
    problems: [
      {
        prompt: "Solve 3x + 5 = 20.",
        keywords: ["3x + 5 = 20", "3x+5=20", "3x + 5"],
        hints: ["Undo the + 5 first.", "After subtracting 5 you have 3x = 15. What next?"],
        steps: ["Subtract 5 from both sides: 3x = 15.", "Divide both sides by 3: x = 5."],
        answer: "5",
      },
      {
        prompt: "Solve 4x − 6 = 18.",
        keywords: ["4x - 6 = 18", "4x-6=18", "4x − 6 = 18", "4x − 6"],
        hints: ["Add 6 to both sides first.", "After adding 6 you have 4x = 24."],
        steps: ["Add 6 to both sides: 4x = 24.", "Divide both sides by 4: x = 6."],
        answer: "6",
      },
      {
        prompt: "Solve 2(x + 3) = 14.",
        keywords: ["2(x + 3) = 14", "2(x+3)=14", "2(x + 3)"],
        hints: ["Divide both sides by 2 first, or expand the bracket.", "If you divide first you get x + 3 = 7."],
        steps: ["Divide both sides by 2: x + 3 = 7.", "Subtract 3 from both sides: x = 4."],
        answer: "4",
      },
    ],
  },
  {
    match: /multi-?digit multiplication|multiplication|times tables/,
    problems: [
      {
        prompt: "What is 34 × 6?",
        keywords: ["34 x 6", "34 × 6", "34 times 6", "34*6"],
        hints: ["Split 34 into 30 and 4.", "What is 30 × 6, and what is 4 × 6?"],
        steps: ["30 × 6 = 180.", "4 × 6 = 24, and 180 + 24 = 204."],
        answer: "204",
      },
      {
        prompt: "What is 25 × 12?",
        keywords: ["25 x 12", "25 × 12", "25 times 12", "25*12"],
        hints: ["Split 12 into 10 and 2.", "What is 25 × 10, and what is 25 × 2?"],
        steps: ["25 × 10 = 250.", "25 × 2 = 50, and 250 + 50 = 300."],
        answer: "300",
      },
      {
        prompt: "A box holds 48 pencils. How many pencils are in 7 boxes?",
        keywords: ["48 pencils", "7 boxes", "48 x 7", "48 × 7", "48 times 7"],
        hints: ["Split 48 into 40 and 8.", "What is 40 × 7, and what is 8 × 7?"],
        steps: ["40 × 7 = 280.", "8 × 7 = 56, and 280 + 56 = 336."],
        answer: "336",
      },
    ],
  },
];

/** Questions a study partner can coach around on any topic. */
function generalProblems(topic: string): Omit<DraftProblem, "id">[] {
  return [
    {
      prompt: `In your own words, what does ${topic} mean?`,
      keywords: [topic, "what does", "in your own words", "explain"],
      hints: [`Start with what you already know about ${topic}.`, "Say what it is, not only what it is called."],
      steps: [`Write one sentence that says what ${topic} is.`, "Give one example of it from class."],
      answer: "a sentence that says what it is, with one example",
    },
    {
      prompt: `Work through one ${topic} question from class and show each step.`,
      keywords: [topic, "show each step", "work through", "how do i"],
      hints: ["Write down what the question gives you and what it asks.", "Do one step, then check it before the next."],
      steps: ["Write what you know and what is asked.", "Do the first step and say why it comes first."],
      answer: "the working, with every step written down",
    },
    {
      prompt: `What is one common mistake with ${topic}, and how would you catch it?`,
      keywords: [topic, "common mistake", "mistake", "wrong"],
      hints: ["Think about the last time someone in class got one wrong.", "Say what you would check next time."],
      steps: ["Name the mistake.", "Say the check that catches it."],
      answer: "one mistake, with the check that catches it",
    },
  ];
}

function readGuardrails(value: unknown): SpaceGuardrails {
  const raw: Record<string, unknown> = isObject(value) ? value : {};
  const step = raw.maxHintLevel;
  return {
    noDirectAnswers: raw.noDirectAnswers !== false,
    workedExampleAfterAttempt: raw.workedExampleAfterAttempt === true,
    maxHintLevel: step === 1 || step === 2 ? step : 3,
  };
}

function demo(p: SpaceProblemsInput): SpaceProblemsDraft {
  const topic = asString(p.topic, "the topic").trim() || "the topic";
  const subject = asString(p.subject, "the subject").trim() || "the subject";
  const grade = asNumber(p.gradeLevel, 5);
  const guardrails = readGuardrails(p.guardrails);
  const own = asString(p.instructions).trim();
  const bank = BANKS.find((entry) => entry.match.test(topic.toLowerCase()));
  const source = bank ? bank.problems : generalProblems(topic);

  const guardrailNote = guardrails.noDirectAnswers
    ? "With these guardrails the study partner will not state an answer before a genuine attempt."
    : "With these guardrails the study partner may state the answer only after a genuine attempt.";
  const ladderNote =
    guardrails.maxHintLevel === 1
      ? "It stops at questions, so the hints and steps are stored for you rather than shown to students."
      : guardrails.maxHintLevel === 2
        ? "It may give hints but not worked steps, so the steps are stored for you."
        : guardrails.workedExampleAfterAttempt
          ? "It may show a worked solution at the last step, after an attempt."
          : "It never shows a full worked solution, so the steps are stored for you.";

  const teacherNote = [
    "Check every answer and every step before you save these.",
    bank
      ? "The offline provider took these problems from its bank for this topic."
      : "The offline provider has no bank for this topic, so these are general coaching questions; write your own for the exact skill.",
    guardrailNote,
    ladderNote,
    own
      ? "It cannot use the instructions you typed; the Claude provider writes problems for the exact instructions."
      : "",
    `They are written for grade ${grade} ${subject}.`,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    problems: source.map((problem, index) => ({ id: `p${index + 1}`, ...problem })),
    teacherNote,
  };
}

export const spaceProblems = defineFeature("space_problems", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["problems", "teacherNote"],
    properties: {
      problems: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "prompt", "keywords", "hints", "steps", "answer"],
          properties: {
            id: { type: "string" },
            prompt: { type: "string" },
            keywords: strings,
            hints: strings,
            steps: strings,
            answer: { type: "string" },
          },
        },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Draft three reference problems for a study-partner space on the given topic, at the given grade and subject. For each problem give a short id, the question, the keywords a student might use when asking about it, two or three hints that narrow the problem without stating the answer, the worked steps, and the answer. The answer is used only to check a student's attempt, so it must be short and exact. Write the hints and steps so that they respect the space's guardrails. Do not invent facts about a subject you are not sure of; if the topic is unfamiliar, write general questions a study partner can coach around. In teacherNote, say what the teacher should check before saving.",
  validate: isSpaceProblemsDraft,
  demo,
  sample: {
    title: "Fractions: adding with unlike denominators",
    topic: "adding fractions with unlike denominators",
    subject: "Math",
    gradeLevel: 5,
    guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 3 },
    instructions: "Ask the student to find a common denominator before adding.",
  },
});
