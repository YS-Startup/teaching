import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";

export interface WorkedExampleInput {
  topic: string;
  subject: string;
  gradeLevel: number;
  /** May be empty. */
  notes: string;
}

export interface WorkedStep {
  /** The step itself, in a few words. */
  step: string;
  /** What the teacher would say out loud at this step. */
  say: string;
  /** What to watch for in the students at this step. */
  watchFor: string;
}

export interface WorkedExampleDraft {
  problem: string;
  steps: WorkedStep[];
  answer: string;
  teacherNote: string;
}

export function isWorkedExampleDraft(value: unknown): value is WorkedExampleDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["problem", "steps", "answer", "teacherNote"]) &&
    str(value.problem) &&
    Array.isArray(value.steps) &&
    value.steps.every(
      (step) =>
        isObject(step) &&
        hasKeys(step, ["step", "say", "watchFor"]) &&
        str(step.step) &&
        str(step.say) &&
        str(step.watchFor),
    ) &&
    str(value.answer) &&
    str(value.teacherNote)
  );
}

interface BankExample {
  problem: string;
  steps: WorkedStep[];
  answer: string;
}

const FRACTIONS: BankExample = {
  problem: "Add 1/3 and 1/6.",
  steps: [
    {
      step: "Say what the denominators are.",
      say: "The denominators are 3 and 6. They are different, so I cannot add the fractions as they are.",
      watchFor: "Students who start adding the tops and the bottoms straight away.",
    },
    {
      step: "Find a common denominator.",
      say: "Six is a multiple of 3, so I can use 6. One third is two sixths.",
      watchFor: "Students who write 1/6 or 2/3 instead of 2/6.",
    },
    {
      step: "Rewrite and add.",
      say: "Now it is 2/6 + 1/6. I add the numerators only: 3/6.",
      watchFor: "Students who add the denominators as well and write 3/12.",
    },
    {
      step: "Simplify and check.",
      say: "3/6 is the same as 1/2. A third plus a sixth is a little more than a third, and a half is, so the answer makes sense.",
      watchFor: "Students who stop at 3/6 without saying whether it is in its simplest form.",
    },
  ],
  answer: "1/2",
};

const EQUATIONS: BankExample = {
  problem: "Solve 2x + 3 = 11.",
  steps: [
    {
      step: "Say what the equation says.",
      say: "Two times something, plus three, makes eleven. I want x on its own.",
      watchFor: "Students who start changing numbers before they know what the equation says.",
    },
    {
      step: "Undo the addition.",
      say: "Subtract 3 from both sides: 2x = 8.",
      watchFor: "Students who subtract 3 from one side only.",
    },
    {
      step: "Undo the multiplication.",
      say: "Divide both sides by 2: x = 4.",
      watchFor: "Students who divide only the 8, or who write x = 8 - 2.",
    },
    {
      step: "Check the answer.",
      say: "Put 4 back in: 2 × 4 + 3 = 11. It works.",
      watchFor: "Students who skip the check; ask them to say what they are putting back and where.",
    },
  ],
  answer: "x = 4",
};

const ECOSYSTEMS: BankExample = {
  problem: "A pond food chain is algae, insect larva, small fish, heron. Where does the heron get its energy from?",
  steps: [
    {
      step: "Start at the heron and go back one step.",
      say: "The heron eats the small fish, so the heron's energy came from the fish.",
      watchFor: "Students who start at the algae and cannot say what the question asks.",
    },
    {
      step: "Keep going back.",
      say: "The fish ate the larva, and the larva ate the algae. The energy went algae, larva, fish, heron.",
      watchFor: "Students who draw the arrows backwards, from the heron to the fish.",
    },
    {
      step: "Go back to the start.",
      say: "The algae made its food from sunlight. So the heron's energy started as sunlight.",
      watchFor: "Students who say the energy started in the soil or in the water.",
    },
    {
      step: "Check it against the rule.",
      say: "Energy flows from the sun, through a producer, to the consumers. Our chain fits that.",
      watchFor: "Students who think the heron gets its energy from the biggest animal rather than from what it eats.",
    },
  ],
  answer: "From the sun, by way of the algae, the larva and the small fish.",
};

const WATER_CYCLE: BankExample = {
  problem: "A puddle on the playground is gone by the afternoon, although it has not rained and nobody mopped it up. Where did the water go?",
  steps: [
    {
      step: "Name what was there.",
      say: "There was liquid water in the puddle this morning. Nothing carried it away.",
      watchFor: "Students who assume that someone must have removed it.",
    },
    {
      step: "Think about what the sun does to water.",
      say: "The sun warmed the puddle. Warm water turns into water vapour, a gas you cannot see, and rises into the air.",
      watchFor: "Students who think water evaporates only when it boils.",
    },
    {
      step: "Follow the vapour.",
      say: "The vapour rises, cools, and becomes the tiny drops of water that make up a cloud.",
      watchFor: "Students who think clouds are made of smoke or air.",
    },
    {
      step: "Check that the water is still somewhere.",
      say: "The water was not lost. It is in the air, and it will come back down as rain or snow.",
      watchFor: "Students who think the water has disappeared for good.",
    },
  ],
  answer: "It evaporated into the air as water vapour, and may come back later as rain.",
};

const READING: BankExample = {
  problem:
    "A text says: \"Bees visit flowers for nectar. They carry pollen from one flower to another. Many of the plants we eat, such as apples and strawberries, depend on this.\" What is the main idea?",
  steps: [
    {
      step: "Read the whole text once, without stopping.",
      say: "I am not looking for a detail yet. I want to know what the whole text is about.",
      watchFor: "Students who stop at the first sentence and decide that is the answer.",
    },
    {
      step: "Say what every sentence has in common.",
      say: "Bees visit flowers, bees carry pollen, and plants we eat depend on it. They are all about what bees do for plants.",
      watchFor: "Students who name one sentence rather than what the sentences share.",
    },
    {
      step: "Write it as one sentence.",
      say: "The main idea is: bees help many plants, including the plants we eat, by carrying pollen between flowers.",
      watchFor: "A sentence that is true but covers only one detail, such as \"bees like nectar\".",
    },
    {
      step: "Check it against the text.",
      say: "Does my sentence cover all three sentences? Yes, so it is a main idea and not a detail.",
      watchFor: "Students who cannot say why their sentence is the main idea.",
    },
  ],
  answer: "Bees help many plants, including the plants we eat, by carrying pollen between flowers.",
};

const BANKS: { match: RegExp; example: BankExample }[] = [
  { match: /fraction|denominator|numerator/, example: FRACTIONS },
  { match: /linear equation|equation|solve for x|algebra|variable/, example: EQUATIONS },
  { match: /ecosystem|food chain|habitat|producer|consumer/, example: ECOSYSTEMS },
  { match: /water cycle|evaporat|condensat|precipitat/, example: WATER_CYCLE },
  { match: /main idea|reading|comprehension|non-?fiction/, example: READING },
];

function generalExample(topic: string): BankExample {
  return {
    problem: `Explain ${topic} to someone who has not met it, in three steps.`,
    steps: [
      {
        step: "Say what it is.",
        say: `Start with one sentence: "${topic} is ..."`,
        watchFor: "A sentence that says what it is, not only what it is called.",
      },
      {
        step: "Give one example.",
        say: `Then give one real example of ${topic}, in words a younger student would follow.`,
        watchFor: "An example the student can explain, not one copied from the board.",
      },
      {
        step: "Show how to tell it is right.",
        say: "End with one way to check: what you would look at to know that the example is right.",
        watchFor: "A check that uses the idea itself, not only \"it looks right\".",
      },
    ],
    answer: `A three-part explanation: what ${topic} is, one example, and one way to check it.`,
  };
}

function demo(p: WorkedExampleInput): WorkedExampleDraft {
  const topic = asString(p.topic, "the topic").trim() || "the topic";
  const notes = asString(p.notes).trim();
  const bank = BANKS.find((entry) => entry.match.test(topic.toLowerCase()));
  const example = bank ? bank.example : generalExample(topic);

  const teacherNote = [
    "Work through this yourself before you say it out loud: the numbers and the wording are a model, and your class may need different words.",
    bank
      ? "The offline provider took this example from its bank for this topic."
      : "The offline provider has no bank for this topic, so this is a general example of how to explain it.",
    notes ? "It cannot use the notes you typed; the Claude provider writes an example for the exact lesson." : "",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    problem: example.problem,
    steps: example.steps,
    answer: example.answer,
    teacherNote,
  };
}

export const workedExample = defineFeature("worked_example", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["problem", "steps", "answer", "teacherNote"],
    properties: {
      problem: { type: "string" },
      steps: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["step", "say", "watchFor"],
          properties: {
            step: { type: "string" },
            say: { type: "string" },
            watchFor: { type: "string" },
          },
        },
      },
      answer: { type: "string" },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Write one problem on this topic, worked step by step for a teacher to say out loud. Each step names the step, says what the teacher would say, and says what to watch for in the students. The working must be correct: check every number. Use the topic as it is given; do not invent facts about the world. Write in English. In teacherNote, say what the teacher should check before using it.",
  validate: isWorkedExampleDraft,
  demo,
  sample: {
    topic: "adding fractions with unlike denominators",
    subject: "Math",
    gradeLevel: 5,
    notes: "Use a problem with a common denominator of 6.",
  },
});
