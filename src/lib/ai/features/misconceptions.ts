import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";

export interface MisconceptionsInput {
  topic: string;
  subject: string;
  gradeLevel: number;
  /** May be empty. */
  notes: string;
}

export interface Misconception {
  misconception: string;
  /** What a student says or does that shows the misconception. */
  sign: string;
  /** A quick question that finds out whether a student holds it. */
  check: string;
}

export interface MisconceptionsDraft {
  items: Misconception[];
  teacherNote: string;
}

export function isMisconceptionsDraft(value: unknown): value is MisconceptionsDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["items", "teacherNote"]) &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) =>
        isObject(item) &&
        hasKeys(item, ["misconception", "sign", "check"]) &&
        str(item.misconception) &&
        str(item.sign) &&
        str(item.check),
    ) &&
    str(value.teacherNote)
  );
}

const FRACTIONS: Misconception[] = [
  {
    misconception: "Adding fractions means adding the tops and adding the bottoms.",
    sign: "Writes 1/3 + 1/6 = 2/9.",
    check: "Ask: is 1/3 + 1/6 more or less than 1? How do you know?",
  },
  {
    misconception: "A bigger denominator means a bigger fraction.",
    sign: "Says 1/6 is bigger than 1/3 because 6 is bigger than 3.",
    check: "Ask: which is more, 1/6 of a pizza or 1/3 of the same pizza? Draw both.",
  },
  {
    misconception: "Equivalent fractions are different amounts.",
    sign: "Says 2/4 is not the same as 1/2, or will not change the denominator because the fraction would change.",
    check: "Ask: shade 1/2 of a rectangle, then 2/4 of the same rectangle. Are they the same amount?",
  },
];

const ECOSYSTEMS: Misconception[] = [
  {
    misconception: "Plants get their food from the soil.",
    sign: "Says a plant eats soil, or that its food comes up through the roots.",
    check: "Ask: where does a plant's energy come from? What would happen to it in a dark cupboard with water?",
  },
  {
    misconception: "The arrows in a food chain show who eats whom.",
    sign: "Draws the arrow from the predator to the prey.",
    check: "Ask: which way does the energy go? Put the arrow so that it points to the animal that gets the energy.",
  },
  {
    misconception: "A food chain starts with the biggest animal.",
    sign: "Puts the heron or the hawk at the start of the chain.",
    check: "Ask: what is at the start of every food chain, and where does its energy come from?",
  },
];

const WATER_CYCLE: Misconception[] = [
  {
    misconception: "Water evaporates only when it boils.",
    sign: "Says a puddle cannot evaporate because it is not hot enough.",
    check: "Ask: what happens to a puddle on a sunny pavement after a day? Where did the water go?",
  },
  {
    misconception: "Clouds are made of smoke or of air.",
    sign: "Says a cloud is smoke or gas rather than tiny drops of water.",
    check: "Ask: what do you see on the outside of a cold glass on a warm day? What is it made of?",
  },
  {
    misconception: "Rain comes from the sea and flows one way only.",
    sign: "Draws the cycle with one arrow, from the sea to the cloud, and no way back.",
    check: "Ask: where does the water in a cloud over a town come from? What happens to rain after it lands?",
  },
];

const READING: Misconception[] = [
  {
    misconception: "The main idea is the first sentence, or the most interesting detail.",
    sign: "Copies one detail from the text as the main idea.",
    check: "Ask: does your sentence cover the whole text, or only one part of it?",
  },
  {
    misconception: "Any true detail from the text is evidence for the main idea.",
    sign: "Picks a fact that is in the text but has nothing to do with the main idea.",
    check: "Ask: how does that detail support the main idea? Say why in one sentence.",
  },
  {
    misconception: "If a text says it, it must be true.",
    sign: "Accepts a claim from the text without questioning it.",
    check: "Ask: how could we check whether that is true? What else would we need to know?",
  },
];

const EQUATIONS: Misconception[] = [
  {
    misconception: "The letter in an equation is a number to add on.",
    sign: "Answers 2x + 3 = 11 with x = 8 or x = 6.",
    check: "Ask: if x = 8, does 2x + 3 equal 11? Put it back and see.",
  },
  {
    misconception: "An operation can be done to one side of an equation only.",
    sign: "Subtracts 3 from the left side and leaves the right side as 11.",
    check: "Ask: what did you do to the left side? What has to happen to the right side to keep it equal?",
  },
  {
    misconception: "The order of the steps does not matter.",
    sign: "Divides 2x + 3 = 11 by 2 first and writes x + 3 = 5.5.",
    check: "Ask: which step undoes the + 3? Put your answer back into the original equation.",
  },
];

const BANKS: { match: RegExp; items: Misconception[] }[] = [
  { match: /fraction|denominator|numerator/, items: FRACTIONS },
  { match: /ecosystem|food chain|habitat|producer|consumer/, items: ECOSYSTEMS },
  { match: /water cycle|evaporat|condensat|precipitat/, items: WATER_CYCLE },
  { match: /main idea|reading|comprehension|non-?fiction/, items: READING },
  { match: /linear equation|equation|solve for x|algebra|variable/, items: EQUATIONS },
];

function generalItems(topic: string): Misconception[] {
  return [
    {
      misconception: `Knowing the name of ${topic} is the same as understanding it.`,
      sign: "Repeats a definition but cannot give an example or use the idea on a new case.",
      check: "Ask for one example of the topic, then one case that is not an example.",
    },
    {
      misconception: "The first method that works is the only method.",
      sign: "Stops at the first method and says there is no other way to do it.",
      check: "Ask: is there another way to reach the same answer? Show me a different one.",
    },
    {
      misconception: "If the answer is right, the working does not matter.",
      sign: "Hands in an answer with no working, or working that does not lead to the answer.",
      check: "Ask the student to explain each step aloud, starting from the answer and going back.",
    },
  ];
}

function demo(p: MisconceptionsInput): MisconceptionsDraft {
  const topic = asString(p.topic, "the topic").trim() || "the topic";
  const notes = asString(p.notes).trim();
  const bank = BANKS.find((entry) => entry.match.test(topic.toLowerCase()));

  const teacherNote = [
    "These are misconceptions that students commonly hold about a topic, not statements about any student.",
    "Check that each one fits what you are teaching before you plan for it.",
    bank
      ? "The offline provider took them from its bank for this topic."
      : "The offline provider has no bank for this topic, so these are general.",
    notes ? "It cannot use the notes you typed; the Claude provider writes misconceptions for the exact lesson." : "",
  ]
    .filter(Boolean)
    .join(" ");

  return { items: bank ? bank.items : generalItems(topic), teacherNote };
}

export const misconceptions = defineFeature("misconceptions", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["items", "teacherNote"],
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["misconception", "sign", "check"],
          properties: {
            misconception: { type: "string" },
            sign: { type: "string" },
            check: { type: "string" },
          },
        },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "List three or four misconceptions that students commonly hold about this topic. For each, say what a student says or does that shows it, and give one quick question that finds out whether a student holds it. Describe what a student might do; never name or label a student, and do not say why a student holds a misconception. Write in English. In teacherNote, say that these are common misconceptions about the topic, not statements about any student, and what the teacher should check before using them.",
  validate: isMisconceptionsDraft,
  demo,
  sample: {
    topic: "adding fractions with unlike denominators",
    subject: "Math",
    gradeLevel: 5,
    notes: "The class has met equivalent fractions once.",
  },
});
